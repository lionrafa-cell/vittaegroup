/**
 * Projeção de fluxo de caixa da carteira.
 *
 * A pergunta que a Fase 1 precisa responder é uma só: *quanto entra, e quando?*
 * A projeção agrega títulos e parcelas por competência (`YYYY-MM`) e aplica uma
 * curva de recuperação por faixa de atraso — projetar 100% de um título com 120
 * dias de mora seria mentir para o próprio caixa.
 */

import { type Cents, add, applyRate } from './money.ts';
import { type IsoDate, competencia, today } from './dates.ts';
import {
  type FaixaAging,
  type PoliticaEncargos,
  POLITICA_PADRAO,
  type Receivable,
  calcularEncargos,
  estaAtivo,
  faixaAging,
} from './receivable.ts';

/**
 * Probabilidade de recuperação por faixa de aging. Valores iniciais são
 * conservadores e devem ser recalibrados com a carteira real do piloto (CAP-24).
 */
export type CurvaRecuperacao = Record<FaixaAging, number>;

export const CURVA_PADRAO: CurvaRecuperacao = {
  a_vencer: 0.95,
  d1_a_d15: 0.8,
  d16_a_d30: 0.6,
  d31_a_d60: 0.4,
  d61_a_d90: 0.25,
  acima_d90: 0.1,
};

export interface PeriodoFluxo {
  /** Competência `YYYY-MM`. */
  competencia: string;
  /** Soma nominal esperada (principal + encargos) vencendo no período. */
  previsto: Cents;
  /** Previsto ponderado pela curva de recuperação. */
  provavel: Cents;
  /** Quantidade de títulos que compõem o período. */
  titulos: number;
}

export interface ProjecaoFluxo {
  referencia: IsoDate;
  periodos: PeriodoFluxo[];
  totalPrevisto: Cents;
  totalProvavel: Cents;
}

export interface OpcoesProjecao {
  referencia?: IsoDate;
  curva?: CurvaRecuperacao;
  politica?: PoliticaEncargos;
  /** Quantidade de competências à frente a projetar. Vencidos entram no 1º período. */
  meses?: number;
}

/**
 * Projeta a entrada de caixa por competência.
 *
 * Títulos já vencidos são alocados na competência corrente: o caixa que eles
 * geram, se gerarem, é o de agora — não o do mês em que venceram.
 */
export function projetarFluxo(
  titulos: readonly Receivable[],
  opcoes: OpcoesProjecao = {},
): ProjecaoFluxo {
  const referencia = opcoes.referencia ?? today();
  const curva = opcoes.curva ?? CURVA_PADRAO;
  const politica = opcoes.politica ?? POLITICA_PADRAO;
  const competenciaAtual = competencia(referencia);

  const acumulado = new Map<string, PeriodoFluxo>();

  for (const titulo of titulos) {
    if (!estaAtivo(titulo)) continue;

    const encargos = calcularEncargos(titulo, referencia, politica);
    if (encargos.total <= 0) continue;

    const faixa = faixaAging(titulo, referencia);
    const chave =
      faixa === 'a_vencer'
        ? competencia(titulo.vencimentoEm)
        : competenciaAtual;

    const periodo = acumulado.get(chave) ?? {
      competencia: chave,
      previsto: 0,
      provavel: 0,
      titulos: 0,
    };
    periodo.previsto = add(periodo.previsto, encargos.total);
    periodo.provavel = add(periodo.provavel, applyRate(encargos.total, curva[faixa]));
    periodo.titulos += 1;
    acumulado.set(chave, periodo);
  }

  let periodos = [...acumulado.values()].sort((a, b) => a.competencia.localeCompare(b.competencia));

  if (opcoes.meses !== undefined) {
    if (!Number.isInteger(opcoes.meses) || opcoes.meses <= 0) {
      throw new Error(`meses inválido: ${opcoes.meses}`);
    }
    periodos = periodos.slice(0, opcoes.meses);
  }

  return {
    referencia,
    periodos,
    totalPrevisto: add(...periodos.map((periodo) => periodo.previsto)),
    totalProvavel: add(...periodos.map((periodo) => periodo.provavel)),
  };
}
