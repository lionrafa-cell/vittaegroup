/**
 * API HTTP da Vittae Capital.
 *
 * Toda rota de dado é escopada por `/clinicas/:clinicaId/...`. A autenticação
 * ainda não existe (CAP-12): até lá, o serviço só deve rodar em rede interna.
 */

import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { AppError, ValidationError } from '../app/errors.ts';
import type { CapitalService } from '../app/service.ts';
import type { Cents } from '../domain/money.ts';
import type { IsoDate } from '../domain/dates.ts';
import { Router, type Requisicao, type Resposta, lerBody, responder } from './router.ts';

function corpo(req: Requisicao): Record<string, unknown> {
  if (req.body === undefined || req.body === null) return {};
  if (typeof req.body !== 'object' || Array.isArray(req.body)) {
    throw new ValidationError('corpo da requisição deve ser um objeto JSON');
  }
  return req.body as Record<string, unknown>;
}

function texto(fonte: Record<string, unknown>, campo: string): string {
  const valor = fonte[campo];
  if (typeof valor !== 'string' || valor.trim() === '') {
    throw new ValidationError(`campo "${campo}" é obrigatório e deve ser texto`);
  }
  return valor;
}

function textoOpcional(fonte: Record<string, unknown>, campo: string): string | undefined {
  const valor = fonte[campo];
  if (valor === undefined || valor === null) return undefined;
  if (typeof valor !== 'string') {
    throw new ValidationError(`campo "${campo}" deve ser texto`);
  }
  return valor;
}

function inteiro(fonte: Record<string, unknown>, campo: string): number {
  const valor = fonte[campo];
  if (typeof valor !== 'number' || !Number.isInteger(valor)) {
    throw new ValidationError(`campo "${campo}" é obrigatório e deve ser inteiro`);
  }
  return valor;
}

function inteiroOpcional(fonte: Record<string, unknown>, campo: string): number | undefined {
  const valor = fonte[campo];
  if (valor === undefined || valor === null) return undefined;
  if (typeof valor !== 'number' || !Number.isInteger(valor)) {
    throw new ValidationError(`campo "${campo}" deve ser inteiro`);
  }
  return valor;
}

function numero(fonte: Record<string, unknown>, campo: string): number {
  const valor = fonte[campo];
  if (typeof valor !== 'number' || !Number.isFinite(valor)) {
    throw new ValidationError(`campo "${campo}" é obrigatório e deve ser numérico`);
  }
  return valor;
}

function opcional<T>(chave: string, valor: T | undefined): Record<string, T> {
  return valor === undefined ? {} : ({ [chave]: valor } as Record<string, T>);
}

export function criarRotas(service: CapitalService): Router {
  const router = new Router();

  router.get('/saude', () => ({ status: 200, body: { status: 'ok' } }));

  router.post('/clinicas', (req) => {
    const dados = corpo(req);
    return {
      status: 201,
      body: service.cadastrarClinica({
        nome: texto(dados, 'nome'),
        documento: texto(dados, 'documento'),
        takeRate: numero(dados, 'takeRate'),
      }),
    };
  });

  router.get('/clinicas', () => ({ status: 200, body: service.listarClinicas() }));

  router.get('/clinicas/:clinicaId/pacientes', (req) => ({
    status: 200,
    body: service.listarPacientes(req.params['clinicaId'] as string),
  }));

  router.post('/clinicas/:clinicaId/pacientes', (req) => {
    const dados = corpo(req);
    const consentimento = dados['consentimentoContato'];
    if (consentimento !== undefined && typeof consentimento !== 'boolean') {
      throw new ValidationError('campo "consentimentoContato" deve ser booleano');
    }
    return {
      status: 201,
      body: service.cadastrarPaciente({
        clinicaId: req.params['clinicaId'] as string,
        nome: texto(dados, 'nome'),
        ...opcional('telefone', textoOpcional(dados, 'telefone')),
        ...opcional('email', textoOpcional(dados, 'email')),
        ...opcional('consentimentoContato', consentimento),
      }),
    };
  });

  router.post('/clinicas/:clinicaId/pacientes/:pacienteId/consentimento', (req) => {
    const dados = corpo(req);
    const valor = dados['consentimentoContato'];
    if (typeof valor !== 'boolean') {
      throw new ValidationError('campo "consentimentoContato" é obrigatório e deve ser booleano');
    }
    return {
      status: 200,
      body: service.definirConsentimento(
        req.params['clinicaId'] as string,
        req.params['pacienteId'] as string,
        valor,
      ),
    };
  });

  router.post('/clinicas/:clinicaId/titulos', (req) => {
    const dados = corpo(req);
    return {
      status: 201,
      body: service.lancarTitulo({
        clinicaId: req.params['clinicaId'] as string,
        pacienteId: texto(dados, 'pacienteId'),
        descricao: texto(dados, 'descricao'),
        valorOriginal: inteiro(dados, 'valorOriginal') as Cents,
        vencimentoEm: texto(dados, 'vencimentoEm') as IsoDate,
        ...opcional('emitidoEm', textoOpcional(dados, 'emitidoEm') as IsoDate | undefined),
      }),
    };
  });

  router.get('/clinicas/:clinicaId/titulos', (req) => ({
    status: 200,
    body: service.listarTitulos(req.params['clinicaId'] as string),
  }));

  router.get('/clinicas/:clinicaId/titulos/:tituloId', (req) => ({
    status: 200,
    body: service.consultarTitulo(
      req.params['clinicaId'] as string,
      req.params['tituloId'] as string,
      (req.query.get('referencia') ?? undefined) as IsoDate | undefined,
    ),
  }));

  router.post('/clinicas/:clinicaId/titulos/:tituloId/pagamentos', (req) => {
    const dados = corpo(req);
    const meio = textoOpcional(dados, 'meio');
    return {
      status: 201,
      body: service.registrarPagamento({
        clinicaId: req.params['clinicaId'] as string,
        tituloId: req.params['tituloId'] as string,
        valor: inteiro(dados, 'valor') as Cents,
        ...opcional('pagoEm', textoOpcional(dados, 'pagoEm') as IsoDate | undefined),
        ...opcional('meio', meio as 'pix' | undefined),
      }),
    };
  });

  router.post('/clinicas/:clinicaId/titulos/:tituloId/perda', (req) => ({
    status: 200,
    body: service.baixarComoPerda(
      req.params['clinicaId'] as string,
      req.params['tituloId'] as string,
    ),
  }));

  router.post('/clinicas/:clinicaId/titulos/:tituloId/cancelamento', (req) => ({
    status: 200,
    body: service.cancelarTitulo(
      req.params['clinicaId'] as string,
      req.params['tituloId'] as string,
    ),
  }));

  router.get('/clinicas/:clinicaId/titulos/:tituloId/simulacao', (req) => ({
    status: 200,
    body: service.simularAcordo({
      clinicaId: req.params['clinicaId'] as string,
      tituloId: req.params['tituloId'] as string,
      ...opcional('referencia', (req.query.get('referencia') ?? undefined) as IsoDate | undefined),
      ...opcional(
        'primeiroVencimento',
        (req.query.get('primeiroVencimento') ?? undefined) as IsoDate | undefined,
      ),
      ...opcional('desconto', numeroDaQuery(req, 'desconto')),
      ...opcional('entrada', numeroDaQuery(req, 'entrada')),
    }),
  }));

  router.post('/clinicas/:clinicaId/titulos/:tituloId/acordos', (req) => {
    const dados = corpo(req);
    return {
      status: 201,
      body: service.fecharAcordo({
        clinicaId: req.params['clinicaId'] as string,
        tituloId: req.params['tituloId'] as string,
        numeroParcelas: inteiro(dados, 'numeroParcelas'),
        primeiroVencimento: texto(dados, 'primeiroVencimento') as IsoDate,
        ...opcional('entrada', inteiroOpcional(dados, 'entrada') as Cents | undefined),
        ...opcional('desconto', inteiroOpcional(dados, 'desconto') as Cents | undefined),
        ...opcional('referencia', textoOpcional(dados, 'referencia') as IsoDate | undefined),
      }),
    };
  });

  router.post('/clinicas/:clinicaId/titulos/:tituloId/contatos', (req) => {
    const dados = corpo(req);
    const resultado = texto(dados, 'resultado');
    const permitidos = ['enviado', 'falhou', 'respondeu', 'sem_resposta', 'acordo'];
    if (!permitidos.includes(resultado)) {
      throw new ValidationError(`resultado deve ser um de: ${permitidos.join(', ')}`);
    }
    return {
      status: 201,
      body: service.registrarContato({
        clinicaId: req.params['clinicaId'] as string,
        tituloId: req.params['tituloId'] as string,
        etapaId: texto(dados, 'etapaId'),
        resultado: resultado as 'enviado',
        ...opcional('ocorridoEm', textoOpcional(dados, 'ocorridoEm') as IsoDate | undefined),
        ...opcional('observacao', textoOpcional(dados, 'observacao')),
      }),
    };
  });

  router.get('/clinicas/:clinicaId/titulos/:tituloId/historico', (req) => ({
    status: 200,
    body: service.historicoCobranca(
      req.params['clinicaId'] as string,
      req.params['tituloId'] as string,
    ),
  }));

  router.get('/clinicas/:clinicaId/fila', (req) => ({
    status: 200,
    body: service.filaCobranca(
      req.params['clinicaId'] as string,
      (req.query.get('referencia') ?? undefined) as IsoDate | undefined,
    ),
  }));

  router.get('/clinicas/:clinicaId/indicadores', (req) => ({
    status: 200,
    body: service.indicadores(
      req.params['clinicaId'] as string,
      (req.query.get('referencia') ?? undefined) as IsoDate | undefined,
    ),
  }));

  router.get('/clinicas/:clinicaId/fluxo', (req) => ({
    status: 200,
    body: service.fluxoDeCaixa(req.params['clinicaId'] as string, {
      ...opcional('referencia', (req.query.get('referencia') ?? undefined) as IsoDate | undefined),
      ...opcional('meses', numeroDaQuery(req, 'meses')),
    }),
  }));

  router.get('/clinicas/:clinicaId/repasse', (req) => ({
    status: 200,
    body: service.repasse(
      req.params['clinicaId'] as string,
      req.query.get('competencia') ?? undefined,
    ),
  }));

  return router;
}

function numeroDaQuery(req: Requisicao, campo: string): number | undefined {
  const bruto = req.query.get(campo);
  if (bruto === null) return undefined;
  const valor = Number(bruto);
  if (!Number.isInteger(valor)) {
    throw new ValidationError(`parâmetro "${campo}" deve ser inteiro`);
  }
  return valor;
}

/** Converte exceções em respostas JSON estáveis. */
export function tratarErro(erro: unknown): Resposta {
  if (erro instanceof AppError) {
    return { status: erro.status, body: { erro: erro.codigo, mensagem: erro.message } };
  }
  if (erro instanceof SyntaxError) {
    return { status: 400, body: { erro: 'json_invalido', mensagem: erro.message } };
  }
  const mensagem = erro instanceof Error ? erro.message : 'erro inesperado';
  return { status: 500, body: { erro: 'interno', mensagem } };
}

export function criarServidor(service: CapitalService): Server {
  const router = criarRotas(service);

  return createServer((req: IncomingMessage, res: ServerResponse) => {
    void (async () => {
      try {
        const url = new URL(req.url ?? '/', 'http://localhost');
        const rota = router.resolver(req.method ?? 'GET', url.pathname);
        if (rota === undefined) {
          responder(res, {
            status: 404,
            body: { erro: 'rota_nao_encontrada', mensagem: `${req.method} ${url.pathname}` },
          });
          return;
        }
        const resposta = await rota.handler({
          metodo: req.method ?? 'GET',
          caminho: url.pathname,
          params: rota.params,
          query: url.searchParams,
          body: await lerBody(req),
          headers: req.headers,
        });
        responder(res, resposta);
      } catch (erro) {
        responder(res, tratarErro(erro));
      }
    })();
  });
}
