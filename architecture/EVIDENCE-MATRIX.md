# Matriz de Evidências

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

> Cada achado desta auditoria, com seu nível de evidência, o método que o produziu e sua situação após verificação direta.
> Achados da auditoria remota anterior **não foram preservados por antiguidade**. Cada um foi reverificado e classificado como confirmado, rebaixado, corrigido ou descartado.

---

## Como ler esta matriz

**Níveis de evidência** (definidos em [`../AGENTS.md`](../AGENTS.md)):

E1 produção observada · E2 código executável inspecionado ou executado · E3 configuração, schema, contrato, estado ou histórico Git · E4 documento normativo · E5 README ou doc descritiva · E6 relato não validado · E7 inferência

**Regra aplicada sem exceção:** código executado é E2. Histórico Git é E3. **Nada disso foi promovido a E1.** Apenas observação direta do sistema em execução em produção recebeu E1 — e apenas um achado se qualificou.

**Situações:**

| Situação | Significado |
|---|---|
| **CONFIRMADO** | Verificado diretamente; a afirmação se sustenta |
| **REBAIXADO** | Sustenta-se parcialmente, ou em nível de evidência menor do que se supunha |
| **CORRIGIDO** | A afirmação anterior estava errada; a versão correta está registrada |
| **DESCARTADO** | Não se sustenta; era falso positivo, erro de método ou não-problema |

---

## 1. Achados confirmados

### A-01 — Existe volume substancial de trabalho não integrado em `vittae-os`

**Nível: E3** · *Método: `git merge-base` + diff de três pontos sobre todas as branches remotas*

Dez branches não mescladas, nove com PR aberto. A divergência inclui migrations de banco (`0002`, `0003`), alteração de `drizzle/schema.ts`, workflow de CI, oito arquivos de teste novos, uma camada organizacional inteira em documentação e três implementações independentes de runtime de agentes.

Isto **não** é um achado sobre qualidade do trabalho. É um achado sobre **estado de integração**: a `main` não representa o que foi construído.

Invisível à auditoria remota, que inspecionou apenas a `main`.

---

### A-02 — Regra de CI declarada como implementada não existe em nenhum repositório

**Nível: E3 contra E4** · *Método: `git ls-tree` por `.github/workflows/` nos cinco repositórios*

`vittae-os/docs/governance/knowledge-governance.md` (E4, `status: approved`) lista automações de CI e marca **`[x] AGENTS.md deve existir na raiz do repositório`** como implementada, distinguindo-a explicitamente das demais marcadas `[ ]`.

**Nenhum dos cinco repositórios possui workflow de CI na `main`.** Um único workflow existe, em branch não mesclada do `vittae-os`.

Este é um **conflito** no sentido estrito: duas fontes incompatíveis sobre o mesmo escopo. Um documento normativo aprovado afirma um estado que a configuração contradiz.

Consequência prática: a regra que garantiria `AGENTS.md` em todo repositório não está em vigor — o que é coerente com A-10.

---

### A-03 — Documento de contrato está obsoleto em relação à produção observada

**Nível: E1 contra E5** · *Método: requisição HTTPS ao endpoint público de status em 2026-07-26*

`vittae-dashboard/docs/API-READ-CONTRACT.md` declara: *"adaptador implementado no Dashboard; ativação de produção depende de TLS e da configuração privada do token."*

A observação de produção mostra a integração **ativa e conectada**, com carimbo de tempo do mesmo dia.

O documento não está errado sobre o passado — está **obsoleto**. Perdeu vigência por mudança de estado do mundo, não por defeito de redação. É exatamente o caso previsto pela regra de "obsoleto: perda de vigência comprovada".

---

### A-04 — Referência entre repositórios aponta para arquivo ausente na `main`

**Nível: E3** · *Método: `git grep` sobre `rev-list --all` + `git ls-tree` da `main`*

`hybrid-team-os/state/snapshot.json` (E3) registra, como evidência de um context item real, que o runbook `RB-001-configurar-stripe-sandbox.md` foi *"escrito em vittae-os documentando os passos exatos"*.

Esse arquivo **não está na `main` do `vittae-os`**. Ele existe apenas em `claude/hybrid-team-constitution-j8bcst`, em commit posterior ao merge do PR #10.

A `main` contém `docs/Operational/runbooks/README.md`, cuja seção "Runbooks disponíveis" afirma literalmente: *"Nenhum criado ainda"*.

**Duas fontes incompatíveis sobre o mesmo escopo.** O estado operacional de um repositório referencia um artefato que o repositório de destino declara inexistente.

**Causa mecânica identificada:** o PR #10 foi mesclado no commit `4e38688`; o commit que cria o runbook (`191ff6f`) foi empurrado para a mesma branch **depois** do merge. Uma branch cujo PR já foi mesclado deixa de ser observada, e o trabalho posterior fica órfão.

---

### A-05 — A suíte de testes de `vittae-os` não roda em checkout limpo

**Nível: E2** · *Método: `pnpm exec vitest run` após instalação de dependências*

Resultado: 6 arquivos, 55 testes — **44 passam, 11 falham**, 4 arquivos falham.

Dez falhas em `stripe.test.ts` por `Error: Database not available`. Dois arquivos (`auth.logout.test.ts`, `search.test.ts`) falham já na coleta por `Error: Neither apiKey nor config.authenticator provided`.

Ou seja: a suíte exige `DATABASE_URL` e credenciais Stripe para rodar. **Não existe linha de base verde obtenível sem dependências externas.**

Isto é um achado sobre **hermeticidade da suíte**, não sobre corretude do produto.

---

### A-06 — Existe um teste que expirou pela passagem do tempo

**Nível: E2** · *Método: leitura de `server/financial.test.ts` após falha de asserção*

O teste `should mark as PENDING when not due yet` compara uma data fixa (`2026-06-01`) contra `new Date()` — o relógio real. Essa data já passou. O teste hoje falha com `expected 'OVERDUE' to be 'PENDING'`.

Esta falha **não é ambiental**. Ela existiria em qualquer ambiente, com ou sem banco. É um defeito real, e o único da suíte que não se explica por falta de credencial.

Sem CI (A-02), uma falha assim não é detectada quando surge.

---

### A-07 — Dois arquivos de teste não exercitam código de produção

**Nível: E2** · *Método: inspeção dos `import` de cada arquivo `.test.ts`*

`financial.test.ts` e `files.test.ts` importam **apenas** `vitest`. Nenhum símbolo do produto.

`financial.test.ts` declara sua própria função `getPaymentStatus` **dentro do arquivo de teste** e a testa. Essa função não existe em nenhum outro lugar do repositório — verificado por busca em todo o código.

Consequência: 29 dos 55 testes (os dois arquivos somados) validam lógica reimplementada localmente, não o produto. Eles passam independentemente do que o produto faça.

Isto **rebaixa o significado** de qualquer contagem de "testes passando" — inclusive a de R-01.

---

### A-08 — Implementação precede decisão formal em `hybrid-team-os`

**Nível: E4 contra E2** · *Método: leitura do ADR e do código-fonte*

`docs/adr/ADR-001-context-item-schema.md` está com `status: proposed`. Seus "Próximos passos" incluem *"decidir stack de persistência e linguagem deste repositório (ainda em aberto — não assumido neste ADR)"*.

O código em `src/` já implementa o schema, a máquina de estados e a stack (`better-sqlite3` + snapshot versionado em git). A decisão foi tomada de fato, não de direito.

Isto contraria diretamente a Constituição do `vittae-os`: *"Decisões arquiteturais [...] exigem um ADR [...]. Nunca implementar sem o ADR correspondente."*

**Ressalva importante:** o ADR **existe** e é anterior à implementação. A lacuna é de **aprovação**, não de registro. É um achado de processo, não de descuido.

---

### A-09 — Documento removido em vez de arquivado

**Nível: E3 contra E4** · *Método: `git log --name-status` sobre o caminho*

`knowledge-governance.md` (E4, `approved`) determina: *"**Nunca deletar documentos** — apenas arquivar"*, com procedimento explícito de mover para `docs/Archive/` com nota de contexto.

`CLAUDE.md` foi adicionado à `main` (`d935cd7`) e removido (`d0a750c`). Não foi movido para `docs/Archive/`. O diretório `docs/Archive/` existe e contém apenas um `README.md`.

Achado de **conformidade de processo**. O conteúdo não se perdeu — está no histórico Git —, mas a regra escrita não foi seguida.

---

### A-10 — `AGENTS.md` ausente em quatro dos cinco repositórios

**Nível: E3** · *Método: `git ls-tree HEAD AGENTS.md` nos cinco repositórios*

Presente apenas em `vittae-os`. Ausente em `vittaegroup` (até esta branch), `vittae-capital`, `vittae-dashboard` e `hybrid-team-os`.

A Matriz de Fonte de Verdade (E4) define "Contexto para agentes de IA" como tendo fonte oficial em `AGENTS.md` **por repositório**, sem espelho permitido.

**Classificação correta: ausência, não conflito.** Nenhuma fonte afirma que esses arquivos existem. Ver D-03.

---

### A-11 — Repositórios públicos sem licença

**Nível: E3** · *Método: `git ls-tree HEAD LICENSE`*

Nenhum dos cinco repositórios possui arquivo `LICENSE`. Dois são públicos (`vittaegroup`, `vittae-capital`). `vittae-os/package.json` declara `"license": "MIT"` sem arquivo correspondente — uma declaração sem lastro.

---

### A-12 — Natureza declarada dos repositórios se confirma

**Nível: E2/E3/E5** · *Método: contagem de arquivos, commits e leitura de conteúdo*

Confirmam-se, com números, as caracterizações da auditoria remota:

| Afirmação anterior | Verificação |
|---|---|
| `vittae-os` concentra código e documentação | 170 arquivos, 23 commits, sede dos 8 documentos normativos — **confirmado** |
| `vittae-dashboard` tem gateway e autenticação | `src/services/api.ts` e `src/middleware.ts` lidos e verificados (E2) — **confirmado** |
| `hybrid-team-os` tem CLI e snapshot | CLI com 6 comandos reais; snapshot com 1 item e 2 eventos — **confirmado** |
| `vittae-capital` é documental e operacional | 1 arquivo, 1 commit, sem código — **confirmado** |
| `vittaegroup` é estratégico e mínimo | 1 arquivo, 1 commit, sem código — **confirmado** |

---

## 2. Achados rebaixados

### R-01 — "42 testes passando com 100% de sucesso"

**Antes:** afirmação em `vittae-os/todo.md`, lida como estado do projeto.
**Agora: E6 — relato não validado.** Contradito por execução direta (A-05): 11 de 55 testes falham. E, mesmo entre os que passam, 29 não exercitam código de produção (A-07).

`todo.md` é um artefato de progresso de sessão, não um documento normativo nem um relatório de CI. Marcar `[x]` em uma lista não é evidência de execução. **Rebaixado de estado verificado para relato.**

---

### R-02 — "Integrações não confirmadas"

**Antes:** afirmação genérica de que as integrações do ecossistema não estavam confirmadas.
**Agora: parcialmente rebaixado — a afirmação era ampla demais.**

| Integração | Situação após verificação |
|---|---|
| Dashboard → API operacional de leitura | **CONFIRMADA em produção (E1)** — deixa de ser não confirmada |
| Dashboard → Supabase Auth | Código verificado (E2); funcionamento em produção **não** observado |
| `vittae-os` → Stripe | **Não configurada.** Credenciais ausentes; suíte falha por isso (E2). O próprio `todo.md` e o snapshot do `hybrid-team-os` registram o bloqueio |
| `vittae-os` → TiDB/MySQL | Schema e migrations existem (E3); conexão **não** estabelecida nesta auditoria |
| Twilio, Evolution, WhatsApp | Permanecem **E6** — relatados em `CLAUDE-TAKEOVER.md`, não verificáveis daqui |
| n8n, Tailscale, Postgres da VM | Não verificados diretamente. A resposta do endpoint de status é evidência **indireta** de que a cadeia a montante respondeu |

**Lição de método:** "integrações não confirmadas" tratava seis coisas distintas como uma. Uma delas era verificável e estava ativa.

---

### R-03 — `vittaegroup` como autoridade transversal

**Antes:** apresentado como candidato natural a autoridade do ecossistema.
**Agora: E7 — inferência. Permanece PROPOSTA.**

Não existe decisão formal registrada, em nenhum dos cinco repositórios, que confira essa função ao `vittaegroup`. O `README.md` do repositório (E5) descreve VITTAEGROUP como marca-mãe e futura holding **societária** — o que não é a mesma coisa que autoridade **técnica e documental** sobre repositórios.

Nada nesta branch cria essa autoridade. Ver **Q-01**.

---

### R-04 — Polirepo federado como arquitetura recomendada

**Antes:** recomendação de manter repositórios separados em modelo polirepo federado.
**Agora: E7 — inferência. Permanece PROPOSTA.**

A separação atual é **fato** (E3): cinco repositórios independentes, sem submódulos, sem workspace compartilhado, sem dependência declarada entre si.

Que essa separação seja a arquitetura **correta** é juízo, não observação. Nenhum ADR aprovado registra essa decisão.

**Observação relevante para quem for decidir:** A-04 mostra um custo concreto do modelo atual — uma referência entre repositórios apontou para arquivo inexistente sem que nada detectasse. Isso é dado de entrada para a decisão, não a decisão.

---

### R-05 — "Gaps de governança"

**Antes:** afirmação genérica.
**Agora: rebaixado de diagnóstico para categoria.** "Gap de governança" não é um achado — é um rótulo. Os gaps concretos e verificáveis estão em A-02, A-08, A-09, A-10, A-11 e em [`GAPS-AND-OPEN-QUESTIONS.md`](GAPS-AND-OPEN-QUESTIONS.md). A afirmação genérica não acrescenta nada a eles e não é acionável.

---

## 3. Achados corrigidos

### C-01 — "Nenhuma branch foi criada"

**Afirmação anterior:** a etapa Git não foi executada; nenhuma branch, commit ou PR existia.

**Correção (E3):** a branch `docs/establish-vittae-ecosystem-governance` **já existia no remoto do `vittaegroup`** antes desta sessão.

Estado exato ao ser encontrada: apontava para o mesmo commit da `main` (`0206041`), **zero commits de divergência, zero arquivos novos, nenhum PR associado**.

**Correção precisa:** a branch foi criada; nenhum conteúdo foi produzido nela. A afirmação "nenhuma branch foi criada" era falsa; a afirmação "nenhum trabalho foi produzido" era verdadeira.

A distinção importa: reexecutar cegamente teria produzido erro de branch já existente, ou — pior — sobrescrita silenciosa.

---

### C-02 — Escala real de `vittae-os`

**Afirmação anterior:** caracterização qualitativa a partir de arquivos selecionados na `main`.

**Correção (E3):** 170 arquivos versionados, 23 commits, três autores distintos, **11 branches remotas além da `main`**, **10 não mescladas**, **9 PRs abertos**, duas migrations adicionais fora da `main`.

A auditoria remota inspecionou a `main` e concluiu sobre o repositório. São coisas diferentes. **A `main` de `vittae-os` não representa o estado do trabalho no repositório.**

---

### C-03 — "PR mesclado" não significa "conteúdo na `main`"

**Inferência anterior implícita:** um PR com estado `MERGED` implica que a branch está integrada.

**Correção (E3):** dos dois PRs mesclados em `vittae-os`, **ambos** têm ressalva:

- PR #10 (`hybrid-team-constitution-j8bcst`): mesclado em `4e38688`; dois commits posteriores na mesma branch **nunca** foram integrados, incluindo o que cria o `RB-001` (A-04).
- PR #1 (`claude-md-docs-1gree1`): mesclado; o arquivo que ele trouxe foi **posteriormente removido** da `main` por outro commit (D-02).

Em nenhum dos dois casos o estado do PR descreve corretamente o estado da `main`. **O estado de um PR é E3 sobre o PR, nunca sobre o conteúdo do repositório.**

---

### C-04 — Precisão sobre `AGENTS.md`

**Afirmação anterior:** "ausência de alguns `AGENTS.md`".

**Correção (E3):** ausente em **quatro dos cinco** repositórios — não "alguns". E, criticamente, a regra de CI que garantiria sua existência **não está em vigor em nenhum repositório** (A-02), embora um documento aprovado a declare implementada.

O gap não é "faltam arquivos". É "falta o mecanismo, e um documento normativo afirma que o mecanismo existe".

---

## 4. Achados descartados

### D-01 — "Sete branches removeram a Constituição Operacional"

**Como surgiu:** a comparação `git diff origin/main..branch` mostrou `D docs/Foundation/hybrid-team-constitution.md` em sete branches. Lido ingenuamente, sugeriria remoção deliberada de documento normativo em massa — um conflito de governança grave.

**Verificação:** a comparação a partir do `merge-base` (`git diff origin/main...branch`) mostra que **nenhuma branch removeu coisa alguma**. As branches foram criadas antes de o documento existir na `main`.

**Descartado. Era artefato de método.** A comparação de dois pontos mistura "o que a branch mudou" com "o que a branch ainda não recebeu".

Este é o exemplo canônico do erro que esta auditoria existe para evitar: **ausência tratada como conflito**. Registrado aqui deliberadamente, e não silenciosamente corrigido, porque o erro de método é mais útil que o achado.

---

### D-02 — "`CLAUDE.md` está faltando"

**Como surgiu:** `CLAUDE.md` é convenção comum e sua ausência na `main` poderia ser lida como lacuna.

**Verificação (E3):** o arquivo foi adicionado (`d935cd7`) e removido (`d0a750c`, "Knowledge Architecture v1.0") **deliberadamente**, no mesmo commit que introduziu `AGENTS.md` como ponto de entrada único.

**Descartado como lacuna.** É supersessão intencional e coerente.

**Ressalva preservada:** a *forma* da remoção viola a regra de arquivamento da governança vigente — registrado separadamente em A-09. Descartar o achado errado não descarta o achado certo que estava ao lado.

---

### D-03 — "Ausência de `AGENTS.md` é um conflito"

**Descartado como conflito. Reclassificado como ausência** (A-10).

Nenhuma fonte afirma que esses arquivos existem. Não há duas fontes incompatíveis. Há uma norma (E4) e um estado que ainda não a cumpre (E3).

Norma não cumprida é **lacuna de conformidade**, não conflito de fontes. Chamar de conflito inflaciona o diagnóstico e sugere que há uma disputa a resolver, quando há apenas trabalho a fazer.

---

### D-04 — "Monorepo versus polirepo é o problema"

**Descartado.** A verificação direta sustenta o diagnóstico de que o problema é **epistemológico**, não topológico.

Os problemas concretos encontrados — A-02, A-03, A-04, A-08, R-01 — são todos da mesma família: **estado confundido com intenção**. Um documento aprovado declarando CI implementada que não existe; um contrato declarando ativação pendente que já ocorreu; um estado operacional referenciando arquivo não integrado; um ADR proposto já implementado; uma lista de tarefas lida como relatório de teste.

**Nenhum deles seria resolvido por unificar ou separar repositórios.** Todos seriam detectados por verificação automatizada e por disciplina de vocabulário.

---

## 5. Nota sobre o único E1

Apenas **um** achado desta auditoria alcança E1: a observação de que a aplicação `vittae-dashboard` responde em produção e que sua integração de leitura está ativa (A-03, R-02).

Todo o resto — todo o código lido, todos os testes executados, todo o histórico Git analisado, todos os schemas inspecionados — é **E2 ou E3**.

Isto é deliberado e não deve ser "melhorado" em revisões futuras. Executar um teste localmente prova que o teste passa localmente. Ler um schema prova que o schema está escrito. **Nenhuma das duas coisas prova que o sistema funciona para um usuário real.**

Cinco dos seis sistemas deste ecossistema não têm **nenhuma** evidência E1 nesta auditoria. Isso não significa que não estejam em produção. Significa que não foi verificado. Ver **Q-04**.
