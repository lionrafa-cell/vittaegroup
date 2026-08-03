/**
 * Motor de parcelamento (renegociação) — Tabela Price.
 *
 * Recuperar crédito de clínica é, na prática, transformar um título vencido em
 * um carnê que o paciente consegue pagar. O plano é gerado uma única vez e
 * congela os encargos até a data do acordo; a partir daí valem as parcelas.
 */

import { type Cents, add, allocate, applyRate, assertCents, roundHalfUp, subtract } from './money.ts';
import { type IsoDate, addMonths, assertIsoDate, daysBetween, today } from './dates.ts';

export class InstallmentError extends Error {}

export interface PoliticaParcelamento {
  /** Número máximo de parcelas ofertável sem aprovação. */
  maxParcelas: number;
  /** Valor mínimo de cada parcela — evita carnê que não paga o custo de cobrança. */
  parcelaMinima: Cents;
  /** Juros de financiamento ao mês aplicados no plano. */
  jurosMensal: number;
  /** Desconto máximo sobre encargos que a negociação pode conceder. */
  descontoMaximo: number;
}

export const POLITICA_PARCELAMENTO_PADRAO: PoliticaParcelamento = {
  maxParcelas: 12,
  parcelaMinima: 5000,
  jurosMensal: 0.0199,
  descontoMaximo: 0.5,
};

export interface Parcela {
  numero: number;
  vencimentoEm: IsoDate;
  valor: Cents;
}

export interface PlanoParcelamento {
  /** Valor devido antes de desconto e entrada. */
  valorDevido: Cents;
  desconto: Cents;
  entrada: Cents;
  /** Base efetivamente financiada: devido - desconto - entrada. */
  valorFinanciado: Cents;
  jurosMensal: number;
  parcelas: Parcela[];
  /** Soma das parcelas. */
  totalParcelas: Cents;
  /** Custo do financiamento: totalParcelas - valorFinanciado. */
  custoFinanciamento: Cents;
  /** Entrada + soma das parcelas — o que o paciente desembolsa no total. */
  totalAcordo: Cents;
}

export interface EntradaPlano {
  valorDevido: Cents;
  numeroParcelas: number;
  /** Vencimento da primeira parcela. As demais seguem mensalmente. */
  primeiroVencimento: IsoDate;
  entrada?: Cents;
  desconto?: Cents;
  politica?: PoliticaParcelamento;
  /** Data de referência para validar o primeiro vencimento. */
  referencia?: IsoDate;
}

/**
 * Prestação da Tabela Price: `PMT = PV · i / (1 − (1 + i)^−n)`.
 * Com juros zero degenera para a divisão simples.
 */
export function prestacaoPrice(valorFinanciado: Cents, jurosMensal: number, n: number): number {
  if (jurosMensal === 0) {
    return valorFinanciado / n;
  }
  const fator = jurosMensal / (1 - Math.pow(1 + jurosMensal, -n));
  return valorFinanciado * fator;
}

/**
 * Monta o plano de parcelamento.
 *
 * A Tabela Price supõe pagamento ao fim de cada período, então mesmo um plano de
 * 1x carrega um mês de juros — é dívida diferida, não pagamento à vista. Quitação
 * imediata deve ser registrada como pagamento direto, não como acordo de 1x.
 */
export function montarPlano(input: EntradaPlano): PlanoParcelamento {
  const politica = input.politica ?? POLITICA_PARCELAMENTO_PADRAO;
  const referencia = input.referencia ?? today();
  const entrada = input.entrada ?? 0;
  const desconto = input.desconto ?? 0;

  assertCents(input.valorDevido, 'valorDevido');
  assertCents(entrada, 'entrada');
  assertCents(desconto, 'desconto');
  assertIsoDate(input.primeiroVencimento, 'primeiroVencimento');

  if (input.valorDevido <= 0) {
    throw new InstallmentError('valorDevido deve ser positivo');
  }
  if (entrada < 0 || desconto < 0) {
    throw new InstallmentError('entrada e desconto não podem ser negativos');
  }
  if (desconto > applyRate(input.valorDevido, politica.descontoMaximo)) {
    throw new InstallmentError(
      `desconto acima do teto de ${politica.descontoMaximo * 100}% exige aprovação`,
    );
  }
  if (!Number.isInteger(input.numeroParcelas) || input.numeroParcelas <= 0) {
    throw new InstallmentError(`numeroParcelas inválido: ${input.numeroParcelas}`);
  }
  if (input.numeroParcelas > politica.maxParcelas) {
    throw new InstallmentError(
      `numeroParcelas ${input.numeroParcelas} acima do máximo de ${politica.maxParcelas}`,
    );
  }
  if (daysBetween(referencia, input.primeiroVencimento) < 0) {
    throw new InstallmentError('primeiroVencimento não pode ser anterior à data de referência');
  }

  const valorFinanciado = subtract(subtract(input.valorDevido, desconto), entrada);
  if (valorFinanciado <= 0) {
    throw new InstallmentError('desconto e entrada quitam o débito: não há o que parcelar');
  }

  const pmtExato = prestacaoPrice(valorFinanciado, politica.jurosMensal, input.numeroParcelas);
  const totalParcelas = roundHalfUp(pmtExato * input.numeroParcelas);
  const valores = allocate(totalParcelas, input.numeroParcelas);

  const menorParcela = Math.min(...valores);
  if (menorParcela < politica.parcelaMinima) {
    throw new InstallmentError(
      `parcela de ${menorParcela} centavos abaixo do mínimo de ${politica.parcelaMinima}`,
    );
  }

  const parcelas: Parcela[] = valores.map((valor, index) => ({
    numero: index + 1,
    vencimentoEm: addMonths(input.primeiroVencimento, index),
    valor,
  }));

  return {
    valorDevido: input.valorDevido,
    desconto,
    entrada,
    valorFinanciado,
    jurosMensal: politica.jurosMensal,
    parcelas,
    totalParcelas,
    custoFinanciamento: subtract(totalParcelas, valorFinanciado),
    totalAcordo: add(entrada, totalParcelas),
  };
}

/**
 * Simula todas as opções de parcelamento permitidas pela política, descartando
 * as que violam a parcela mínima. É o que o atendente (ou o portal) mostra ao
 * paciente para ele escolher.
 */
export function simularOpcoes(
  input: Omit<EntradaPlano, 'numeroParcelas'>,
): PlanoParcelamento[] {
  const politica = input.politica ?? POLITICA_PARCELAMENTO_PADRAO;
  const opcoes: PlanoParcelamento[] = [];
  for (let n = 1; n <= politica.maxParcelas; n += 1) {
    try {
      opcoes.push(montarPlano({ ...input, numeroParcelas: n }));
    } catch (erro) {
      if (erro instanceof InstallmentError) continue;
      throw erro;
    }
  }
  return opcoes;
}
