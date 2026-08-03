import test from 'node:test';
import assert from 'node:assert/strict';

import { calcularIndicadores, receitaSobreRecuperado } from '../src/domain/kpi.ts';
import { criarReceivable, encerrar, registrarPagamento } from '../src/domain/receivable.ts';

const REFERENCIA = '2026-08-03';

function titulo(id: string, valorOriginal: number, vencimentoEm: string, emitidoEm = '2026-01-01') {
  return criarReceivable({
    id,
    clinicaId: 'cli_1',
    pacienteId: 'pac_1',
    descricao: id,
    valorOriginal,
    emitidoEm,
    vencimentoEm,
  });
}

test('carteira vazia não divide por zero', () => {
  const kpi = calcularIndicadores([], REFERENCIA);
  assert.equal(kpi.taxaInadimplencia, 0);
  assert.equal(kpi.taxaRecuperacao, 0);
  assert.equal(kpi.atrasoMedioPonderado, 0);
  assert.equal(kpi.prazoMedioRecebimento, 0);
  assert.equal(kpi.aging.length, 6, 'todas as faixas aparecem, mesmo zeradas');
});

test('inadimplência é a fração vencida da carteira ativa', () => {
  const kpi = calcularIndicadores(
    [titulo('a', 100_000, '2026-09-15'), titulo('b', 100_000, '2026-07-01')],
    REFERENCIA,
  );
  assert.equal(kpi.carteiraAtiva, 200_000);
  assert.equal(kpi.saldoVencido, 100_000);
  assert.equal(kpi.taxaInadimplencia, 0.5);
});

test('recuperação considera o principal efetivamente recebido', () => {
  const parcial = registrarPagamento(titulo('a', 100_000, '2026-07-01'), 25_000);
  const kpi = calcularIndicadores([parcial], REFERENCIA);
  assert.equal(kpi.valorEmitido, 100_000);
  assert.equal(kpi.valorRecebido, 25_000);
  assert.equal(kpi.taxaRecuperacao, 0.25);
  assert.equal(kpi.carteiraAtiva, 75_000);
});

test('títulos cancelados saem de todas as bases', () => {
  const cancelado = encerrar(titulo('a', 100_000, '2026-07-01'), 'cancelado');
  const kpi = calcularIndicadores([cancelado, titulo('b', 50_000, '2026-09-15')], REFERENCIA);
  assert.equal(kpi.valorEmitido, 50_000);
  assert.equal(kpi.carteiraAtiva, 50_000);
});

test('perda é registrada sem sumir da base emitida', () => {
  const perdido = encerrar(titulo('a', 100_000, '2026-01-05'), 'perdido');
  const kpi = calcularIndicadores([perdido], REFERENCIA);
  assert.equal(kpi.valorEmitido, 100_000);
  assert.equal(kpi.valorPerdido, 100_000);
  assert.equal(kpi.carteiraAtiva, 0, 'perda não fica na carteira ativa');
});

test('parcelas de acordo não inflam o valor emitido', () => {
  const origem = encerrar(titulo('origem', 100_000, '2026-05-01'), 'renegociado');
  const parcela = criarReceivable({
    id: 'p1',
    clinicaId: 'cli_1',
    pacienteId: 'pac_1',
    descricao: 'parcela 1/2',
    valorOriginal: 52_000,
    emitidoEm: REFERENCIA,
    vencimentoEm: '2026-09-03',
    origemId: 'origem',
  });
  const kpi = calcularIndicadores([origem, parcela], REFERENCIA);
  assert.equal(kpi.valorEmitido, 100_000, 'a dívida entrou na base uma única vez');
  assert.equal(kpi.carteiraAtiva, 52_000);
});

test('aging distribui a carteira por faixa com participação somando 1', () => {
  const kpi = calcularIndicadores(
    [
      titulo('a', 100_000, '2026-09-15'),
      titulo('b', 100_000, '2026-07-25'),
      titulo('c', 100_000, '2026-06-20'),
      titulo('d', 100_000, '2026-01-10'),
    ],
    REFERENCIA,
  );
  const porFaixa = new Map(kpi.aging.map((linha) => [linha.faixa, linha]));
  assert.equal(porFaixa.get('a_vencer')?.saldo, 100_000);
  assert.equal(porFaixa.get('d1_a_d15')?.saldo, 100_000);
  assert.equal(porFaixa.get('d31_a_d60')?.saldo, 100_000);
  assert.equal(porFaixa.get('acima_d90')?.saldo, 100_000);

  const soma = kpi.aging.reduce((total, linha) => total + linha.participacao, 0);
  assert.ok(Math.abs(soma - 1) < 1e-6);
});

test('atraso médio é ponderado pelo saldo, não pela contagem', () => {
  // R$ 9.000 com 10 dias e R$ 1.000 com 100 dias -> média puxada pelo saldo maior.
  const kpi = calcularIndicadores(
    [titulo('a', 900_000, '2026-07-24'), titulo('b', 100_000, '2026-04-25')],
    REFERENCIA,
  );
  assert.equal(kpi.atrasoMedioPonderado, 19);
});

test('prazo médio de recebimento usa os títulos liquidados', () => {
  const pago = registrarPagamento(
    titulo('a', 100_000, '2026-02-01', '2026-01-02'),
    100_000,
  );
  const kpi = calcularIndicadores([pago], REFERENCIA);
  assert.equal(kpi.prazoMedioRecebimento, 30);
});

test('take rate reparte o recuperado sem perder centavo', () => {
  const repasse = receitaSobreRecuperado(100_001, 0.15);
  assert.equal(repasse.taxaCapital, 15_000);
  assert.equal(repasse.taxaCapital + repasse.repasseClinica, 100_001);
});

test('take rate fora da faixa é rejeitado', () => {
  assert.throws(() => receitaSobreRecuperado(1000, 1.5), /take rate inválido/);
});
