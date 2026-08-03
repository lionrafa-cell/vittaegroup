/**
 * Datas de calendário (`YYYY-MM-DD`) sem fuso horário.
 *
 * Vencimento é um fato de calendário, não um instante: um título vence "no dia
 * 10", independentemente do fuso de quem consulta. Usar `Date` com horário aqui
 * produz atraso fantasma de um dia dependendo do servidor.
 */

/** Data de calendário no formato ISO `YYYY-MM-DD`. */
export type IsoDate = string;

export class DateError extends Error {}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const MS_POR_DIA = 86_400_000;

export function assertIsoDate(value: string, label = 'data'): IsoDate {
  if (!ISO_DATE.test(value)) {
    throw new DateError(`${label} deve estar no formato YYYY-MM-DD, recebido "${value}"`);
  }
  const [ano, mes, dia] = value.split('-').map(Number) as [number, number, number];
  const parsed = new Date(Date.UTC(ano, mes - 1, dia));
  if (
    parsed.getUTCFullYear() !== ano ||
    parsed.getUTCMonth() !== mes - 1 ||
    parsed.getUTCDate() !== dia
  ) {
    throw new DateError(`${label} não existe no calendário: "${value}"`);
  }
  return value;
}

function toUtc(date: IsoDate): Date {
  assertIsoDate(date);
  return new Date(`${date}T00:00:00.000Z`);
}

function fromUtc(date: Date): IsoDate {
  return date.toISOString().slice(0, 10);
}

/** Dias corridos de `from` até `to`. Negativo quando `to` é anterior. */
export function daysBetween(from: IsoDate, to: IsoDate): number {
  return Math.round((toUtc(to).getTime() - toUtc(from).getTime()) / MS_POR_DIA);
}

export function addDays(date: IsoDate, days: number): IsoDate {
  if (!Number.isInteger(days)) {
    throw new DateError(`quantidade de dias deve ser inteira, recebido ${days}`);
  }
  return fromUtc(new Date(toUtc(date).getTime() + days * MS_POR_DIA));
}

/**
 * Soma meses preservando o dia quando possível e ancorando no último dia do mês
 * quando não existe (31/01 + 1 mês -> 28/02). É o comportamento esperado de
 * carnê mensal.
 */
export function addMonths(date: IsoDate, months: number): IsoDate {
  if (!Number.isInteger(months)) {
    throw new DateError(`quantidade de meses deve ser inteira, recebido ${months}`);
  }
  const base = toUtc(date);
  const ano = base.getUTCFullYear();
  const mes = base.getUTCMonth();
  const dia = base.getUTCDate();
  const alvo = new Date(Date.UTC(ano, mes + months, 1));
  const ultimoDia = new Date(
    Date.UTC(alvo.getUTCFullYear(), alvo.getUTCMonth() + 1, 0),
  ).getUTCDate();
  alvo.setUTCDate(Math.min(dia, ultimoDia));
  return fromUtc(alvo);
}

/** Competência `YYYY-MM` de uma data — chave de agregação do fluxo de caixa. */
export function competencia(date: IsoDate): string {
  assertIsoDate(date);
  return date.slice(0, 7);
}

export function isBefore(a: IsoDate, b: IsoDate): boolean {
  return daysBetween(a, b) > 0;
}

export function maxDate(a: IsoDate, b: IsoDate): IsoDate {
  return isBefore(a, b) ? b : a;
}

/** Data de hoje em UTC. Ponto único de leitura de relógio no domínio. */
export function today(): IsoDate {
  return fromUtc(new Date());
}
