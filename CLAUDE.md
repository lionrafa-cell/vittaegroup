# Contexto para agentes

## O que é este repositório

VITTAEGROUP: plataforma de construção de negócios com quatro empresas no
portfólio. Princípio: **independência antes da integração**.

Fase corrente: **Fase 1 (2026) — CAIXA**, focada na **Vittae Capital**, fintech de
recuperação de crédito para clínicas. É a única empresa com código em execução.

Leia nesta ordem: [`docs/00-visao-geral.md`](docs/00-visao-geral.md) →
[`BACKLOG.md`](BACKLOG.md) → [`docs/03-arquitetura.md`](docs/03-arquitetura.md).

## Comandos

```bash
npm test              # 93 testes, ~2s, sem banco e sem rede
npm run typecheck     # tsc --noEmit
npm run capital:dev   # API na porta 3000 (SEED=1 para dados de demonstração)
```

Node 22.18+. TypeScript roda nativamente — **não existe etapa de build**.

## Convenções que quebram código se ignoradas

- **Dinheiro em centavos inteiros.** Use `domain/money.ts`. Rateio com `allocate`.
- **Datas `YYYY-MM-DD` como string.** Use `domain/dates.ts`. `new Date()` em
  cálculo de domínio é bug de fuso esperando acontecer.
- **Imports com extensão `.ts`.** Exigência da execução nativa: `'./money.ts'`,
  não `'./money'`.
- **Sem `enum`, `namespace` ou parameter properties.** O type stripping do Node
  não transforma sintaxe — use `as const` + tipo derivado. O `tsconfig` já
  reforça isso com `erasableSyntaxOnly`.
- **Domínio puro.** Nada em `domain/` lê relógio, gera ID ou faz I/O. Data de
  referência é parâmetro.
- **`clinicaId` obrigatório em toda leitura.** Recurso alheio → 404, nunca 403.
- **Zero dependências em runtime.**

## Estrutura

```
docs/                     estratégia, roadmap, arquitetura, glossário, API
BACKLOG.md                todas as tarefas pendentes, com código e prioridade
packages/capital/
  src/domain/             regras puras (money, dates, receivable, installment,
                          collection, cashflow, kpi)
  src/app/                service, repository, errors
  src/http/               router, server
  test/                   suíte por módulo
```

Dependência aponta para dentro: `http` → `app` → `domain`.

## Ao concluir uma tarefa

Marque `[x]` com a data no `BACKLOG.md`, no mesmo commit da implementação.
Tarefa nova entra no backlog antes de virar código.

## O que não fazer

- Não adicionar dependência de runtime sem discutir.
- Não afrouxar os limites legais (multa 2%, juros 1% a.m., consentimento) — são
  validados em `validarPolitica` e nos testes por decisão, não por acidente.
- Não começar trabalho de Fase 4+ enquanto a Fase 1 não fechar seu critério de
  saída.
