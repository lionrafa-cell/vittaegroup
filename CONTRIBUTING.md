# Como trabalhar neste repositório

## Antes de escrever código

1. A tarefa está no [`BACKLOG.md`](BACKLOG.md)? Se não, entra lá primeiro, com
   código e critério de pronto.
2. A tarefa pertence à fase corrente? Fase 1 é caixa. Trabalho de Fase 4 em
   agosto de 2026 é dívida, não progresso.

## Ambiente

Node 22.18 ou superior — o projeto usa execução nativa de TypeScript, sem build.

```bash
npm install
npm test              # suíte completa
npm run typecheck     # tsc --noEmit
npm run capital:dev   # sobe a API (SEED=1 carrega carteira de demonstração)
```

## Regras de código

**Dinheiro é inteiro em centavos.** Nunca `number` com decimal, nunca `float`.
Use `money.ts`. Divisão de valor usa `allocate`, que não perde nem cria centavo.

**Data de calendário é string `YYYY-MM-DD`.** Vencimento é fato de calendário, não
instante. Use `dates.ts`. `new Date()` dentro de cálculo de domínio é bug.

**Domínio é puro.** Nada em `domain/` lê relógio, gera ID, acessa rede ou banco.
Data de referência é sempre parâmetro. Se precisar de `Math.random` ou
`Date.now`, o lugar é `app/`, por injeção.

**Toda leitura é escopada por clínica.** `clinicaId` é parâmetro obrigatório.
Recurso de outra clínica responde 404, nunca 403 — 403 confirma que existe.

**Zero dependências em runtime.** O produto trata dado financeiro e de saúde;
cada dependência é superfície de auditoria. Dependência de desenvolvimento
(tipos, tsc) é aceitável. Runtime, não.

**Português no domínio.** Nomes de negócio em português (`titulo`, `encargos`,
`vencimentoEm`), termos técnicos universais em inglês (`Repository`, `Router`).
Elimina tradução mental entre a conversa com a clínica e o código.

## Testes

Toda regra de negócio precisa de teste. O nome do teste descreve a regra, não a
função: `'multa de 2% e juros de 1% a.m. pro rata die'`, não `'testa
calcularEncargos'`.

Priorize casos que documentam decisão: limite legal, arredondamento, isolamento
entre clínicas, opt-out, entrada malformada.

Testes rodam sem banco, sem rede externa e sem relógio real — injete `clock` e
`ids` no serviço.

## Limites legais que o código não pode ultrapassar

| Limite | Onde é validado |
|---|---|
| Multa de mora ≤ 2% | `validarPolitica` em `receivable.ts` |
| Juros de mora ≤ 1% a.m. | `validarPolitica` em `receivable.ts` |
| Contato eletivo exige consentimento | `acoesPendentes` e `registrarContato` |
| Desconto acima do teto exige aprovação | `montarPlano` em `installment.ts` |

Afrouxar qualquer um desses limites exige discussão explícita, não commit direto.

## Commits e branches

- Mensagem em português, no imperativo, explicando o *porquê* quando não for óbvio.
- Cite o código da tarefa quando houver: `CAP-11: substitui repositório em memória
  por PostgreSQL`.
- Ao concluir uma tarefa, marque `[x]` no `BACKLOG.md` no mesmo commit.
- CI roda typecheck e testes em todo push e PR. Verde antes de merge.
