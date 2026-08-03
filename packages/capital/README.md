# @vittae/capital

Núcleo da **Vittae Capital** — recuperação de crédito para clínicas.
Prioridade #1 do grupo (Fase 1 do [roadmap](../../docs/01-roadmap.md)).

## Rodar

```bash
npm run capital:dev            # API na porta 3000
SEED=1 npm run capital:dev     # com carteira de demonstração
npm test                       # suíte do monorepo
```

Node 22.18+. Zero dependências em runtime, sem etapa de build.

## O que já existe

| Módulo | O que resolve |
|---|---|
| `domain/money.ts` | Centavos inteiros, rateio sem perder centavo |
| `domain/dates.ts` | Datas de calendário sem fuso; meses com âncora no último dia |
| `domain/receivable.ts` | Ciclo de vida do título, aging, encargos dentro do CDC |
| `domain/installment.ts` | Parcelamento Tabela Price com política de desconto |
| `domain/collection.ts` | Régua de cobrança, consentimento, prioridade de fila |
| `domain/cashflow.ts` | Projeção por competência com curva de recuperação |
| `domain/kpi.ts` | Inadimplência, recuperação, aging, prazo médio, repasse |
| `app/` | Serviço multi-clínica e repositório trocável |
| `http/` | API REST sobre `node:http` |

## Uso como biblioteca

```ts
import { CapitalService, InMemoryRepository, fromBRL } from '@vittae/capital';

const service = new CapitalService({ repo: new InMemoryRepository() });

const clinica = service.cadastrarClinica({
  nome: 'Studio Vittae',
  documento: '00.000.000/0001-00',
  takeRate: 0.15,
});

const paciente = service.cadastrarPaciente({ clinicaId: clinica.id, nome: 'Ana Ribeiro' });

const titulo = service.lancarTitulo({
  clinicaId: clinica.id,
  pacienteId: paciente.id,
  descricao: 'Implante unitário',
  valorOriginal: fromBRL(3000),
  vencimentoEm: '2026-06-04',
});

service.filaCobranca(clinica.id);        // o que cobrar hoje, por prioridade
service.simularAcordo({ clinicaId: clinica.id, tituloId: titulo.id });
service.indicadores(clinica.id);         // inadimplência, aging, recuperação
service.fluxoDeCaixa(clinica.id);        // previsto x provável por competência
```

## Documentação

- [API HTTP](../../docs/05-api-capital.md)
- [Arquitetura](../../docs/03-arquitetura.md)
- [A empresa](../../docs/02-empresas/vittae-capital.md)
- [Glossário](../../docs/04-glossario.md)

## Pendências

`CAP-11` a `CAP-24` no [`BACKLOG.md`](../../BACKLOG.md). As bloqueantes para o
piloto: persistência real, autenticação, Pix e disparo real de mensagem.
