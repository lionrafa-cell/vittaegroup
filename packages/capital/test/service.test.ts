import test from 'node:test';
import assert from 'node:assert/strict';

import { CapitalService } from '../src/app/service.ts';
import { InMemoryRepository } from '../src/app/repository.ts';
import { ConflictError, NotFoundError, ValidationError } from '../src/app/errors.ts';
import type { IsoDate } from '../src/domain/dates.ts';

const HOJE: IsoDate = '2026-08-03';

/** Ambiente determinístico: relógio fixo e IDs sequenciais. */
function ambiente(hoje: IsoDate = HOJE) {
  const contadores = new Map<string, number>();
  const service = new CapitalService({
    repo: new InMemoryRepository(),
    clock: () => hoje,
    ids: (prefixo) => {
      const proximo = (contadores.get(prefixo) ?? 0) + 1;
      contadores.set(prefixo, proximo);
      return `${prefixo}_${proximo}`;
    },
  });
  const clinica = service.cadastrarClinica({
    nome: 'Studio Vittae',
    documento: '00.000.000/0001-00',
    takeRate: 0.15,
  });
  const paciente = service.cadastrarPaciente({
    clinicaId: clinica.id,
    nome: 'Ana Ribeiro',
  });
  return { service, clinica, paciente };
}

test('cadastro valida nome e take rate', () => {
  const { service } = ambiente();
  assert.throws(
    () => service.cadastrarClinica({ nome: '  ', documento: 'x', takeRate: 0.1 }),
    ValidationError,
  );
  assert.throws(
    () => service.cadastrarClinica({ nome: 'X', documento: 'x', takeRate: 0.9 }),
    ValidationError,
  );
});

test('título só é lançado para paciente existente na clínica', () => {
  const { service, clinica } = ambiente();
  assert.throws(
    () =>
      service.lancarTitulo({
        clinicaId: clinica.id,
        pacienteId: 'pac_inexistente',
        descricao: 'Consulta',
        valorOriginal: 50_000,
        vencimentoEm: '2026-09-01',
      }),
    NotFoundError,
  );
});

test('uma clínica não enxerga o título de outra', () => {
  const { service, clinica, paciente } = ambiente();
  const titulo = service.lancarTitulo({
    clinicaId: clinica.id,
    pacienteId: paciente.id,
    descricao: 'Consulta',
    valorOriginal: 50_000,
    vencimentoEm: '2026-09-01',
  });

  const outra = service.cadastrarClinica({
    nome: 'Outra Clínica',
    documento: '11.111.111/0001-11',
    takeRate: 0.1,
  });

  assert.throws(() => service.consultarTitulo(outra.id, titulo.id), NotFoundError);
  assert.deepEqual(service.listarTitulos(outra.id), []);
  assert.equal(service.listarTitulos(clinica.id).length, 1);
});

test('consulta traz o título com os encargos da data pedida', () => {
  const { service, clinica, paciente } = ambiente();
  const titulo = service.lancarTitulo({
    clinicaId: clinica.id,
    pacienteId: paciente.id,
    descricao: 'Consulta',
    valorOriginal: 100_000,
    emitidoEm: '2026-06-01',
    vencimentoEm: '2026-07-04',
  });
  const { encargos } = service.consultarTitulo(clinica.id, titulo.id, HOJE);
  assert.equal(encargos.diasAtraso, 30);
  assert.equal(encargos.total, 103_000);
});

test('pagamento atualiza o título e registra o recebimento', () => {
  const { service, clinica, paciente } = ambiente();
  const titulo = service.lancarTitulo({
    clinicaId: clinica.id,
    pacienteId: paciente.id,
    descricao: 'Consulta',
    valorOriginal: 100_000,
    vencimentoEm: '2026-09-01',
  });

  const { titulo: atualizado } = service.registrarPagamento({
    clinicaId: clinica.id,
    tituloId: titulo.id,
    valor: 100_000,
  });
  assert.equal(atualizado.status, 'pago');

  assert.throws(
    () =>
      service.registrarPagamento({
        clinicaId: clinica.id,
        tituloId: titulo.id,
        valor: 100,
      }),
    ValidationError,
  );
});

test('acordo encerra a origem e emite um título por parcela', () => {
  const { service, clinica, paciente } = ambiente();
  const titulo = service.lancarTitulo({
    clinicaId: clinica.id,
    pacienteId: paciente.id,
    descricao: 'Implante',
    valorOriginal: 300_000,
    emitidoEm: '2026-05-01',
    vencimentoEm: '2026-06-04',
  });

  const { acordo, parcelas } = service.fecharAcordo({
    clinicaId: clinica.id,
    tituloId: titulo.id,
    numeroParcelas: 6,
    primeiroVencimento: '2026-09-03',
  });

  assert.equal(parcelas.length, 6);
  assert.equal(acordo.parcelaIds.length, 6);
  assert.ok(parcelas.every((parcela) => parcela.origemId === titulo.id));
  assert.deepEqual(
    parcelas.map((parcela) => parcela.vencimentoEm),
    ['2026-09-03', '2026-10-03', '2026-11-03', '2026-12-03', '2027-01-03', '2027-02-03'],
  );

  const origem = service.consultarTitulo(clinica.id, titulo.id).titulo;
  assert.equal(origem.status, 'renegociado');

  // O valor devido com encargos vira a base do plano: 60 dias de atraso.
  assert.equal(acordo.plano.valorDevido, 312_000);
  assert.equal(
    parcelas.reduce((total, parcela) => total + parcela.valorOriginal, 0),
    acordo.plano.totalParcelas,
  );
});

test('entrada do acordo é registrada como pagamento da origem', () => {
  const { service, clinica, paciente } = ambiente();
  const titulo = service.lancarTitulo({
    clinicaId: clinica.id,
    pacienteId: paciente.id,
    descricao: 'Implante',
    valorOriginal: 300_000,
    emitidoEm: '2026-05-01',
    vencimentoEm: '2026-06-04',
  });

  service.fecharAcordo({
    clinicaId: clinica.id,
    tituloId: titulo.id,
    numeroParcelas: 3,
    primeiroVencimento: '2026-09-03',
    entrada: 100_000,
  });

  const origem = service.consultarTitulo(clinica.id, titulo.id).titulo;
  assert.equal(origem.valorPago, 100_000);
  assert.equal(origem.status, 'renegociado');
  assert.equal(service.repasse(clinica.id, '2026-08').recuperado, 100_000);
});

test('título já renegociado não entra em novo acordo', () => {
  const { service, clinica, paciente } = ambiente();
  const titulo = service.lancarTitulo({
    clinicaId: clinica.id,
    pacienteId: paciente.id,
    descricao: 'Implante',
    valorOriginal: 300_000,
    emitidoEm: '2026-05-01',
    vencimentoEm: '2026-06-04',
  });
  service.fecharAcordo({
    clinicaId: clinica.id,
    tituloId: titulo.id,
    numeroParcelas: 3,
    primeiroVencimento: '2026-09-03',
  });

  assert.throws(
    () =>
      service.fecharAcordo({
        clinicaId: clinica.id,
        tituloId: titulo.id,
        numeroParcelas: 3,
        primeiroVencimento: '2026-09-03',
      }),
    ConflictError,
  );
  assert.throws(
    () => service.simularAcordo({ clinicaId: clinica.id, tituloId: titulo.id }),
    ConflictError,
  );
});

test('simulação lista opções a partir do valor devido com encargos', () => {
  const { service, clinica, paciente } = ambiente();
  const titulo = service.lancarTitulo({
    clinicaId: clinica.id,
    pacienteId: paciente.id,
    descricao: 'Implante',
    valorOriginal: 300_000,
    emitidoEm: '2026-05-01',
    vencimentoEm: '2026-06-04',
  });
  const { valorDevido, opcoes } = service.simularAcordo({
    clinicaId: clinica.id,
    tituloId: titulo.id,
    primeiroVencimento: '2026-09-03',
  });
  assert.equal(valorDevido, 312_000);
  assert.equal(opcoes.length, 12);
  assert.ok(opcoes.every((plano) => plano.valorDevido === valorDevido));
});

test('a fila prioriza o título mais caro e mais antigo', () => {
  const { service, clinica, paciente } = ambiente();
  const base = { clinicaId: clinica.id, pacienteId: paciente.id, emitidoEm: '2026-01-02' };
  service.lancarTitulo({ ...base, descricao: 'pequeno', valorOriginal: 30_000, vencimentoEm: '2026-07-25' });
  const grande = service.lancarTitulo({
    ...base,
    descricao: 'grande',
    valorOriginal: 400_000,
    vencimentoEm: '2026-06-01',
  });
  service.lancarTitulo({ ...base, descricao: 'futuro', valorOriginal: 500_000, vencimentoEm: '2026-12-01' });

  const fila = service.filaCobranca(clinica.id);
  assert.equal(fila[0]?.titulo.id, grande.id);
  assert.ok(fila.every((item) => item.acao !== undefined));
  assert.ok(
    fila.every((item) => item.titulo.status === 'aberto'),
    'só títulos ativos entram na fila',
  );
});

test('contato registrado avança a régua e fica no histórico', () => {
  const { service, clinica, paciente } = ambiente();
  const titulo = service.lancarTitulo({
    clinicaId: clinica.id,
    pacienteId: paciente.id,
    descricao: 'Consulta',
    valorOriginal: 100_000,
    emitidoEm: '2026-06-01',
    vencimentoEm: '2026-07-04',
  });

  const antes = service.filaCobranca(clinica.id)[0]?.acao?.etapa.id;
  assert.equal(antes, 'lembrete-previo');

  service.registrarContato({
    clinicaId: clinica.id,
    tituloId: titulo.id,
    etapaId: 'lembrete-previo',
    resultado: 'sem_resposta',
  });

  const depois = service.filaCobranca(clinica.id)[0]?.acao?.etapa.id;
  assert.equal(depois, 'vence-hoje');
  assert.equal(service.historicoCobranca(clinica.id, titulo.id).length, 1);
});

test('etapa inexistente e contato sem consentimento são bloqueados', () => {
  const { service, clinica } = ambiente();
  const semOptIn = service.cadastrarPaciente({
    clinicaId: clinica.id,
    nome: 'Elisa Prado',
    consentimentoContato: false,
  });
  const titulo = service.lancarTitulo({
    clinicaId: clinica.id,
    pacienteId: semOptIn.id,
    descricao: 'Prótese',
    valorOriginal: 100_000,
    emitidoEm: '2026-06-01',
    vencimentoEm: '2026-07-04',
  });

  assert.throws(
    () =>
      service.registrarContato({
        clinicaId: clinica.id,
        tituloId: titulo.id,
        etapaId: 'nao-existe',
        resultado: 'enviado',
      }),
    ValidationError,
  );
  assert.throws(
    () =>
      service.registrarContato({
        clinicaId: clinica.id,
        tituloId: titulo.id,
        etapaId: 'lembrete-previo',
        resultado: 'enviado',
      }),
    ConflictError,
  );

  // A ligação não exige opt-in e continua disponível na fila.
  const acao = service.filaCobranca(clinica.id)[0]?.acao;
  assert.equal(acao?.etapa.id, 'contato-humano');
});

test('opt-out posterior remove as etapas eletivas da fila', () => {
  const { service, clinica, paciente } = ambiente();
  service.lancarTitulo({
    clinicaId: clinica.id,
    pacienteId: paciente.id,
    descricao: 'Consulta',
    valorOriginal: 100_000,
    emitidoEm: '2026-06-01',
    vencimentoEm: '2026-07-04',
  });
  assert.equal(service.filaCobranca(clinica.id)[0]?.acao?.etapa.id, 'lembrete-previo');

  service.definirConsentimento(clinica.id, paciente.id, false);
  assert.equal(service.filaCobranca(clinica.id)[0]?.acao?.etapa.id, 'contato-humano');
});

test('indicadores e fluxo respondem pela carteira da clínica', () => {
  const { service, clinica, paciente } = ambiente();
  const base = { clinicaId: clinica.id, pacienteId: paciente.id, emitidoEm: '2026-01-02' };
  service.lancarTitulo({ ...base, descricao: 'a', valorOriginal: 100_000, vencimentoEm: '2026-09-15' });
  service.lancarTitulo({ ...base, descricao: 'b', valorOriginal: 100_000, vencimentoEm: '2026-07-01' });

  const kpi = service.indicadores(clinica.id);
  assert.equal(kpi.carteiraAtiva, 200_000);
  assert.equal(kpi.taxaInadimplencia, 0.5);

  const fluxo = service.fluxoDeCaixa(clinica.id);
  assert.equal(fluxo.referencia, HOJE);
  assert.ok(fluxo.totalProvavel < fluxo.totalPrevisto);
});

test('repasse fecha a competência pelo take rate da clínica', () => {
  const { service, clinica, paciente } = ambiente();
  const titulo = service.lancarTitulo({
    clinicaId: clinica.id,
    pacienteId: paciente.id,
    descricao: 'Consulta',
    valorOriginal: 100_000,
    vencimentoEm: '2026-09-01',
  });
  service.registrarPagamento({
    clinicaId: clinica.id,
    tituloId: titulo.id,
    valor: 100_000,
    pagoEm: '2026-08-20',
  });

  const repasse = service.repasse(clinica.id, '2026-08');
  assert.equal(repasse.recuperado, 100_000);
  assert.equal(repasse.taxaCapital, 15_000);
  assert.equal(repasse.repasseClinica, 85_000);
  assert.equal(repasse.pagamentos, 1);

  assert.equal(service.repasse(clinica.id, '2026-07').recuperado, 0);
});

test('operações em clínica inexistente falham como não encontrado', () => {
  const { service } = ambiente();
  assert.throws(() => service.listarTitulos('cli_zzz'), NotFoundError);
  assert.throws(() => service.indicadores('cli_zzz'), NotFoundError);
  assert.throws(() => service.repasse('cli_zzz'), NotFoundError);
});
