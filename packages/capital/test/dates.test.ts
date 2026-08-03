import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DateError,
  addDays,
  addMonths,
  assertIsoDate,
  competencia,
  daysBetween,
  isBefore,
  maxDate,
} from '../src/domain/dates.ts';

test('assertIsoDate rejeita formato e datas inexistentes', () => {
  assert.equal(assertIsoDate('2026-02-28'), '2026-02-28');
  assert.throws(() => assertIsoDate('28/02/2026'), DateError);
  assert.throws(() => assertIsoDate('2026-02-30'), DateError);
  assert.throws(() => assertIsoDate('2026-13-01'), DateError);
});

test('daysBetween conta dias corridos com sinal', () => {
  assert.equal(daysBetween('2026-01-01', '2026-01-31'), 30);
  assert.equal(daysBetween('2026-01-31', '2026-01-01'), -30);
  assert.equal(daysBetween('2026-01-01', '2026-01-01'), 0);
});

test('daysBetween atravessa horário de verão sem perder dia', () => {
  // Faixas historicamente sensíveis a mudanças de fuso no Brasil e nos EUA.
  assert.equal(daysBetween('2026-02-14', '2026-02-15'), 1);
  assert.equal(daysBetween('2026-03-07', '2026-03-09'), 2);
  assert.equal(daysBetween('2026-10-17', '2026-10-19'), 2);
});

test('addDays soma e subtrai atravessando meses e anos', () => {
  assert.equal(addDays('2026-01-31', 1), '2026-02-01');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2026-03-01', -1), '2026-02-28');
});

test('addMonths ancora no último dia quando o dia não existe', () => {
  assert.equal(addMonths('2026-01-31', 1), '2026-02-28');
  assert.equal(addMonths('2024-01-31', 1), '2024-02-29'); // bissexto
  assert.equal(addMonths('2026-01-15', 12), '2027-01-15');
  assert.equal(addMonths('2026-03-31', -1), '2026-02-28');
});

test('competencia extrai o mês de referência', () => {
  assert.equal(competencia('2026-08-03'), '2026-08');
});

test('comparações de data', () => {
  assert.equal(isBefore('2026-01-01', '2026-01-02'), true);
  assert.equal(isBefore('2026-01-02', '2026-01-01'), false);
  assert.equal(maxDate('2026-01-02', '2026-01-01'), '2026-01-02');
});
