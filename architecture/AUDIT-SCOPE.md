# Escopo da Auditoria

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

> Define exatamente o que foi auditado, por qual método, com qual profundidade, e — igualmente importante — **o que não foi auditado**.
> Sem este documento, os outros três não podem ser lidos corretamente: um achado só significa alguma coisa quando se sabe o que o produziu.

---

## 1. Objeto

Cinco repositórios da conta `lionrafa-cell`:

| Repositório | Visibilidade | Branch padrão |
|---|---|---|
| `vittaegroup` | público | `main` |
| `vittae-capital` | público | `main` |
| `vittae-os` | privado | `main` |
| `vittae-dashboard` | privado | `main` |
| `hybrid-team-os` | privado | `main` |

**Fora do escopo:** o repositório `Pessoal` (privado, sem branch padrão definida) não foi auditado e não aparece em nenhum achado.

---

## 2. Histórico: duas auditorias, não uma

Esta é a **segunda** passagem de auditoria. A distinção entre as duas é o que dá sentido à classificação de achados em confirmados, rebaixados, corrigidos e descartados.

### 2.1 — Primeira passagem (auditoria remota)

Executada por leitura remota de arquivos selecionados na interface do GitHub.

**Alcance:** READMEs, `AGENTS.md` do `vittae-os`, `package.json`, `drizzle/schema.ts`, arquivos selecionados de `server/_core/`, documentação Foundation e ADRs, `vittae-dashboard/src/services/api.ts`, `vittae-dashboard/src/middleware.ts`, contratos em `vittae-dashboard/docs/`, `hybrid-team-os/src/cli.ts`, `hybrid-team-os/state/snapshot.json`, ADR do schema de context items, READMEs de `vittae-capital` e `vittaegroup`.

**Limitações declaradas:** sem clone local, sem shell, sem execução de código, sem testes, sem build, sem lint, sem acesso a produção, sem validação de endpoints, sem inspeção integral do histórico Git, sem busca recursiva completa.

**Interrupção:** a primeira passagem atingiu o limite de uso antes da etapa Git. Nenhuma branch, commit ou PR foi produzido por ela.

**Consequência epistemológica:** os achados da primeira passagem são **hipóteses auditadas remotamente**, não verdade final. Eles entram nesta segunda passagem como afirmações a verificar, não como base a preservar.

### 2.2 — Segunda passagem (esta auditoria)

Executada em 2026-07-26 com clone local e shell.

---

## 3. Método aplicado nesta passagem

### 3.1 — O que foi efetivamente executado

| Ação | Alcance | Resultado registrado em |
|---|---|---|
| Clone completo dos 5 repositórios | histórico integral, todas as branches remotas | `INVENTORY.md` |
| Listagem integral de arquivos versionados | `git ls-files` em cada repositório | `INVENTORY.md` |
| Inspeção do histórico Git | contagem de commits, autoria, datas, branches | `INVENTORY.md` |
| Análise de divergência de branches | `merge-base` + diff de três pontos | `INVENTORY.md`, `EVIDENCE-MATRIX.md` |
| Busca de conteúdo em todas as revisões | `git grep` sobre `rev-list --all` | `EVIDENCE-MATRIX.md` |
| Instalação de dependências | `vittae-os` (pnpm), `vittae-dashboard` (npm) | — |
| Verificação de tipos | `tsc --noEmit` em `vittae-os` e `vittae-dashboard` | `EVIDENCE-MATRIX.md` |
| Execução da suíte de testes | `vitest run` em `vittae-os` | `EVIDENCE-MATRIX.md` |
| Observação de produção | requisição HTTPS ao domínio canônico e ao endpoint público de status | `EVIDENCE-MATRIX.md` |
| Consulta de issues e PRs | `gh` para os 5 repositórios | `INVENTORY.md` |

### 3.2 — Por que o diff de três pontos importa

Ao comparar branches, a comparação ingênua (`main..branch`) mistura duas coisas distintas: o que a branch **mudou** e o que a branch **ainda não recebeu** da `main`.

Isso produz falsos positivos graves. Nesta auditoria, a comparação ingênua sugeriu que sete branches haviam **removido** a Constituição Operacional da Equipe Híbrida. A comparação a partir do `merge-base` mostrou que nenhuma removeu nada: as branches simplesmente foram criadas antes de o documento existir na `main`.

Registrado como achado descartado **D-01** em `EVIDENCE-MATRIX.md`. É o exemplo canônico do erro que esta auditoria existe para evitar: **ausência tratada como conflito**.

---

## 4. O que NÃO foi auditado

Esta seção é normativa. Nenhum achado desta auditoria pode ser lido como cobrindo os itens abaixo.

### 4.1 — Não verificado por decisão de escopo

| Item | Motivo |
|---|---|
| Alteração em qualquer repositório que não seja `vittaegroup` | O escopo autorizado desta etapa é exclusivamente documental e restrito a este repositório |
| Código, schema, infraestrutura, autenticação, deploy, regras de negócio | Explicitamente fora de escopo |
| Movimentação de documentos normativos | Alteração de Nível 1; exige RFC próprio |
| Criação de ADR com status decidido | Nenhuma decisão formal foi apresentada a esta auditoria |
| Repositório `Pessoal` | Fora do objeto |

### 4.2 — Não verificado por ausência de acesso ou de meio

| Item | Situação |
|---|---|
| Banco de dados operacional (Postgres da VM) | Sem acesso. Nenhuma consulta executada. |
| Banco de dados do `vittae-os` (TiDB/MySQL) | Sem conexão estabelecida. |
| Workflows n8n | Sem acesso. |
| Infraestrutura (VM, Docker, Tailscale, Oracle) | Sem acesso. Nenhum estado de container observado. |
| Painel da Vercel, Supabase, Railway, Stripe, Twilio, Titan, GoDaddy | Sem acesso. Nenhuma variável de ambiente de produção observada. |
| Conteúdo autenticado do Dashboard em produção | Não acessado. Apenas superfície pública. |
| Endpoints operacionais `/v1/*` | Não chamados diretamente. |
| `vittae-os` em produção | **Não verificado.** Existe documentação de deploy para Railway, mas nenhuma URL foi observada. |
| Build de produção (`next build`, `vite build`) | Não executado. |
| Lint | Não executado em nenhum repositório. |
| Suíte de testes de `vittae-dashboard` e `hybrid-team-os` | **Não existe.** Nenhum dos dois declara script de teste. Ver `EVIDENCE-MATRIX.md`. |
| Execução do `hybrid-team-os` | Não executado (dependência nativa não compilada neste ambiente). Código lido, não rodado. |

### 4.3 — Regra de leitura

Para todo item da seção 4.2 vale a regra epistemológica: **não verificado ≠ inexistente, ausente, quebrado ou vazio.**

Um item não verificado gera uma **pergunta aberta** em `GAPS-AND-OPEN-QUESTIONS.md`, nunca uma conclusão em `EVIDENCE-MATRIX.md`.

---

## 5. Tratamento de informação sensível

Este repositório é **público**.

Foi identificado durante a auditoria pelo menos um achado de classificação **Restricted**, cujo detalhamento em repositório público aumentaria superfície de ataque sobre repositórios privados.

**Decisão aplicada:** registra-se a **existência** da lacuna e seu encaminhamento, sem caminho de arquivo, nome de credencial, host interno, identificador de ambiente ou qualquer dado acionável. O detalhamento foi entregue diretamente ao responsável, fora deste repositório.

Isso não é omissão de achado. É a aplicação da própria classificação prevista em `vittae-os/docs/governance/knowledge-governance.md`, que define `Restricted` como visível apenas a membros nomeados.

Ver **G-01** em `GAPS-AND-OPEN-QUESTIONS.md`.

---

## 6. Validade temporal

Toda observação desta auditoria tem data. Nenhuma é permanente.

- **Data da coleta:** 2026-07-26.
- **Observações de produção** refletem o instante da requisição e podem mudar a qualquer momento sem alteração de código.
- **Estado de branches e commits** reflete o remoto no momento do clone.
- **Resultados de teste** refletem o ambiente de execução desta auditoria — sem banco de dados e sem credenciais externas configuradas.

Uma releitura destes documentos após qualquer merge, deploy ou alteração de ambiente exige nova verificação. Um achado E1 de hoje é, amanhã, um relato E6 sobre ontem.

---

## 7. Autoridade deste documento

Nenhuma.

Este documento é `status: draft` e `source_of_truth: false`. Ele descreve um trabalho de verificação. Não decide, não aprova, não revoga e não confere autoridade a este repositório sobre nenhum outro.
