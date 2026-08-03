import test from 'node:test';
import assert from 'node:assert/strict';

import {
  MoneyError,
  add,
  allocate,
  applyRate,
  clampToZero,
  fromBRL,
  roundHalfUp,
  subtract,
  toBRL,
} from '../src/domain/money.ts';

test('fromBRL converte reais para centavos sem erro de ponto flutuante', () => {
  assert.equal(fromBRL(1234.56), 123456);
  assert.equal(fromBRL(0.1) + fromBRL(0.2), fromBRL(0.3));
  assert.equal(fromBRL(19.99), 1999);
  assert.equal(fromBRL(0), 0);
});

test('toBRL formata com separador de milhar e duas casas', () => {
  assert.equal(toBRL(123456), 'R$ 1.234,56');
  assert.equal(toBRL(5), 'R$ 0,05');
  assert.equal(toBRL(100000000), 'R$ 1.000.000,00');
  assert.equal(toBRL(-2500), '-R$ 25,00');
});

test('roundHalfUp arredonda meio para cima em módulo', () => {
  assert.equal(roundHalfUp(2.5), 3);
  assert.equal(roundHalfUp(-2.5), -3);
  assert.equal(roundHalfUp(2.4), 2);
});

test('applyRate aplica percentual arredondando', () => {
  assert.equal(applyRate(10000, 0.02), 200);
  assert.equal(applyRate(333, 0.02), 7); // 6,66 -> 7
});

test('allocate distribui sem perder centavos', () => {
  assert.deepEqual(allocate(10000, 3), [3334, 3333, 3333]);
  assert.deepEqual(allocate(1000, 4), [250, 250, 250, 250]);
  assert.deepEqual(allocate(7, 3), [3, 2, 2]);

  for (const total of [1, 99, 100_000, 123_457]) {
    for (const partes of [1, 2, 3, 7, 12]) {
      const soma = allocate(total, partes).reduce((a, b) => a + b, 0);
      assert.equal(soma, total, `${total} em ${partes} partes`);
    }
  }
});

test('allocate rejeita número de partes inválido', () => {
  assert.throws(() => allocate(100, 0), MoneyError);
  assert.throws(() => allocate(100, 2.5), MoneyError);
});

test('operações rejeitam valores não inteiros', () => {
  assert.throws(() => add(10.5), MoneyError);
  assert.throws(() => subtract(10.5, 1), MoneyError);
});

test('clampToZero nunca devolve negativo', () => {
  assert.equal(clampToZero(-500), 0);
  assert.equal(clampToZero(500), 500);
});
