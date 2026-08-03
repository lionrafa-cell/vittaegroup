import test from 'node:test';
import assert from 'node:assert/strict';

import {
  ReceivableError,
  calcularEncargos,
  criarReceivable,
  diasAtraso,
  encerrar,
  estaVencido,
  faixaAging,
  registrarPagamento,
  saldoPrincipal,
  validarPolitica,
} from '../src/domain/receivable.ts';

function titulo(valorOriginal = 100_000, vencimentoEm = '2026-06-10') {
  return criarReceivable({
    id: 'tit_1',
    clinicaId: 'cli_1',
    pacienteId: 'pac_1',
    descricao: 'Tratamento',
    valorOriginal,
    emitidoEm: '2026-05-10',
    vencimentoEm,
  });
}

test('criarReceivable valida valor e datas', () => {
  assert.throws(() => titulo(0), ReceivableError);
  assert.throws(() => titulo(-100), ReceivableError);
  assert.throws(
    () =>
      criarReceivable({
        id: 'x',
        clinicaId: 'c',
        pacienteId: 'p',
        descricao: 'd',
        valorOriginal: 1000,
        emitidoEm: '2026-06-10',
        vencimentoEm: '2026-06-09',
      }),
    ReceivableError,
  );
});

test('título novo nasce aberto e sem pagamento', () => {
  const t = titulo();
  assert.equal(t.status, 'aberto');
  assert.equal(t.valorPago, 0);
  assert.equal(saldoPrincipal(t), 100_000);
});

test('diasAtraso e faixaAging classificam a mora', () => {
  const t = titulo();
  assert.equal(diasAtraso(t, '2026-06-01'), 0);
  assert.equal(estaVencido(t, '2026-06-10'), false);
  assert.equal(diasAtraso(t, '2026-06-25'), 15);

  assert.equal(faixaAging(t, '2026-06-05'), 'a_vencer');
  assert.equal(faixaAging(t, '2026-06-25'), 'd1_a_d15');
  assert.equal(faixaAging(t, '2026-07-10'), 'd16_a_d30');
  assert.equal(faixaAging(t, '2026-08-09'), 'd31_a_d60');
  assert.equal(faixaAging(t, '2026-09-08'), 'd61_a_d90');
  assert.equal(faixaAging(t, '2026-12-10'), 'acima_d90');
});

test('sem atraso não há encargos', () => {
  const encargos = calcularEncargos(titulo(), '2026-06-10');
  assert.deepEqual(encargos, {
    principal: 100_000,
    multa: 0,
    juros: 0,
    total: 100_000,
    diasAtraso: 0,
  });
});

test('multa de 2% e juros de 1% a.m. pro rata die', () => {
  // 30 dias de atraso sobre R$ 1.000,00: multa R$ 20,00 + juros R$ 10,00.
  const encargos = calcularEncargos(titulo(), '2026-07-10');
  assert.equal(encargos.diasAtraso, 30);
  assert.equal(encargos.multa, 2000);
  assert.equal(encargos.juros, 1000);
  assert.equal(encargos.total, 103_000);
});

test('juros são simples: 60 dias custa o dobro de 30, não mais', () => {
  const a = calcularEncargos(titulo(), '2026-07-10');
  const b = calcularEncargos(titulo(), '2026-08-09');
  assert.equal(b.juros, a.juros * 2);
  assert.equal(b.multa, a.multa, 'multa incide uma única vez');
});

test('encargos incidem sobre o saldo, não sobre o valor de face', () => {
  const parcial = registrarPagamento(titulo(), 60_000, '2026-06-15');
  const encargos = calcularEncargos(parcial, '2026-07-10');
  assert.equal(encargos.principal, 40_000);
  assert.equal(encargos.multa, 800);
  assert.equal(encargos.juros, 400);
});

test('carência adia o início dos encargos', () => {
  const politica = { multa: 0.02, jurosMensal: 0.01, carenciaDias: 5 };
  const dentro = calcularEncargos(titulo(), '2026-06-14', politica);
  assert.equal(dentro.total, 100_000, 'dentro da carência nada é cobrado');

  const fora = calcularEncargos(titulo(), '2026-06-25', politica);
  assert.equal(fora.diasAtraso, 15);
  assert.equal(fora.juros, 333, 'juros contam 10 dias, não 15');
});

test('política acima do teto legal é rejeitada', () => {
  assert.throws(
    () => validarPolitica({ multa: 0.05, jurosMensal: 0.01, carenciaDias: 0 }),
    ReceivableError,
  );
  assert.throws(
    () => validarPolitica({ multa: 0.02, jurosMensal: 0.05, carenciaDias: 0 }),
    ReceivableError,
  );
});

test('pagamento parcial mantém aberto; pagamento total quita', () => {
  const parcial = registrarPagamento(titulo(), 40_000);
  assert.equal(parcial.status, 'aberto');
  assert.equal(saldoPrincipal(parcial), 60_000);

  const quitado = registrarPagamento(parcial, 60_000);
  assert.equal(quitado.status, 'pago');
  assert.equal(saldoPrincipal(quitado), 0);
});

test('pagamento acima do saldo é recusado', () => {
  assert.throws(() => registrarPagamento(titulo(), 100_001), ReceivableError);
  assert.throws(() => registrarPagamento(titulo(), 0), ReceivableError);
});

test('título quitado não aceita novo pagamento nem encerramento', () => {
  const quitado = registrarPagamento(titulo(), 100_000);
  assert.throws(() => registrarPagamento(quitado, 100), ReceivableError);
  assert.throws(() => encerrar(quitado, 'cancelado'), ReceivableError);
  assert.equal(calcularEncargos(quitado, '2026-12-01').total, 0);
});

test('encerramento leva o título para fora da carteira ativa', () => {
  const perdido = encerrar(titulo(), 'perdido');
  assert.equal(perdido.status, 'perdido');
  assert.equal(calcularEncargos(perdido, '2026-12-01').juros, 0, 'não corre juros após baixa');
});
