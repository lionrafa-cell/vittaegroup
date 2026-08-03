/**
 * Aritmética monetária em centavos inteiros.
 *
 * Dinheiro nunca é representado como ponto flutuante: `0.1 + 0.2 !== 0.3` e um
 * erro de arredondamento em carteira de cobrança vira divergência de repasse.
 * Todo valor no domínio da Capital é um inteiro de centavos de BRL.
 */

/** Valor monetário em centavos de BRL. Sempre inteiro, pode ser negativo. */
export type Cents = number;

export class MoneyError extends Error {}

/** Garante que o número é um inteiro de centavos utilizável. */
export function assertCents(value: number, label = 'valor'): Cents {
  if (!Number.isInteger(value)) {
    throw new MoneyError(`${label} deve ser inteiro em centavos, recebido ${value}`);
  }
  if (!Number.isSafeInteger(value)) {
    throw new MoneyError(`${label} excede a faixa segura de inteiros`);
  }
  return value;
}

/** Converte reais (ex.: 1234.56) para centavos (123456). */
export function fromBRL(reais: number): Cents {
  if (!Number.isFinite(reais)) {
    throw new MoneyError(`valor em reais inválido: ${reais}`);
  }
  return roundHalfUp(reais * 100);
}

/** Formata centavos como string BRL: 123456 -> "R$ 1.234,56". */
export function toBRL(cents: Cents): string {
  assertCents(cents);
  const negative = cents < 0;
  const abs = Math.abs(cents);
  const inteiro = Math.trunc(abs / 100).toString();
  const decimal = (abs % 100).toString().padStart(2, '0');
  const agrupado = inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${negative ? '-' : ''}R$ ${agrupado},${decimal}`;
}

/**
 * Arredonda meio para cima em módulo (half-up simétrico): 2.5 -> 3, -2.5 -> -3.
 * É a convenção usada em cobrança no Brasil e evita o viés do `Math.round`
 * sobre valores negativos.
 */
export function roundHalfUp(value: number): number {
  return Math.sign(value) * Math.round(Math.abs(value));
}

export function add(...values: Cents[]): Cents {
  return values.reduce<Cents>((total, value) => total + assertCents(value), 0);
}

export function subtract(a: Cents, b: Cents): Cents {
  return assertCents(a) - assertCents(b);
}

/** Aplica uma taxa (ex.: 0.02 para 2%) sobre um valor, arredondando half-up. */
export function applyRate(cents: Cents, rate: number): Cents {
  assertCents(cents);
  if (!Number.isFinite(rate)) {
    throw new MoneyError(`taxa inválida: ${rate}`);
  }
  return roundHalfUp(cents * rate);
}

/** Nunca deixa o valor cair abaixo de zero (usado em abatimentos). */
export function clampToZero(cents: Cents): Cents {
  return assertCents(cents) < 0 ? 0 : cents;
}

/**
 * Divide um valor em `parts` partes iguais sem perder nem criar centavos.
 * O resíduo é distribuído nas primeiras parcelas — convenção de carnê, em que a
 * primeira parcela absorve a diferença e as demais ficam redondas.
 *
 * allocate(10000, 3) -> [3334, 3333, 3333]
 */
export function allocate(cents: Cents, parts: number): Cents[] {
  assertCents(cents);
  if (!Number.isInteger(parts) || parts <= 0) {
    throw new MoneyError(`número de partes inválido: ${parts}`);
  }
  const base = Math.trunc(cents / parts);
  const residuo = cents - base * parts;
  const sinal = Math.sign(residuo) || 1;
  const restantes = Math.abs(residuo);
  return Array.from({ length: parts }, (_unused, index) =>
    index < restantes ? base + sinal : base,
  );
}

export const ZERO: Cents = 0;
