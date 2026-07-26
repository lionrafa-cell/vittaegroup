# AGENTS.md — VITTAEGROUP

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

> Arquivo de entrada para qualquer agente de IA ou pessoa que interaja com este repositório.
> Leia este arquivo antes de qualquer outro.
>
> Este documento está em `status: draft`. Ele descreve o que foi **verificado**, não o que foi decidido.
> Nada aqui adquire força normativa sobre os outros repositórios sem aprovação formal registrada.

---

## O que é este repositório

`lionrafa-cell/vittaegroup` é o repositório de marca e visão do grupo VITTAEGROUP.

Até 2026-07-26, seu conteúdo versionado era **um único arquivo** (`README.md`), em **um único commit**, descrevendo estrutura societária, portfólio e roadmap. Ele não contém código, schema, infraestrutura ou automação.

Esta branch adiciona **documentação de auditoria e governança**. Nada mais.

---

## O que este repositório NÃO é (ainda)

Existe uma proposta — registrada, não aprovada — de que o `vittaegroup` atue como **autoridade transversal** do ecossistema: o lugar onde vivem inventário, matriz de evidências, decisões de arquitetura entre repositórios e o contrato de governança comum.

**Essa função não está vigente.** Não há decisão formal registrada em nenhum dos cinco repositórios que confira essa autoridade a este repositório. Enquanto isso não existir:

- este repositório **não** governa `vittae-os`, `vittae-dashboard`, `hybrid-team-os` ou `vittae-capital`;
- os documentos normativos vigentes continuam onde estão (ver [Fontes normativas vigentes](#fontes-normativas-vigentes));
- qualquer agente que encontrar este arquivo deve tratá-lo como **mapa**, não como **lei**.

Ver [`architecture/GAPS-AND-OPEN-QUESTIONS.md`](architecture/GAPS-AND-OPEN-QUESTIONS.md), pergunta **Q-01**.

---

## Regra epistemológica obrigatória

Esta é a regra central de todo trabalho neste ecossistema. Ela vale para humanos e para agentes.

| Termo | Só pode ser usado quando |
|---|---|
| **é** | há comprovação direta |
| **está implementado** | foi verificado no código |
| **está em produção** | foi observado em produção |
| **decidido** | há aprovação formal registrada |
| **proposto** | ainda não aprovado |
| **não definido** | sem evidência suficiente |
| **conflitante** | duas fontes incompatíveis sobre o mesmo escopo |
| **obsoleto** | perda de vigência comprovada |

**Ausência de evidência não autoriza conclusão negativa absoluta.** "Não encontrei" nunca vira "não existe". Vira "não verificado".

Erros que este ecossistema já cometeu e que devem ser evitados ativamente:

1. Tratar **dependência instalada** como integração funcionando.
2. Tratar **documentação** como implementação.
3. Tratar **proposta** como decisão.
4. Tratar **ausência** como conflito.
5. Misturar **estado existente** com **intenção**.

---

## Níveis de evidência (E1–E7)

Todo achado registrado neste repositório carrega um nível de evidência. Os níveis são **descritivos da origem**, não da confiança:

| Nível | Significado |
|---|---|
| **E1** | Produção observada |
| **E2** | Código executável inspecionado ou executado |
| **E3** | Configuração, schema, contrato, arquivo de estado ou histórico Git |
| **E4** | Documento normativo |
| **E5** | README ou documentação descritiva |
| **E6** | Relato não validado |
| **E7** | Inferência |

**Regras de uso:**

- Código e histórico Git **nunca** são promovidos a E1. Código executado é E2. Histórico Git é E3.
- E1 exige observação do sistema em execução no ambiente de produção.
- Um documento afirmar algo não eleva o nível de evidência do que ele afirma. Um documento normativo é E4 **sobre a norma**, não sobre o mundo.
- Níveis não são hierarquia de verdade. Um E4 aprovado pode estar obsoleto; um E1 pode ser um estado transitório.

---

## Estrutura deste repositório

```
AGENTS.md                                  ← você está aqui
README.md                                  ← visão de grupo, portfólio, roadmap (E5)
architecture/
  AUDIT-SCOPE.md                           ← o que foi auditado, como, e o que ficou de fora
  INVENTORY.md                             ← estado real verificado dos cinco repositórios
  EVIDENCE-MATRIX.md                       ← achados, nível de evidência e situação de cada um
  GAPS-AND-OPEN-QUESTIONS.md               ← lacunas, ambiguidades e perguntas sem resposta
```

---

## Repositórios do ecossistema

Cinco repositórios foram verificados diretamente. O estado detalhado está em [`architecture/INVENTORY.md`](architecture/INVENTORY.md).

| Repositório | Visibilidade | Natureza verificada |
|---|---|---|
| `vittaegroup` | público | Documental e estratégico |
| `vittae-capital` | público | Documental e operacional |
| `vittae-os` | privado | Aplicação + documentação normativa |
| `vittae-dashboard` | privado | Aplicação web, observada em produção |
| `hybrid-team-os` | privado | Implementação de protocolo, estágio inicial |

Existe um sexto repositório na conta (`Pessoal`) que está **fora do escopo** desta auditoria.

---

## Fontes normativas vigentes

Os documentos com força normativa **não estão neste repositório** e não foram movidos para cá. Eles vivem em `vittae-os`:

| Documento | Localização | Status declarado |
|---|---|---|
| Constituição do produto Vittae OS | `vittae-os/docs/Foundation/constitution.md` | `approved` |
| Constituição Operacional da Equipe Híbrida | `vittae-os/docs/Foundation/hybrid-team-constitution.md` | `approved` |
| Governança de Conhecimento | `vittae-os/docs/governance/knowledge-governance.md` | `approved` |
| Matriz de Fonte de Verdade | `vittae-os/docs/governance/source-of-truth-matrix.md` | `approved` |

A Constituição Operacional declara explicitamente que **não pertence ao Vittae** e vale para qualquer unidade futura do grupo. Sua localização física em `vittae-os` é reconhecida como provisória pelo próprio `hybrid-team-os/README.md`.

**Não mova esses documentos.** Movê-los é uma alteração de Nível 1 (Foundation) e exige RFC com 7 dias de revisão, conforme a governança vigente.

---

## Regras para agentes que trabalham neste repositório

1. **Verifique antes de escrever.** Nenhuma afirmação entra em documento sem verificação direta contra código, configuração, histórico ou produção.
2. **Declare o nível de evidência.** Todo achado carrega E1–E7 e a forma de verificação.
3. **Não crie ADR como decidido.** Um ADR sem aprovação formal registrada nasce `proposed`.
4. **Não altere outros repositórios a partir daqui.** Alterações em `vittae-os`, `vittae-dashboard`, `hybrid-team-os` ou `vittae-capital` são feitas nos próprios repositórios.
5. **Não altere código, schema, infraestrutura, autenticação, deploy ou regras de negócio** a partir deste repositório. Ele é documental.
6. **Separe fato, declaração, proposta, inferência e desconhecimento.** Se as cinco categorias não estiverem distinguíveis no texto, o texto não está pronto.
7. **Classificação importa.** Este repositório é **público**. Achados de classificação `Restricted` ou `Secret` — incluindo qualquer detalhe operacional que aumente superfície de ataque — não são registrados aqui. Registra-se apenas a existência da lacuna e o encaminhamento.

---

## Como contribuir

Este repositório segue as regras de PR da governança vigente em `vittae-os/docs/governance/knowledge-governance.md` enquanto não houver governança própria aprovada.

- Documentos nascem em `status: draft`.
- `draft` não é fonte oficial.
- Mudança em documento de Foundation exige DRI + Rafael Adami.
- Nunca deletar documentos — apenas arquivar.
