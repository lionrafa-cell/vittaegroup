import test from 'node:test';
import assert from 'node:assert/strict';

import { CURVA_PADRAO, projetarFluxo } from '../src/domain/cashflow.ts';
import { criarReceivable, encerrar, registrarPagamento } from '../src/domain/receivable.ts';

const REFERENCIA = '2026-08-03';

function titulo(id: string, valorOriginal: number, vencimentoEm: string) {
  return criarReceivable({
    id,
    clinicaId: 'cli_1',
    pacienteId: 'pac_1',
    descricao: id,
    valorOriginal,
    emitidoEm: '2026-01-01',
    vencimentoEm,
  });
}

test('carteira vazia projeta zero', () => {
  const projecao = projetarFluxo([], { referencia: REFERENCIA });
  assert.deepEqual(projecao.periodos, []);
  assert.equal(projecao.totalPrevisto, 0);
  assert.equal(projecao.totalProvavel, 0);
});

test('títulos a vencer caem na competência do próprio vencimento', () => {
  const projecao = projetarFluxo(
    [titulo('a', 100_000, '2026-09-15'), titulo('b', 50_000, '2026-10-05')],
    { referencia: REFERENCIA },
  );
  assert.deepEqual(
    projecao.periodos.map((periodo) => periodo.competencia),
    ['2026-09', '2026-10'],
  );
  assert.equal(projecao.totalPrevisto, 150_000);
  assert.equal(projecao.periodos[0]?.provavel, Math.round(100_000 * CURVA_PADRAO.a_vencer));
});

test('títulos vencidos caem na competência corrente, não na do vencimento', () => {
  const projecao = projetarFluxo([titulo('a', 100_000, '2026-03-10')], {
    referencia: REFERENCIA,
  });
  assert.equal(projecao.periodos.length, 1);
  assert.equal(projecao.periodos[0]?.competencia, '2026-08');
});

test('o previsto de um vencido inclui multa e juros', () => {
  const projecao = projetarFluxo([titulo('a', 100_000, '2026-07-04')], {
    referencia: REFERENCIA,
  });
  // 30 dias de atraso: R$ 1.000 + R$ 20 de multa + R$ 10 de juros.
  assert.equal(projecao.totalPrevisto, 103_000);
});

test('a curva de recuperação desconta o provável conforme o aging', () => {
  const projecao = projetarFluxo([titulo('a', 100_000, '2026-01-04')], {
    referencia: REFERENCIA,
  });
  const periodo = projecao.periodos[0];
  assert.ok(periodo !== undefined);
  assert.equal(periodo.provavel, Math.round(periodo.previsto * CURVA_PADRAO.acima_d90));
  assert.ok(periodo.provavel < periodo.previsto / 5, 'crédito muito antigo vale pouco no caixa');
});

test('o provável nunca supera o previsto', () => {
  const projecao = projetarFluxo(
    [
      titulo('a', 100_000, '2026-09-15'),
      titulo('b', 200_000, '2026-07-20'),
      titulo('c', 300_000, '2026-02-01'),
    ],
    { referencia: REFERENCIA },
  );
  assert.ok(projecao.totalProvavel < projecao.totalPrevisto);
  for (const periodo of projecao.periodos) {
    assert.ok(periodo.provavel <= periodo.previsto);
  }
});

test('títulos quitados, cancelados e perdidos saem da projeção', () => {
  const quitado = registrarPagamento(titulo('a', 100_000, '2026-09-15'), 100_000);
  const cancelado = encerrar(titulo('b', 100_000, '2026-09-15'), 'cancelado');
  const perdido = encerrar(titulo('c', 100_000, '2026-09-15'), 'perdido');
  const projecao = projetarFluxo([quitado, cancelado, perdido], { referencia: REFERENCIA });
  assert.deepEqual(projecao.periodos, []);
});

test('pagamento parcial projeta apenas o saldo', () => {
  const parcial = registrarPagamento(titulo('a', 100_000, '2026-09-15'), 40_000);
  const projecao = projetarFluxo([parcial], { referencia: REFERENCIA });
  assert.equal(projecao.totalPrevisto, 60_000);
});

test('o corte por meses limita o horizonte projetado', () => {
  const projecao = projetarFluxo(
    [
      titulo('a', 100_000, '2026-09-15'),
      titulo('b', 100_000, '2026-10-15'),
      titulo('c', 100_000, '2026-11-15'),
    ],
    { referencia: REFERENCIA, meses: 2 },
  );
  assert.equal(projecao.periodos.length, 2);
  assert.equal(projecao.totalPrevisto, 200_000, 'o total reflete apenas o horizonte pedido');
});

test('as competências vêm em ordem cronológica', () => {
  const projecao = projetarFluxo(
    [
      titulo('c', 100_000, '2026-11-15'),
      titulo('a', 100_000, '2026-09-15'),
      titulo('b', 100_000, '2026-10-15'),
    ],
    { referencia: REFERENCIA },
  );
  const competencias = projecao.periodos.map((periodo) => periodo.competencia);
  assert.deepEqual(competencias, [...competencias].sort());
});
