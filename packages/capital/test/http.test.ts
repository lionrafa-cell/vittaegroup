import test from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';

import { CapitalService } from '../src/app/service.ts';
import { InMemoryRepository } from '../src/app/repository.ts';
import { criarServidor } from '../src/http/server.ts';

const HOJE = '2026-08-03';

interface Resposta<T = any> {
  status: number;
  body: T;
}

/** Sobe o servidor em porta efêmera e devolve um cliente HTTP simples. */
type Chamar = (metodo: string, caminho: string, body?: unknown) => Promise<Resposta>;

async function comServidor<T>(
  executar: (chamar: Chamar, base: string) => Promise<T>,
): Promise<T> {
  const contadores = new Map<string, number>();
  const service = new CapitalService({
    repo: new InMemoryRepository(),
    clock: () => HOJE,
    ids: (prefixo) => {
      const proximo = (contadores.get(prefixo) ?? 0) + 1;
      contadores.set(prefixo, proximo);
      return `${prefixo}_${proximo}`;
    },
  });

  const servidor = criarServidor(service);
  await new Promise<void>((resolve) => servidor.listen(0, '127.0.0.1', resolve));
  const { port } = servidor.address() as AddressInfo;

  const base = `http://127.0.0.1:${port}`;

  const chamar: Chamar = async (metodo, caminho, body) => {
    const resposta = await fetch(`${base}${caminho}`, {
      method: metodo,
      ...(body === undefined
        ? {}
        : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
    });
    const texto = await resposta.text();
    return { status: resposta.status, body: texto === '' ? undefined : JSON.parse(texto) };
  };

  try {
    return await executar(chamar, base);
  } finally {
    await new Promise<void>((resolve, reject) =>
      servidor.close((erro) => (erro ? reject(erro) : resolve())),
    );
  }
}

test('GET /saude responde ok', async () => {
  await comServidor(async (chamar) => {
    const resposta = await chamar('GET', '/saude');
    assert.equal(resposta.status, 200);
    assert.deepEqual(resposta.body, { status: 'ok' });
  });
});

test('rota inexistente devolve 404 com corpo JSON', async () => {
  await comServidor(async (chamar) => {
    const resposta = await chamar('GET', '/nao-existe');
    assert.equal(resposta.status, 404);
    assert.equal(resposta.body.erro, 'rota_nao_encontrada');
  });
});

test('fluxo completo: clínica, paciente, título, cobrança, acordo e repasse', async () => {
  await comServidor(async (chamar) => {
    const clinica = await chamar('POST', '/clinicas', {
      nome: 'Studio Vittae',
      documento: '00.000.000/0001-00',
      takeRate: 0.15,
    });
    assert.equal(clinica.status, 201);
    const clinicaId = clinica.body.id;

    const paciente = await chamar('POST', `/clinicas/${clinicaId}/pacientes`, {
      nome: 'Ana Ribeiro',
      telefone: '+5511999999999',
    });
    assert.equal(paciente.status, 201);

    const titulo = await chamar('POST', `/clinicas/${clinicaId}/titulos`, {
      pacienteId: paciente.body.id,
      descricao: 'Implante unitário',
      valorOriginal: 300_000,
      emitidoEm: '2026-05-01',
      vencimentoEm: '2026-06-04',
    });
    assert.equal(titulo.status, 201);
    const tituloId = titulo.body.id;

    const consulta = await chamar('GET', `/clinicas/${clinicaId}/titulos/${tituloId}`);
    assert.equal(consulta.status, 200);
    assert.equal(consulta.body.encargos.diasAtraso, 60);
    assert.equal(consulta.body.encargos.total, 312_000);

    const fila = await chamar('GET', `/clinicas/${clinicaId}/fila`);
    assert.equal(fila.status, 200);
    assert.equal(fila.body.length, 1);
    assert.equal(fila.body[0].acao.etapa.id, 'lembrete-previo');

    const contato = await chamar('POST', `/clinicas/${clinicaId}/titulos/${tituloId}/contatos`, {
      etapaId: 'lembrete-previo',
      resultado: 'sem_resposta',
    });
    assert.equal(contato.status, 201);

    const historico = await chamar('GET', `/clinicas/${clinicaId}/titulos/${tituloId}/historico`);
    assert.equal(historico.body.length, 1);

    const simulacao = await chamar(
      'GET',
      `/clinicas/${clinicaId}/titulos/${tituloId}/simulacao?primeiroVencimento=2026-09-03`,
    );
    assert.equal(simulacao.status, 200);
    assert.equal(simulacao.body.valorDevido, 312_000);
    assert.ok(simulacao.body.opcoes.length > 0);

    const acordo = await chamar('POST', `/clinicas/${clinicaId}/titulos/${tituloId}/acordos`, {
      numeroParcelas: 6,
      primeiroVencimento: '2026-09-03',
      entrada: 50_000,
    });
    assert.equal(acordo.status, 201);
    assert.equal(acordo.body.parcelas.length, 6);

    const pagamento = await chamar(
      'POST',
      `/clinicas/${clinicaId}/titulos/${acordo.body.parcelas[0].id}/pagamentos`,
      { valor: acordo.body.parcelas[0].valorOriginal, pagoEm: '2026-08-25', meio: 'pix' },
    );
    assert.equal(pagamento.status, 201);
    assert.equal(pagamento.body.titulo.status, 'pago');

    const repasse = await chamar('GET', `/clinicas/${clinicaId}/repasse?competencia=2026-08`);
    assert.equal(repasse.status, 200);
    assert.equal(repasse.body.recuperado, 50_000 + acordo.body.parcelas[0].valorOriginal);
    assert.equal(repasse.body.taxaCapital + repasse.body.repasseClinica, repasse.body.recuperado);

    const indicadores = await chamar('GET', `/clinicas/${clinicaId}/indicadores`);
    assert.equal(indicadores.status, 200);
    assert.equal(indicadores.body.valorEmitido, 300_000, 'parcelas não inflam o emitido');

    const fluxo = await chamar('GET', `/clinicas/${clinicaId}/fluxo?meses=3`);
    assert.equal(fluxo.status, 200);
    assert.ok(fluxo.body.periodos.length <= 3);
  });
});

test('listagens de clínicas e de pacientes respondem', async () => {
  await comServidor(async (chamar) => {
    assert.deepEqual((await chamar('GET', '/clinicas')).body, []);

    const clinica = await chamar('POST', '/clinicas', {
      nome: 'Studio Vittae',
      documento: 'x',
      takeRate: 0.15,
    });
    await chamar('POST', `/clinicas/${clinica.body.id}/pacientes`, { nome: 'Ana Ribeiro' });

    const clinicas = await chamar('GET', '/clinicas');
    assert.equal(clinicas.body.length, 1);
    assert.equal(clinicas.body[0].nome, 'Studio Vittae');

    const pacientes = await chamar('GET', `/clinicas/${clinica.body.id}/pacientes`);
    assert.equal(pacientes.status, 200);
    assert.equal(pacientes.body[0].nome, 'Ana Ribeiro');

    const inexistente = await chamar('GET', '/clinicas/cli_zzz/pacientes');
    assert.equal(inexistente.status, 404);
  });
});

test('erro de validação vira 400 com código estável', async () => {
  await comServidor(async (chamar) => {
    const semNome = await chamar('POST', '/clinicas', { documento: 'x', takeRate: 0.1 });
    assert.equal(semNome.status, 400);
    assert.equal(semNome.body.erro, 'validacao');

    const clinica = await chamar('POST', '/clinicas', {
      nome: 'Studio Vittae',
      documento: 'x',
      takeRate: 0.15,
    });
    const paciente = await chamar('POST', `/clinicas/${clinica.body.id}/pacientes`, {
      nome: 'Ana',
    });
    const valorInvalido = await chamar('POST', `/clinicas/${clinica.body.id}/titulos`, {
      pacienteId: paciente.body.id,
      descricao: 'Consulta',
      valorOriginal: 100.5,
      vencimentoEm: '2026-09-01',
    });
    assert.equal(valorInvalido.status, 400);
  });
});

test('recurso de outra clínica responde 404, não 403', async () => {
  await comServidor(async (chamar) => {
    const a = await chamar('POST', '/clinicas', { nome: 'A', documento: 'a', takeRate: 0.1 });
    const b = await chamar('POST', '/clinicas', { nome: 'B', documento: 'b', takeRate: 0.1 });
    const paciente = await chamar('POST', `/clinicas/${a.body.id}/pacientes`, { nome: 'Ana' });
    const titulo = await chamar('POST', `/clinicas/${a.body.id}/titulos`, {
      pacienteId: paciente.body.id,
      descricao: 'Consulta',
      valorOriginal: 50_000,
      vencimentoEm: '2026-09-01',
    });

    const vazamento = await chamar('GET', `/clinicas/${b.body.id}/titulos/${titulo.body.id}`);
    assert.equal(vazamento.status, 404, 'não confirma sequer a existência do recurso alheio');

    const listagem = await chamar('GET', `/clinicas/${b.body.id}/titulos`);
    assert.deepEqual(listagem.body, []);
  });
});

test('corpo malformado responde 400 e o servidor segue de pé', async () => {
  await comServidor(async (chamar, base) => {
    const malformado = await fetch(`${base}/clinicas`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{ nome: ',
    });
    assert.equal(malformado.status, 400);
    const corpoErro = (await malformado.json()) as { erro: string };
    assert.equal(corpoErro.erro, 'json_invalido');

    const naoObjeto = await chamar('POST', '/clinicas', 'isto não é um objeto');
    assert.equal(naoObjeto.status, 400);
    assert.equal(naoObjeto.body.erro, 'validacao');

    const depois = await chamar('GET', '/saude');
    assert.equal(depois.status, 200, 'servidor continua respondendo');
  });
});
