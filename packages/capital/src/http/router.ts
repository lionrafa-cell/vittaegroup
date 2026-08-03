/**
 * Roteador HTTP mínimo sobre `node:http`.
 *
 * Sem framework: a API da Capital tem uma dúzia de rotas e o custo de manter
 * este arquivo é menor que o de carregar uma árvore de dependências que precisa
 * ser auditada por lidar com dado financeiro e de saúde.
 */

import type { IncomingMessage, ServerResponse } from 'node:http';

export type Params = Record<string, string>;

export interface Requisicao {
  metodo: string;
  caminho: string;
  params: Params;
  query: URLSearchParams;
  body: unknown;
  headers: IncomingMessage['headers'];
}

export interface Resposta {
  status: number;
  body?: unknown;
}

export type Handler = (req: Requisicao) => Resposta | Promise<Resposta>;

interface Rota {
  metodo: string;
  segmentos: string[];
  handler: Handler;
}

const TAMANHO_MAXIMO_BODY = 1_000_000;

export class Router {
  readonly #rotas: Rota[] = [];

  add(metodo: string, padrao: string, handler: Handler): this {
    this.#rotas.push({
      metodo: metodo.toUpperCase(),
      segmentos: dividir(padrao),
      handler,
    });
    return this;
  }

  get(padrao: string, handler: Handler): this {
    return this.add('GET', padrao, handler);
  }

  post(padrao: string, handler: Handler): this {
    return this.add('POST', padrao, handler);
  }

  /** Casa método e caminho, extraindo os parâmetros `:nome`. */
  resolver(metodo: string, caminho: string): { handler: Handler; params: Params } | undefined {
    const alvo = dividir(caminho);
    for (const rota of this.#rotas) {
      if (rota.metodo !== metodo.toUpperCase()) continue;
      if (rota.segmentos.length !== alvo.length) continue;

      const params: Params = {};
      let casou = true;
      for (const [indice, segmento] of rota.segmentos.entries()) {
        const valor = alvo[indice] as string;
        if (segmento.startsWith(':')) {
          params[segmento.slice(1)] = decodeURIComponent(valor);
        } else if (segmento !== valor) {
          casou = false;
          break;
        }
      }
      if (casou) return { handler: rota.handler, params };
    }
    return undefined;
  }
}

function dividir(caminho: string): string[] {
  return caminho.split('/').filter((segmento) => segmento !== '');
}

export async function lerBody(req: IncomingMessage): Promise<unknown> {
  const partes: Buffer[] = [];
  let total = 0;
  for await (const parte of req) {
    const chunk = parte as Buffer;
    total += chunk.length;
    if (total > TAMANHO_MAXIMO_BODY) {
      throw new SyntaxError('corpo da requisição excede o limite de 1 MB');
    }
    partes.push(chunk);
  }
  if (partes.length === 0) return undefined;
  const texto = Buffer.concat(partes).toString('utf8').trim();
  if (texto === '') return undefined;
  return JSON.parse(texto);
}

export function responder(res: ServerResponse, resposta: Resposta): void {
  const corpo = resposta.body === undefined ? '' : JSON.stringify(resposta.body);
  res.writeHead(resposta.status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(corpo).toString(),
    'cache-control': 'no-store',
  });
  res.end(corpo);
}
