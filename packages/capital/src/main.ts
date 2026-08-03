/**
 * Ponto de entrada do serviço.
 *
 * `PORT` define a porta (padrão 3000). `SEED=1` carrega uma clínica de exemplo
 * com carteira sintética para demonstração — nunca use em produção.
 */

import { CapitalService } from './app/service.ts';
import { InMemoryRepository } from './app/repository.ts';
import { criarServidor } from './http/server.ts';
import { semear } from './seed.ts';

const porta = Number(process.env['PORT'] ?? 3000);
if (!Number.isInteger(porta) || porta < 0 || porta > 65_535) {
  throw new Error(`PORT inválida: ${process.env['PORT']}`);
}

const repo = new InMemoryRepository();
const service = new CapitalService({ repo });

if (process.env['SEED'] === '1') {
  const { clinica, titulos } = semear(service);
  console.log(`[seed] clínica ${clinica.id} com ${titulos.length} títulos`);
}

criarServidor(service).listen(porta, () => {
  console.log(`vittae-capital ouvindo em http://localhost:${porta}`);
});
