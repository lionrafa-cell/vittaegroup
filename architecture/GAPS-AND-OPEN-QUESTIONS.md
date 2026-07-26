# Lacunas e Perguntas Abertas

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

> Duas coisas distintas, deliberadamente separadas:
>
> - **Lacunas (G)** — algo verificadamente ausente ou não conforme. Sabe-se o que falta.
> - **Perguntas abertas (Q)** — algo que a auditoria **não pode responder**. Exige decisão humana ou acesso que não houve.
>
> Confundir as duas é o erro que produz o problema que esta auditoria existe para corrigir. Uma lacuna se fecha com trabalho. Uma pergunta se fecha com **decisão** ou **acesso** — nunca com inferência.

---

## Parte I — Lacunas verificadas

### G-01 — Achado de classificação `Restricted` · **prioridade máxima**

**Situação:** foi identificada, durante a inspeção direta, uma exposição de material sensível em repositório privado do ecossistema. O achado é real, verificado em código versionado, e **está presente na branch padrão**.

**Por que não está detalhado aqui:** este repositório é **público**. Registrar caminho de arquivo, nomes de credenciais, hosts ou identificadores de ambiente em repositório público converteria um achado de auditoria em um mapa acionável contra repositórios privados.

`vittae-os/docs/governance/knowledge-governance.md` (E4, `approved`) define `Restricted` como *"apenas membros nomeados"*. Aplicar essa classificação é seguir a governança vigente, não contorná-la.

**Encaminhamento:** o detalhamento completo — arquivo, natureza, alcance, histórico e sequência de remediação — foi entregue diretamente ao responsável, fora deste repositório, na mesma sessão que produziu esta auditoria.

**Observação registrável sem risco:** existe, em branch **não mesclada** do repositório afetado, um commit de remediação e um runbook de procedimento. Nenhum dos dois está na branch padrão. A remediação foi escrita e nunca integrada — o que é, por si só, uma instância de A-01.

**Fechamento:** esta lacuna só se fecha na branch padrão do repositório afetado, com rotação das credenciais envolvidas. Remoção de arquivo não basta: histórico Git preserva conteúdo removido.

---

### G-02 — Nenhum repositório possui integração contínua

**Evidência:** A-02 (E3).

Nenhum dos cinco repositórios tem workflow de CI na branch padrão. Consequências verificadas, não hipotéticas:

- o teste expirado de A-06 falha há semanas sem que nada sinalize;
- `AGENTS.md` está ausente em quatro repositórios (A-10) apesar de existir regra escrita;
- não há linha de base verde conhecida para nenhum repositório;
- um documento aprovado (E4) declara essa CI implementada — a lacuna se agrava por ser **declarada como já fechada**.

**Fecha com:** trabalho. Fora do escopo desta etapa (documental, restrita ao `vittaegroup`).

---

### G-03 — A suíte de testes de `vittae-os` não é hermética

**Evidência:** A-05, A-07 (E2).

Onze de 55 testes exigem banco de dados ou credenciais Stripe. Vinte e nove dos testes que passam não importam código de produção — validam funções reimplementadas dentro do próprio arquivo de teste.

**Consequência para a governança:** qualquer futura regra de CI exigindo "testes verdes" é inexequível hoje sem provisionar segredos no ambiente de CI — o que é uma decisão de segurança, não de engenharia. E, mesmo verde, a suíte cobriria menos do que sua contagem sugere.

**Fecha com:** trabalho no `vittae-os`. Fora do escopo desta etapa.

---

### G-04 — Documento normativo sem lugar definitivo

**Evidência:** E4 + E5.

A Constituição Operacional da Equipe Híbrida declara, no próprio texto, **não pertencer ao Vittae** e valer para qualquer unidade futura do grupo. Fisicamente, mora em `vittae-os/docs/Foundation/`.

O `README.md` do `hybrid-team-os` reconhece a situação explicitamente: *"A constituição em si (o texto normativo) mora em `vittae-os` por enquanto"*.

Ambas as fontes concordam que a localização é provisória. **Não é conflito** — é uma lacuna reconhecida por todas as partes.

**Fecha com:** RFC. A Matriz de Fonte de Verdade e a Governança de Conhecimento classificam isso como alteração de Nível 1 (Foundation), exigindo RFC com sete dias de revisão e aprovação de DRI + Rafael Adami.

**Esta branch não move o documento.** Movê-lo aqui seria exatamente o tipo de ação que a governança vigente proíbe fazer sem processo.

---

### G-05 — Ausência de `AGENTS.md` em quatro repositórios

**Evidência:** A-10 (E3).

Esta branch propõe fechar a lacuna para `vittaegroup`. Permanece aberta para `vittae-capital`, `vittae-dashboard` e `hybrid-team-os` — cada um a ser tratado no próprio repositório.

---

### G-06 — Ausência de licença

**Evidência:** A-11 (E3).

Nenhum arquivo `LICENSE` em nenhum dos cinco repositórios. Dois são públicos. `vittae-os/package.json` declara MIT sem arquivo correspondente.

Para repositório público sem licença, a ausência tem efeito jurídico definido: nenhum direito de uso é concedido. Isso pode ser exatamente a intenção — mas então a declaração MIT no `package.json` a contradiz.

**Fecha com:** decisão sobre a intenção, depois trabalho.

---

### G-07 — Nenhum repositório declara DRI de si mesmo

**Evidência:** E3/E4.

A Governança de Conhecimento exige `owner` (DRI) em todo documento de `docs/`, e afirma que *"documentos sem DRI identificável são candidatos a arquivamento"*.

Os documentos do `vittae-os` cumprem isso. Os documentos do `vittae-dashboard` e do `hybrid-team-os` **não têm bloco de metadados**. Nenhum repositório declara DRI **do repositório** — apenas de documentos individuais.

---

## Parte II — Perguntas abertas

> Nenhuma pergunta abaixo foi respondida por esta auditoria. Nenhuma deve ser respondida por inferência.

### Q-01 — O `vittaegroup` é a autoridade transversal do ecossistema?

**Estado: NÃO DEFINIDO.** Sem evidência de decisão formal.

O `README.md` (E5) descreve VITTAEGROUP como marca-mãe e futura holding **societária**. Autoridade societária e autoridade **técnica e documental** sobre repositórios são coisas distintas, e nenhuma fonte faz a ponte entre as duas.

**Quem decide:** Rafael Adami.
**Como se registra:** ADR ou RFC no repositório que a decisão designar como sede.
**Enquanto não houver:** os documentos desta branch são mapa, não lei. É o que [`../AGENTS.md`](../AGENTS.md) declara explicitamente.

**Alerta de método:** esta pergunta não pode ser fechada pelo próprio ato de criar documentos de governança neste repositório. Criar o documento não cria a autoridade. Se assim fosse, qualquer repositório poderia se declarar autoridade escrevendo um arquivo.

---

### Q-02 — O que fazer com as 10 branches não mescladas de `vittae-os`?

**Estado: NÃO DEFINIDO.** Ver A-01.

Nove PRs abertos, alguns com meses de idade, contendo migrations de banco, alteração de schema, workflow de CI, oito arquivos de teste e três implementações independentes de runtime de agentes.

Cada branch precisa de um destino explícito: **mesclar**, **arquivar** ou **superar**. A Constituição Operacional prevê os três estados e exige registro do motivo em qualquer um deles — *"nenhum histórico é apagado. Ele é superado, revertido ou invalidado"*.

**O que a auditoria pode afirmar:** o custo de não decidir já se materializou. A-04 é uma referência quebrada entre repositórios causada exatamente por trabalho que ficou em branch. G-01 tem sua remediação presa em branch.

**O que a auditoria não pode afirmar:** qual delas vale a pena. Isso exige juízo técnico sobre o produto.

---

### Q-03 — Existem três implementações de "context item". Qual é a canônica?

**Estado: CONFLITANTE — o único conflito *arquitetural* encontrado.** (O outro conflito da auditoria, em **Q-06**, é terminológico.)

Três implementações independentes do mesmo conceito coexistem:

| Onde | O que é | Situação |
|---|---|---|
| `hybrid-team-os/src/` | Implementação dedicada, SQLite + snapshot em git, CLI com 6 comandos | Na `main`. ADR `proposed` (A-08) |
| `vittae-os` branch `claude/project-state-audit-70wf2y` | Camada `context/` — serviço, CLI, schema de eventos, arquivo de eventos | Branch não mesclada, PR #9 aberto |
| `vittae-os` `drizzle/schema.ts` | `caseHistory` — audit trail de casos clínicos | Na `main`, em produção presumida |

As duas primeiras implementam o **mesmo conceito** da Camada 4 da Constituição Operacional, em repositórios diferentes, sem referência mútua.

O ADR-001 do `hybrid-team-os` rejeita explicitamente *"acoplar ao schema do vittae-os"*, argumentando que o protocolo pertence à organização e não ao produto. A branch `project-state-audit-70wf2y` faz exatamente o que esse ADR rejeitou — mas o ADR está `proposed`, então **não há decisão vigente a violar**.

**Duas fontes incompatíveis sobre o mesmo escopo, sem árbitro.** É o que a regra define como conflitante.

**Quem decide:** Rafael Adami, mediante ADR aprovado.

---

### Q-04 — Quais sistemas estão efetivamente em produção?

**Estado: PARCIALMENTE DEFINIDO.**

| Sistema | Situação |
|---|---|
| `vittae-dashboard` | **Em produção — observado (E1)** |
| API operacional de leitura a montante | **Ativa — observada indiretamente (E1)** |
| `vittae-os` | **NÃO VERIFICADO.** Existe documentação de deploy para Railway; nenhuma URL foi observada |
| `hybrid-team-os` | Sem indício de deploy. Uso local via CLI |
| Postgres da VM, n8n, Evolution, containers | **NÃO VERIFICADO.** Sem acesso |

**Regra aplicada:** "não verificado" não é "não está em produção". Ver `AUDIT-SCOPE.md` §4.3.

**Fecha com:** acesso, ou informação do responsável.

---

### Q-05 — Os relatos operacionais do handoff continuam válidos?

**Estado: NÃO VERIFICADO — permanece E6.**

`vittae-dashboard/docs/CLAUDE-TAKEOVER.md` §6 registra, explicitamente como fatos comunicados e fora do escopo daquele repositório:

- política de restart aplicada a quatro containers;
- shutdown administrativo de Postgres em 2026-07-15, sem evidência de OOM ou disco como causa;
- Evolution observado sem sessão WhatsApp ativa;
- caminho real do Policy Engine e da aprovação humana pendentes de validação independente.

O documento tem o mérito de já os marcar como não verificados. Esta auditoria **não os promove nem os rebaixa** — apenas confirma que continuam sem verificação, agora com uma semana a mais de idade.

**Contraponto relevante:** o endpoint de status respondeu `connected` em 2026-07-26, o que é evidência indireta de que a cadeia a montante — incluindo um Postgres — estava respondendo naquele instante. Isso **não** valida nenhum dos quatro pontos acima especificamente.

---

### Q-06 — Portfólio sem repositórios, e "Vittae Core" com duas definições

**Estado: parte NÃO DEFINIDO, parte CONFLITANTE.**

O `README.md` (E5) nomeia STUDIO VITTAE, VITTAE CAPITAL, VITTAE CARE e VITTAE CORE. Existe repositório para uma.

O roadmap do mesmo README situa Vittae Care em 2029 e Vittae Core em 2030 — o que **torna a ausência de repositório coerente com o plano declarado**, não contraditória.

**Ambiguidade que permanece — e que é um conflito, não uma lacuna:**

O termo "Vittae Core" tem **duas definições formais incompatíveis**, ambas em fontes de autoridade:

| Fonte | Nível | Definição |
|---|---|---|
| `vittaegroup/README.md` | E5 | **Empresa** do portfólio: *"sistema operacional do portfólio (ERP + BI + Automação)"*, prevista para 2030 no roadmap |
| `vittae-os/docs/Foundation/glossary.md` | E4, `approved` | **Equipe interna** da Vittae que opera o fluxo — com valor correspondente em banco: `organization.type = "vittae_core"` |

A segunda definição não é apenas documental: ela está **materializada no schema** e determina papéis de usuário (`operador_vittae`, `admin_vittae`). Ou seja, uma das duas leituras já tem consequência em produção.

Isto se qualifica como **conflitante** no sentido estrito da regra: duas fontes incompatíveis sobre o mesmo escopo. E a fonte de menor nível de evidência (E5) é a que descreve o futuro, enquanto a de maior nível (E4, aprovada e implementada) descreve o presente.

Some-se a isso que `vittae-os` chama-se "Vittae OS" e que "sistema operacional do portfólio" descreve exatamente o que esse nome sugere — embora `vittae-os` seja, por sua própria documentação, um sistema de fluxo de próteses odontológicas, de escopo bem mais estreito.

**Fecha com:** decisão de nomenclatura registrada. Note que renomear o conceito do glossário tem custo de schema (`organization.type`), enquanto renomear a empresa do portfólio tem custo apenas documental. Isso é dado de entrada para a decisão, não a decisão.

---

### Q-07 — Como a governança funciona com um único humano ativo?

**Estado: NÃO DEFINIDO — pergunta estrutural.**

Verificado (E3): quatro dos cinco repositórios têm autoria humana única. Nenhum PR mesclado observado tem revisor humano distinto do autor.

A governança vigente (E4) exige, para mudanças em Foundation, *"aprovação explícita do DRI + Rafael Adami"*. Rafael Adami é o `owner` de todos os documentos normativos. **DRI e aprovador são a mesma pessoa em todos os casos.**

Isso não é irregularidade — é a realidade de uma organização deste tamanho. Mas a regra escrita descreve um processo de duas pessoas que, na prática, é executado por uma.

A Constituição Operacional oferece um caminho: participantes colaboram sob o mesmo contrato *"independentemente de serem humanos, inteligências, sistemas ou serviços"*. Uma leitura possível é que um agente possa ocupar o papel de Validador. Essa leitura **não está registrada como decisão** e não deve ser presumida.

**Fecha com:** decisão sobre o que "dois aprovadores" significa nesta organização — ou reconhecimento formal de que a regra descreve um estado futuro.

---

## Parte III — O que esta branch deliberadamente NÃO faz

Registrado para que a ausência não seja lida como esquecimento:

| Não faz | Por quê |
|---|---|
| Não cria ADR | Nenhuma decisão formal foi apresentada. ADR sem aprovação nasceria `proposed` e não fecharia nenhuma pergunta |
| Não move documento normativo | Alteração de Nível 1; exige RFC com 7 dias (G-04) |
| Não altera outros repositórios | Escopo desta etapa é exclusivamente `vittaegroup` |
| Não altera código, schema, infraestrutura, autenticação, deploy ou regras de negócio | Explicitamente fora de escopo |
| Não mescla nem fecha nenhuma branch ou PR | Q-02 exige juízo técnico sobre o produto |
| Não corrige o teste expirado (A-06) | É alteração de código, em outro repositório |
| Não detalha G-01 | Este repositório é público |
| Não declara o `vittaegroup` autoridade | Q-01 — criar o documento não cria a autoridade |

---

## Parte IV — Ordem sugerida, se e quando houver decisão

Sugestão, não plano aprovado. A ordem reflete dependência técnica e risco, não prioridade de negócio.

1. **G-01** — é o único achado com risco ativo e crescente. Independe de qualquer decisão de arquitetura.
2. **Q-02** — destinar as branches. Muita coisa depende disso, inclusive parte de G-01 e G-02.
3. **G-02** — CI mínima. É o mecanismo que impede a reincidência de A-06, A-10 e A-02. Depende de Q-02 se o workflow vier de branch existente.
4. **Q-01** — decidir a autoridade transversal. Antes disso, nenhum documento deste repositório tem força.
5. **Q-03** — decidir o context item canônico. É o único conflito arquitetural real.
6. **G-04** — RFC de realocação da Constituição Operacional. Depende de Q-01.
7. Demais lacunas.
