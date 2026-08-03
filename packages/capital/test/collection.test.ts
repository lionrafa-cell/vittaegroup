import test from 'node:test';
import assert from 'node:assert/strict';

import {
  REGUA_PADRAO,
  acoesPendentes,
  agendaRegua,
  prioridadeCobranca,
  proximaAcao,
} from '../src/domain/collection.ts';
import { criarReceivable, encerrar, registrarPagamento } from '../src/domain/receivable.ts';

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

test('a agenda ancora cada etapa no vencimento', () => {
  const agenda = agendaRegua(titulo(), REGUA_PADRAO, '2026-06-10');
  const lembrete = agenda.find((acao) => acao.etapa.id === 'lembrete-previo');
  const encaminhamento = agenda.find((acao) => acao.etapa.id === 'encaminhamento');

  assert.equal(lembrete?.agendadaPara, '2026-06-07');
  assert.equal(lembrete?.emDias, -3, 'já passou há 3 dias');
  assert.equal(encaminhamento?.agendadaPara, '2026-08-09');
  assert.equal(encaminhamento?.emDias, 60, 'ainda faltam 60 dias');
});

test('antes de qualquer etapa não há ação pendente', () => {
  assert.equal(proximaAcao(titulo(), { referencia: '2026-06-01' }), undefined);
});

test('a próxima ação é a mais atrasada ainda não executada', () => {
  const t = titulo();
  const primeira = proximaAcao(t, { referencia: '2026-06-12' });
  assert.equal(primeira?.etapa.id, 'lembrete-previo');

  const segunda = proximaAcao(t, {
    referencia: '2026-06-12',
    executadas: ['lembrete-previo'],
  });
  assert.equal(segunda?.etapa.id, 'vence-hoje');

  const terceira = proximaAcao(t, {
    referencia: '2026-06-12',
    executadas: ['lembrete-previo', 'vence-hoje'],
  });
  assert.equal(terceira?.etapa.id, 'atraso-imediato');
});

test('etapas futuras não entram na fila', () => {
  const pendentes = acoesPendentes(titulo(), { referencia: '2026-06-12' });
  assert.ok(pendentes.every((acao) => acao.emDias <= 0));
  assert.ok(!pendentes.some((acao) => acao.etapa.id === 'contato-humano'));
});

test('sem consentimento só rodam etapas que não exigem opt-in', () => {
  const pendentes = acoesPendentes(titulo(), {
    referencia: '2026-08-20',
    consentimento: false,
  });
  assert.ok(pendentes.length > 0);
  assert.ok(
    pendentes.every((acao) => !acao.etapa.exigeConsentimento),
    'nenhuma etapa eletiva é disparada sem consentimento',
  );
  assert.equal(pendentes[0]?.etapa.id, 'contato-humano');
});

test('título fora da carteira ativa não gera cobrança', () => {
  const quitado = registrarPagamento(titulo(), 100_000);
  assert.deepEqual(acoesPendentes(quitado, { referencia: '2026-08-20' }), []);

  const renegociado = encerrar(titulo(), 'renegociado');
  assert.deepEqual(acoesPendentes(renegociado, { referencia: '2026-08-20' }), []);
});

test('prioridade cresce com valor e com o tempo de atraso', () => {
  const alto = titulo(500_000);
  const baixo = titulo(50_000);
  assert.ok(prioridadeCobranca(alto, '2026-07-10') > prioridadeCobranca(baixo, '2026-07-10'));
  assert.ok(prioridadeCobranca(alto, '2026-07-10') > prioridadeCobranca(alto, '2026-06-15'));
});

test('prioridade decai após 90 dias, quando a recuperação cai', () => {
  const t = titulo();
  const noventa = prioridadeCobranca(t, '2026-09-08');
  const trezentos = prioridadeCobranca(t, '2027-04-06');
  assert.ok(trezentos < noventa, 'título muito antigo perde prioridade na fila');
});

test('título a vencer tem prioridade zero', () => {
  assert.equal(prioridadeCobranca(titulo(), '2026-06-01'), 0);
});
