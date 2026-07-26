# Inventário do Ecossistema

```
owner: Rafael Adami
reviewer: —
status: draft
version: 0.1
classification: Public
source_of_truth: false
last_review: 2026-07-26
next_review: 2027-01-26
```

> Estado **verificado** dos cinco repositórios em 2026-07-26.
> Este documento descreve o que existe. Não descreve o que deveria existir, nem o que se pretende que exista.
> Método e limites em [`AUDIT-SCOPE.md`](AUDIT-SCOPE.md).

---

## 1. Visão consolidada

Todos os números abaixo vieram do clone local (`git rev-list`, `git ls-tree`, `gh`). São **E3** — histórico e estado do repositório. Nenhum deles é E1.

| Repositório | Visib. | Commits na `main` | Arquivos na `main` | Branches extras | Não mescladas | PRs abertos | Issues | Período de atividade |
|---|---|---|---|---|---|---|---|---|
| `vittaegroup` | pública | 1 | 1 | 1 | 0 | 0 | 0 | 2026-06-17 |
| `vittae-capital` | pública | 1 | 1 | 0 | 0 | 0 | 1 aberta | 2026-06-17 |
| `vittae-os` | privada | 23 | 170 | 11 | **10** | **9** | 0 | 2026-05-14 → 2026-07-14 |
| `vittae-dashboard` | privada | 31 | 77 | 0 | 0 | 0 | 0 | 2026-07-15 → 2026-07-19 |
| `hybrid-team-os` | privada | 5 | 14 | 0 | 0 | 0 | 0 | 2026-07-14 → 2026-07-15 |

**Leitura:** a massa real do ecossistema está concentrada em `vittae-os` e `vittae-dashboard`. Os dois repositórios públicos somam **dois commits e dois arquivos**.

---

## 2. `vittaegroup`

**Natureza verificada:** documental e estratégico. Sem código, sem schema, sem infraestrutura, sem automação.

**Conteúdo antes desta branch:** `README.md`, único arquivo, único commit (2026-06-17), autor `lionrafa-cell`.

O README declara (E5):

- VITTAEGROUP como marca-mãe e futura holding, com princípio "independência antes da integração";
- portfólio de quatro empresas: STUDIO VITTAE, VITTAE CAPITAL, VITTAE CARE, VITTAE CORE;
- roadmap em oito fases, de 2026 a 2033+.

**Divergência entre declaração e repositórios existentes:** o portfólio nomeia quatro empresas. Existe repositório para **uma** delas (`vittae-capital`). `STUDIO VITTAE`, `VITTAE CARE` e `VITTAE CORE` não possuem repositório na conta.

Isso é **ausência**, não conflito. Não autoriza concluir que as unidades não existem — apenas que não existem como repositório. Ver **Q-06** em [`GAPS-AND-OPEN-QUESTIONS.md`](GAPS-AND-OPEN-QUESTIONS.md).

**Branches:** além de `main`, existia no remoto a branch `docs/establish-vittae-ecosystem-governance` **antes** desta sessão, apontando para o mesmo commit da `main` — zero divergência, zero arquivos novos, nenhum PR associado. Ver achado **C-01** em [`EVIDENCE-MATRIX.md`](EVIDENCE-MATRIX.md).

---

## 3. `vittae-capital`

**Natureza verificada:** documental e operacional. Sem código.

**Conteúdo:** `README.md`, único arquivo, único commit (2026-06-17).

O README declara (E5): problema de inadimplência em clínicas, produto inicial VITTAE CAPITAL RECOVERY, quatro etapas operacionais (captação, diagnóstico, auditoria, proposta), stack pretendida (HubSpot ou Bitrix, WhatsApp Business, n8n, Looker Studio, Clicksign ou DocuSign), indicadores e metas de 90 dias e 12 meses.

**Nenhum item dessa stack foi verificado.** Não há código, configuração ou integração no repositório que comprove adoção de qualquer uma dessas ferramentas. O README descreve intenção, não estado.

**Issues:** uma issue aberta — "Estruturar marca e identidade visual". A descrição do repositório menciona "issues para metas de 90 dias" no plural; existe uma.

---

## 4. `vittae-os`

**Natureza verificada:** aplicação com maior massa de código do ecossistema, e sede dos documentos normativos vigentes.

### 4.1 — Código

- 170 arquivos versionados na `main`.
- Stack declarada em `AGENTS.md` (E4) e confirmada em `package.json` (E3): React 19, tRPC v11, Express, MySQL/TiDB, Drizzle ORM, Stripe v22.
- Autoria mista no histórico: `Manus` (bootstrap e checkpoints iniciais), `Claude`, `lionrafa-cell`.

**Schema** (`drizzle/schema.ts`, E3) — 15 tabelas:

`users`, `organizations`, `patients`, `cases`, `caseFiles`, `caseHistory`, `financialRecords`, `communications`, `notifications`, `stripeProducts`, `stripePrices`, `stripeCustomers`, `stripeSubscriptions`, `stripePayments`, `stripeInvoices`.

**Migrations** (`drizzle/meta/_journal.json`, E3): duas na `main` (`0000_mighty_hannibal_king`, `0001_harsh_surge`). Duas migrations adicionais (`0002`, `0003`) existem **apenas** em branch não mesclada.

### 4.2 — Verificação executável (E2)

| Verificação | Resultado |
|---|---|
| `tsc --noEmit` | **Passa** (código 0). Sem erro de tipo. |
| `vitest run` | **Falha** (código 1). 6 arquivos de teste, 55 testes: **44 passam, 11 falham**; 4 arquivos falham, 2 passam. |

As 11 falhas têm **três causas distintas**, e a distinção importa:

| Causa | Arquivos | Natureza |
|---|---|---|
| `Error: Database not available` | `stripe.test.ts` (10 testes) | Ambiental — exige `DATABASE_URL` |
| `Error: Neither apiKey nor config.authenticator provided` | `auth.logout.test.ts`, `search.test.ts` (falham na coleta) | Ambiental — exige credencial Stripe |
| `AssertionError: expected 'OVERDUE' to be 'PENDING'` | `financial.test.ts` (1 teste) | **Não ambiental** — defeito real no teste |

Detalhamento dos achados em `EVIDENCE-MATRIX.md` (**A-05**, **A-06**, **A-07**).

### 4.3 — Documentação normativa

Os documentos com força normativa do ecossistema vivem aqui:

| Documento | `status` declarado | Nível |
|---|---|---|
| `docs/Foundation/constitution.md` | `approved` | E4 |
| `docs/Foundation/hybrid-team-constitution.md` | `approved` | E4 |
| `docs/Foundation/glossary.md` | — | E4 |
| `docs/Foundation/adr/ADR-001-tech-stack.md` | — | E4 |
| `docs/Foundation/adr/ADR-002-case-status-flow.md` | — | E4 |
| `docs/Foundation/adr/ADR-003-rbac-model.md` | — | E4 |
| `docs/governance/knowledge-governance.md` | `approved` | E4 |
| `docs/governance/source-of-truth-matrix.md` | `approved` | E4 |

A **Constituição Operacional da Equipe Híbrida** declara explicitamente não pertencer ao Vittae e valer para qualquer unidade futura do grupo. Sua localização em `vittae-os` é reconhecida como provisória pelo `README.md` do `hybrid-team-os`.

`AGENTS.md` existe na raiz — **único dos cinco repositórios** onde existe.

### 4.4 — Branches não mescladas

Este é o achado de maior volume invisível à auditoria remota: **10 branches não mescladas**, 9 com PR aberto.

Divergência medida a partir do `merge-base` (diff de três pontos), não da ponta da `main`:

| Branch | PR | Estado | Conteúdo real da divergência |
|---|---|---|---|
| `claude/slack-session-ku2vkw` | #3 | aberto | 43 arquivos. Workflow de CI, migrations `0002`/`0003`, alteração de `drizzle/schema.ts`, ADR próprio, runbook próprio, 8 arquivos de teste novos, runtime de agentes |
| `claude/enterprise-agents-v1` | #4 | aberto | 13 documentos novos: camada `docs/Agents/` e `docs/Enterprise/` (organograma, departamentos, escalonamento, papéis) |
| `claude/ops-v1` | #5 | aberto | Runtime de agentes + agente de triagem |
| `claude/ops-v2` | #6 | aberto | Idem + ferramentas de banco para triagem |
| `claude/ops-v3` | #7 | aberto | Idem + agente Chief of Staff e atribuição automática |
| `claude/ops-v4` | #8 | aberto | Idem + notificação de parceiro |
| `claude/ops-v5` | #11 | aberto | Idem + ligação de dados reais a Dashboard, Relatórios e Kanban (13 arquivos) |
| `claude/project-state-audit-70wf2y` | #9 | aberto | Camada `context/` — serviço, CLI, schema de eventos, skills |
| `claude/hybrid-team-constitution-j8bcst` | #10 | **mesclado** | 2 arquivos ainda **fora** da `main` (ver 4.5) |
| `claude/claude-md-docs-1gree1` | #1 | **mesclado** | `CLAUDE.md` (posteriormente superado — ver 4.6) |

**Observação estrutural:** `ops-v1` a `ops-v5` são cinco branches que evoluem o mesmo trabalho (runtime de agentes) em incrementos. `slack-session-ku2vkw` implementa runtime de agentes **de forma independente**. `project-state-audit-70wf2y` implementa uma camada de context items **separada** do `hybrid-team-os`. Ver **Q-03**.

### 4.5 — Trabalho órfão em branch de PR já mesclado

`claude/hybrid-team-constitution-j8bcst`: o PR #10 foi mesclado no commit `4e38688`. **Depois** do merge, mais dois commits foram empurrados para a mesma branch, incluindo `191ff6f` — que cria `docs/Operational/runbooks/RB-001-configurar-stripe-sandbox.md`.

Esse runbook **não está na `main`**. A `main` tem apenas `docs/Operational/runbooks/README.md`, cuja seção "Runbooks disponíveis" diz literalmente que nenhum foi criado ainda.

O `state/snapshot.json` do `hybrid-team-os` referencia esse runbook como se ele existisse. Ver achado **A-04**.

### 4.6 — `CLAUDE.md` foi removido, não perdido

`CLAUDE.md` foi adicionado à `main` em `d935cd7` e **removido** em `d0a750c` ("Knowledge Architecture v1.0"), que introduziu `AGENTS.md` no lugar.

Isso é **supersessão deliberada**, não lacuna. Registrado como achado descartado **D-02**.

Porém: a governança vigente (`knowledge-governance.md`) determina "**Nunca deletar documentos** — apenas arquivar". O documento foi deletado, não movido para `docs/Archive/`. Ver **A-09**.

---

## 5. `vittae-dashboard`

**Natureza verificada:** aplicação Next.js, **observada em produção**.

### 5.1 — Código

- 77 arquivos, 31 commits, autor único `lionrafa-cell`, atividade concentrada em 5 dias (2026-07-15 a 2026-07-19).
- `package.json` (E3): Next 15, React 19, Supabase SSR, Tailwind, TypeScript. Scripts: `dev`, `build`, `start`, `lint`. **Não há script de teste.**
- Nenhum arquivo de teste no repositório.

### 5.2 — Verificação executável (E2)

| Verificação | Resultado |
|---|---|
| `tsc --noEmit` | **Passa** (código 0) |
| Suíte de testes | **Não existe** |
| `build` / `lint` | Não executados (fora do método desta auditoria) |

**Gateway de dados** (`src/services/api.ts`, lido e verificado — E2):

- caminhos fixos, sem proxy aberto de URL, SQL ou path arbitrário;
- sete endpoints de leitura apenas (`GET`);
- recusa deliberadamente origem sem HTTPS, e recusa URL com credencial embutida;
- `cache: "no-store"`, `redirect: "error"`, timeout de 10 s;
- sem qualquer caminho de fallback para mock ou dado ilustrativo — falha vira estado explícito de indisponibilidade.

**Autenticação** (`src/middleware.ts`, E2): Supabase SSR + allowlist de e-mails por variável de ambiente. Autenticar não basta: o e-mail precisa estar na allowlist. Caminhos públicos são uma lista fechada.

### 5.3 — Produção observada (E1)

Requisição HTTPS ao domínio canônico em 2026-07-26:

- a aplicação responde **HTTP 200**, servida pela Vercel;
- o endpoint público de status retorna `state: "connected"`, com carimbo de tempo do **mesmo dia** e identificação de origem operacional upstream.

Este é o **único E1 desta auditoria**. Ele comprova que a aplicação está no ar **e** que a integração de leitura com a API operacional está ativa — não apenas configurada.

Consequência: o próprio contrato do repositório (`docs/API-READ-CONTRACT.md`) descreve a ativação de produção como pendente. Produção contradiz o documento. Ver achado **A-03**.

### 5.4 — Documentação

Oito documentos em `docs/`: contrato de leitura da API, autenticação, contrato de segurança de comandos, contrato de comunicações, conectividade de produção, direção de design, identidade de e-mail, alinhamento de produto, handoff de continuidade.

O handoff (`CLAUDE-TAKEOVER.md`) contém uma seção de **fatos operacionais relatados e fora do escopo do repositório** — política de restart de containers, um shutdown administrativo de Postgres, ausência de sessão WhatsApp no Evolution. Nada disso foi verificável nesta auditoria. Permanece **E6**.

---

## 6. `hybrid-team-os`

**Natureza verificada:** implementação em estágio inicial do protocolo de context item.

### 6.1 — Código

- 14 arquivos, 5 commits, dois dias de atividade (2026-07-14 a 2026-07-15).
- `package.json` (E3): dependência única `better-sqlite3`. Scripts: `demo` e `item`. **Não há script de teste, build, lint ou typecheck.**
- Nenhum arquivo de teste no repositório.

**CLI** (`src/cli.ts`, lido — E2): implementa seis comandos reais sobre o ciclo de vida do context item — `create`, `get`, `list`, `transition`, `revert`, `invalidate` — com validação de flags obrigatórias e saída em JSON.

**Não executado.** A dependência nativa não foi compilada neste ambiente. O código foi lido, não rodado. Ver `AUDIT-SCOPE.md` §4.2.

### 6.2 — Estado persistido (E3)

`state/snapshot.json` contém:

- **1** context item, no estágio `entendimento`, status `ativo`, dono `rafael`;
- **2** eventos de histórico;
- última atualização em **2026-07-15**.

O item registra que o trabalho está bloqueado por dependência externa (reivindicar sandbox Stripe e configurar variáveis de ambiente), não por engenharia pendente.

**Leitura honesta:** o sistema foi exercitado uma vez, com um item real, e não voltou a ser usado desde então. Isso não significa abandono — significa que não há evidência de uso continuado.

### 6.3 — Decisão arquitetural ainda não tomada

`docs/adr/ADR-001-context-item-schema.md` está com `status: proposed`.

O código em `src/` **já implementa** o schema e a máquina de estados que esse ADR propõe. Implementação precede decisão formal. Ver achado **A-08**.

O ADR lista, em "Próximos passos", decidir a stack de persistência — decisão que, na prática, já foi tomada pelo código (`better-sqlite3` + snapshot em git).

---

## 7. Sinais transversais

### 7.1 — `AGENTS.md`

| Repositório | Possui `AGENTS.md` na `main` |
|---|---|
| `vittae-os` | **sim** |
| `vittaegroup` | não (esta branch propõe criar) |
| `vittae-capital` | não |
| `vittae-dashboard` | não |
| `hybrid-team-os` | não |

A Matriz de Fonte de Verdade define `AGENTS.md` por repositório como fonte oficial de contexto para agentes de IA. Quatro dos cinco não têm.

### 7.2 — Integração contínua

**Nenhum dos cinco repositórios possui workflow de CI na `main`.** Um workflow existe apenas em branch não mesclada do `vittae-os`.

Isso contradiz `knowledge-governance.md`, que lista a regra "`AGENTS.md` deve existir na raiz do repositório" marcada como **implementada** (`[x]`) em CI. Ver achado **A-02**.

### 7.3 — Cobertura de teste

| Repositório | Suíte | Situação |
|---|---|---|
| `vittae-os` | vitest, 6 arquivos | Executa; 11 de 55 testes falham |
| `vittae-dashboard` | — | Inexistente |
| `hybrid-team-os` | — | Inexistente |
| `vittaegroup` | — | Não aplicável |
| `vittae-capital` | — | Não aplicável |

### 7.4 — Licença

Nenhum dos cinco repositórios possui arquivo `LICENSE`. `vittae-os/package.json` declara `"license": "MIT"` sem arquivo correspondente. Dois repositórios são públicos.

### 7.5 — Concentração de autoria

Quatro dos cinco repositórios têm autoria única ou quase única. Não há revisor humano distinto em nenhum PR mesclado observado. A governança vigente exige aprovação de DRI + Rafael Adami para mudanças em Foundation — com um único humano ativo, DRI e aprovador são a mesma pessoa. Ver **Q-07**.
