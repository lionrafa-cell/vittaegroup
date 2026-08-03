/**
 * Indicadores da carteira.
 *
 * São os números que a clínica cobra da Capital na reunião mensal e os que
 * definem se a Fase 1 está funcionando: quanto da carteira está vencida, quanto
 * dela voltou para o caixa e em quantos dias.
 */

import { type Cents, add, subtract } from './money.ts';
import { type IsoDate, daysBetween, today } from './dates.ts';
import {
  FAIXAS_AGING,
  type FaixaAging,
  type Receivable,
  diasAtraso,
  estaAtivo,
  estaVencido,
  faixaAging,
  saldoPrincipal,
} from './receivable.ts';

export interface Aging {
  faixa: FaixaAging;
  titulos: number;
  saldo: Cents;
  /** Participação da faixa no saldo total da carteira ativa, de 0 a 1. */
  participacao: number;
}

export interface IndicadoresCarteira {
  referencia: IsoDate;
  /** Títulos considerados (todos os status). */
  totalTitulos: number;
  /** Face de tudo que já foi emitido. */
  valorEmitido: Cents;
  /** Principal efetivamente recebido. */
  valorRecebido: Cents;
  /** Saldo em aberto na carteira ativa. */
  carteiraAtiva: Cents;
  /** Parte da carteira ativa já vencida. */
  saldoVencido: Cents;
  /** Baixado como perda. */
  valorPerdido: Cents;
  /** saldoVencido / carteiraAtiva — de 0 a 1. */
  taxaInadimplencia: number;
  /** valorRecebido / valorEmitido — de 0 a 1. */
  taxaRecuperacao: number;
  /** Atraso médio ponderado pelo saldo dos títulos vencidos, em dias. */
  atrasoMedioPonderado: number;
  /** Prazo médio de recebimento dos títulos liquidados, em dias. */
  prazoMedioRecebimento: number;
  aging: Aging[];
}

function divide(numerador: number, denominador: number): number {
  return denominador === 0 ? 0 : numerador / denominador;
}

function arredondar(valor: number, casas = 4): number {
  const fator = 10 ** casas;
  return Math.round(valor * fator) / fator;
}

export function calcularIndicadores(
  titulos: readonly Receivable[],
  referencia: IsoDate = today(),
): IndicadoresCarteira {
  let valorEmitido: Cents = 0;
  let valorRecebido: Cents = 0;
  let carteiraAtiva: Cents = 0;
  let saldoVencido: Cents = 0;
  let valorPerdido: Cents = 0;
  let somaAtrasoPonderado = 0;
  let prazoAcumulado = 0;
  let liquidados = 0;

  const porFaixa = new Map<FaixaAging, { titulos: number; saldo: Cents }>();

  for (const titulo of titulos) {
    // Cancelados nunca representaram receita: não entram em nenhuma base.
    if (titulo.status === 'cancelado') continue;

    // Títulos-parcela de um acordo são re-emissão de uma dívida que já entrou na
    // base pelo título de origem: contá-los de novo inflaria o valor emitido.
    if (titulo.origemId === undefined) {
      valorEmitido = add(valorEmitido, titulo.valorOriginal);
    }
    valorRecebido = add(valorRecebido, titulo.valorPago);

    if (titulo.status === 'perdido') {
      valorPerdido = add(valorPerdido, saldoPrincipal(titulo));
    }

    if (titulo.status === 'pago') {
      liquidados += 1;
      prazoAcumulado += Math.max(0, daysBetween(titulo.emitidoEm, titulo.vencimentoEm));
      continue;
    }

    if (!estaAtivo(titulo)) continue;

    const saldo = saldoPrincipal(titulo);
    carteiraAtiva = add(carteiraAtiva, saldo);

    const faixa = faixaAging(titulo, referencia);
    const bucket = porFaixa.get(faixa) ?? { titulos: 0, saldo: 0 };
    bucket.titulos += 1;
    bucket.saldo = add(bucket.saldo, saldo);
    porFaixa.set(faixa, bucket);

    if (estaVencido(titulo, referencia)) {
      saldoVencido = add(saldoVencido, saldo);
      somaAtrasoPonderado += diasAtraso(titulo, referencia) * saldo;
    }
  }

  const aging: Aging[] = FAIXAS_AGING.map((faixa) => {
    const bucket = porFaixa.get(faixa) ?? { titulos: 0, saldo: 0 };
    return {
      faixa,
      titulos: bucket.titulos,
      saldo: bucket.saldo,
      participacao: arredondar(divide(bucket.saldo, carteiraAtiva)),
    };
  });

  return {
    referencia,
    totalTitulos: titulos.length,
    valorEmitido,
    valorRecebido,
    carteiraAtiva,
    saldoVencido,
    valorPerdido,
    taxaInadimplencia: arredondar(divide(saldoVencido, carteiraAtiva)),
    taxaRecuperacao: arredondar(divide(valorRecebido, valorEmitido)),
    atrasoMedioPonderado: Math.round(divide(somaAtrasoPonderado, saldoVencido)),
    prazoMedioRecebimento: Math.round(divide(prazoAcumulado, liquidados)),
    aging,
  };
}

/**
 * Receita da Capital sobre o que foi efetivamente recuperado (take rate).
 * O modelo é de sucesso: a clínica só paga sobre dinheiro que entrou.
 */
export function receitaSobreRecuperado(recuperado: Cents, takeRate: number): {
  bruto: Cents;
  taxaCapital: Cents;
  repasseClinica: Cents;
} {
  if (takeRate < 0 || takeRate > 1) {
    throw new Error(`take rate inválido: ${takeRate}`);
  }
  const taxaCapital = Math.round(recuperado * takeRate);
  return {
    bruto: recuperado,
    taxaCapital,
    repasseClinica: subtract(recuperado, taxaCapital),
  };
}
