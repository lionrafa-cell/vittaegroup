/**
 * Título a receber: a unidade central da carteira da Vittae Capital.
 *
 * Um título nasce de um atendimento na clínica, vence numa data e percorre um
 * ciclo de vida fechado. Encargos de mora seguem os limites do CDC (art. 52,
 * §1º): multa de no máximo 2% sobre o valor da prestação e juros de mora de 1%
 * ao mês calculados *pro rata die*.
 */

import { type Cents, add, applyRate, assertCents, clampToZero, subtract } from './money.ts';
import { type IsoDate, assertIsoDate, daysBetween, today } from './dates.ts';

export const RECEIVABLE_STATUS = [
  'aberto',
  'pago',
  'renegociado',
  'cancelado',
  'perdido',
] as const;

export type ReceivableStatus = (typeof RECEIVABLE_STATUS)[number];

/** Estados em que o título ainda pertence à carteira ativa de cobrança. */
const STATUS_ATIVOS: ReadonlySet<ReceivableStatus> = new Set<ReceivableStatus>(['aberto']);

export interface Receivable {
  id: string;
  clinicaId: string;
  pacienteId: string;
  descricao: string;
  /** Valor de face, sem encargos. */
  valorOriginal: Cents;
  /** Quanto já foi liquidado sobre o principal. */
  valorPago: Cents;
  emitidoEm: IsoDate;
  vencimentoEm: IsoDate;
  status: ReceivableStatus;
  /** Título que originou este, quando resultado de renegociação. */
  origemId?: string;
}

export class ReceivableError extends Error {}

export interface PoliticaEncargos {
  /** Multa única sobre o saldo vencido. Teto legal: 0.02 (2%). */
  multa: number;
  /** Juros de mora ao mês, aplicados pro rata die. Teto usual: 0.01 (1%). */
  jurosMensal: number;
  /** Dias de tolerância antes de qualquer encargo incidir. */
  carenciaDias: number;
}

export const POLITICA_PADRAO: PoliticaEncargos = {
  multa: 0.02,
  jurosMensal: 0.01,
  carenciaDias: 0,
};

export function validarPolitica(politica: PoliticaEncargos): PoliticaEncargos {
  if (politica.multa < 0 || politica.multa > 0.02) {
    throw new ReceivableError(
      `multa de ${politica.multa} fora do limite legal de 2% (CDC art. 52, §1º)`,
    );
  }
  if (politica.jurosMensal < 0 || politica.jurosMensal > 0.01) {
    throw new ReceivableError(`juros mensais de ${politica.jurosMensal} acima do limite de 1% a.m.`);
  }
  if (!Number.isInteger(politica.carenciaDias) || politica.carenciaDias < 0) {
    throw new ReceivableError(`carência inválida: ${politica.carenciaDias}`);
  }
  return politica;
}

export function criarReceivable(input: {
  id: string;
  clinicaId: string;
  pacienteId: string;
  descricao: string;
  valorOriginal: Cents;
  emitidoEm: IsoDate;
  vencimentoEm: IsoDate;
  origemId?: string;
}): Receivable {
  assertCents(input.valorOriginal, 'valorOriginal');
  if (input.valorOriginal <= 0) {
    throw new ReceivableError('valorOriginal deve ser positivo');
  }
  assertIsoDate(input.emitidoEm, 'emitidoEm');
  assertIsoDate(input.vencimentoEm, 'vencimentoEm');
  if (daysBetween(input.emitidoEm, input.vencimentoEm) < 0) {
    throw new ReceivableError('vencimentoEm não pode ser anterior a emitidoEm');
  }
  return {
    id: input.id,
    clinicaId: input.clinicaId,
    pacienteId: input.pacienteId,
    descricao: input.descricao,
    valorOriginal: input.valorOriginal,
    valorPago: 0,
    emitidoEm: input.emitidoEm,
    vencimentoEm: input.vencimentoEm,
    status: 'aberto',
    ...(input.origemId === undefined ? {} : { origemId: input.origemId }),
  };
}

/** Saldo de principal ainda em aberto. */
export function saldoPrincipal(titulo: Receivable): Cents {
  return clampToZero(subtract(titulo.valorOriginal, titulo.valorPago));
}

export function estaAtivo(titulo: Receivable): boolean {
  return STATUS_ATIVOS.has(titulo.status);
}

/** Dias de atraso na data de referência. Zero quando ainda não venceu. */
export function diasAtraso(titulo: Receivable, referencia: IsoDate = today()): number {
  const dias = daysBetween(titulo.vencimentoEm, referencia);
  return dias > 0 ? dias : 0;
}

export function estaVencido(titulo: Receivable, referencia: IsoDate = today()): boolean {
  return estaAtivo(titulo) && diasAtraso(titulo, referencia) > 0;
}

export const FAIXAS_AGING = [
  'a_vencer',
  'd1_a_d15',
  'd16_a_d30',
  'd31_a_d60',
  'd61_a_d90',
  'acima_d90',
] as const;

export type FaixaAging = (typeof FAIXAS_AGING)[number];

/** Classifica o título na faixa de aging usada por carteira e provisão. */
export function faixaAging(titulo: Receivable, referencia: IsoDate = today()): FaixaAging {
  const dias = diasAtraso(titulo, referencia);
  if (dias === 0) return 'a_vencer';
  if (dias <= 15) return 'd1_a_d15';
  if (dias <= 30) return 'd16_a_d30';
  if (dias <= 60) return 'd31_a_d60';
  if (dias <= 90) return 'd61_a_d90';
  return 'acima_d90';
}

export interface Encargos {
  /** Saldo de principal na data de referência. */
  principal: Cents;
  multa: Cents;
  juros: Cents;
  /** Principal + multa + juros. */
  total: Cents;
  diasAtraso: number;
}

/**
 * Calcula o valor devido na data de referência.
 *
 * Multa incide uma única vez sobre o saldo vencido; juros de mora incidem
 * proporcionalmente aos dias corridos (1% a.m. = 1/30 ao dia) sobre o mesmo
 * saldo, sem capitalização — juros simples, como exigido para mora ao consumidor.
 */
export function calcularEncargos(
  titulo: Receivable,
  referencia: IsoDate = today(),
  politica: PoliticaEncargos = POLITICA_PADRAO,
): Encargos {
  validarPolitica(politica);
  const principal = saldoPrincipal(titulo);
  const dias = diasAtraso(titulo, referencia);
  const diasCobraveis = Math.max(0, dias - politica.carenciaDias);

  if (principal === 0 || diasCobraveis === 0 || !estaAtivo(titulo)) {
    return { principal, multa: 0, juros: 0, total: principal, diasAtraso: dias };
  }

  const multa = applyRate(principal, politica.multa);
  const juros = applyRate(principal, (politica.jurosMensal / 30) * diasCobraveis);
  return {
    principal,
    multa,
    juros,
    total: add(principal, multa, juros),
    diasAtraso: dias,
  };
}

/** Registra um pagamento sobre o principal, retornando o título atualizado. */
export function registrarPagamento(
  titulo: Receivable,
  valor: Cents,
  referencia: IsoDate = today(),
): Receivable {
  assertCents(valor, 'valor do pagamento');
  if (valor <= 0) {
    throw new ReceivableError('pagamento deve ser positivo');
  }
  if (!estaAtivo(titulo)) {
    throw new ReceivableError(`título ${titulo.id} está ${titulo.status} e não aceita pagamento`);
  }
  const saldo = saldoPrincipal(titulo);
  if (valor > saldo) {
    throw new ReceivableError(
      `pagamento de ${valor} excede o saldo de ${saldo} do título ${titulo.id}`,
    );
  }
  assertIsoDate(referencia, 'data do pagamento');
  const valorPago = add(titulo.valorPago, valor);
  return {
    ...titulo,
    valorPago,
    status: valorPago >= titulo.valorOriginal ? 'pago' : 'aberto',
  };
}

/** Transição de estado com as regras de encerramento da carteira. */
export function encerrar(
  titulo: Receivable,
  status: Extract<ReceivableStatus, 'renegociado' | 'cancelado' | 'perdido'>,
): Receivable {
  if (!estaAtivo(titulo)) {
    throw new ReceivableError(
      `título ${titulo.id} já está ${titulo.status} e não pode ir para ${status}`,
    );
  }
  return { ...titulo, status };
}
