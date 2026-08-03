# Backlog Mestre — VITTAEGROUP

Este é o registro único de tarefas pendentes do grupo. Cada tarefa tem código
estável (`VG-*`, `CAP-*`, `STU-*`, `CARE-*`, `CORE-*`), fase do roadmap, prioridade
e critério de pronto. Tarefas concluídas ficam registradas com `[x]` e a data.

**Legenda de prioridade:** `P0` bloqueia caixa · `P1` fase corrente · `P2` fase seguinte · `P3` backlog estratégico

**Estado atual:** Fase 1 (2026) — CAIXA → Vittae Capital.

---

## 0. Fundação do repositório (VG)

| # | Tarefa | Prio | Estado |
|---|---|---|---|
| VG-01 | Estrutura de documentação (`docs/`) com visão geral, roadmap e one-pagers | P0 | [x] 2026-08-03 |
| VG-02 | Backlog mestre com todas as tarefas pendentes (este arquivo) | P0 | [x] 2026-08-03 |
| VG-03 | Convenções de engenharia (`CONTRIBUTING.md`) e contexto de agente (`CLAUDE.md`) | P0 | [x] 2026-08-03 |
| VG-04 | Monorepo com workspaces, `tsconfig` estrito e scripts (`test`, `typecheck`) | P0 | [x] 2026-08-03 |
| VG-05 | CI no GitHub Actions (typecheck + testes em todo push/PR) | P0 | [x] 2026-08-03 |
| VG-06 | Template de PR e `.gitignore` | P1 | [x] 2026-08-03 |
| VG-07 | Glossário de domínio (crédito, cobrança, clínica) | P1 | [x] 2026-08-03 |
| VG-08 | Política de segurança e tratamento de dados (LGPD) documentada | P1 | [x] 2026-08-03 |
| VG-09 | Definir entidade jurídica da holding e contrato societário | P3 | [ ] Fase 7 |

## 1. VITTAE CAPITAL — prioridade #1 (CAP)

Fintech de recuperação de crédito para clínicas. Fase 1 do roadmap: gerar caixa.

### 1.1 Núcleo de domínio — implementado

| # | Tarefa | Prio | Estado |
|---|---|---|---|
| CAP-01 | Aritmética monetária em centavos, sem ponto flutuante | P0 | [x] 2026-08-03 |
| CAP-02 | Modelo de título a receber com aging e estados | P0 | [x] 2026-08-03 |
| CAP-03 | Encargos de mora conforme CDC (multa 2%, juros 1% a.m. *pro rata die*) | P0 | [x] 2026-08-03 |
| CAP-04 | Motor de parcelamento (Tabela Price) com resíduo na 1ª parcela | P0 | [x] 2026-08-03 |
| CAP-05 | Régua de cobrança com próxima ação por dia de atraso | P0 | [x] 2026-08-03 |
| CAP-06 | Projeção de fluxo de caixa por competência | P0 | [x] 2026-08-03 |
| CAP-07 | Indicadores: inadimplência, taxa de recuperação, DSO, PMR, carteira | P0 | [x] 2026-08-03 |
| CAP-08 | Camada de aplicação (repositório + serviços) multi-clínica | P0 | [x] 2026-08-03 |
| CAP-09 | API HTTP REST sem dependências externas | P0 | [x] 2026-08-03 |
| CAP-10 | Suíte de testes do domínio e da API | P0 | [x] 2026-08-03 |
| CAP-25 | Documentação de referência da API | P1 | [x] 2026-08-03 |

### 1.2 Próximos incrementos — pendentes

| # | Tarefa | Prio | Critério de pronto |
|---|---|---|---|
| CAP-11 | Persistência real (PostgreSQL) substituindo repositório em memória | P0 | Migrações versionadas; testes de integração passando |
| CAP-12 | Autenticação e isolamento por clínica (multi-tenant com escopo obrigatório) | P0 | Nenhuma rota lê dados de outra clínica; teste de vazamento |
| CAP-13 | Integração de recebimento Pix (cobrança dinâmica + webhook de liquidação) | P0 | Conciliação automática de 100% dos Pix pagos |
| CAP-14 | Integração de boleto/carnê para parcelamento | P1 | Emissão, baixa e cancelamento automatizados |
| CAP-15 | Conciliação bancária (extrato → baixa de título) | P1 | Divergência reportada em relatório diário |
| CAP-16 | Disparo real da régua (WhatsApp/SMS/e-mail) com registro de tentativa | P1 | Log auditável por título; opt-out respeitado |
| CAP-17 | Portal do paciente (consulta de dívida, simulação, autoatendimento) | P1 | Paciente negocia sem intervenção humana |
| CAP-18 | Motor de acordo com política de desconto por faixa de atraso | P1 | Desconto limitado por regra; aprovação exigida acima do teto |
| CAP-19 | Relatório de repasse à clínica (taxa de sucesso, líquido a repassar) | P1 | Fechamento mensal reproduzível |
| CAP-20 | Score de recuperabilidade por título | P2 | Priorização da régua por probabilidade de pagamento |
| CAP-21 | Negativação e protocolo de escritório de cobrança | P2 | Fluxo formalizado com trilha de auditoria |
| CAP-22 | Auditoria imutável de eventos (event log append-only) | P1 | Todo estado reconstruível a partir de eventos |
| CAP-23 | Contrato comercial padrão e política de preço (take rate) | P0 | Documento assinável; alinhado ao modelo financeiro |
| CAP-24 | Onboarding de 3 clínicas-piloto (a começar pelo Studio Vittae) | P0 | Carteira real processada fim a fim |

## 2. STUDIO VITTAE (STU) — Fase 2 (2027)

| # | Tarefa | Prio | Critério de pronto |
|---|---|---|---|
| STU-01 | Servir de clínica-piloto da Capital (carteira real, dados reais) | P0 | Carteira migrada e em cobrança |
| STU-02 | Mapear e documentar processos operacionais (agenda, caixa, comissão) | P1 | Fluxos descritos e mensuráveis |
| STU-03 | Definir e instrumentar KPIs clínicos e financeiros | P1 | Painel mensal fechado |
| STU-04 | Formalizar prova de conceito comercial (case da Capital) | P2 | Material de venda com números auditáveis |
| STU-05 | Padronizar protocolos clínicos e comerciais (insumo da Fase 3) | P2 | Manual replicável em nova unidade |

## 3. VITTAE CARE (CARE) — Fase 4 (2029)

| # | Tarefa | Prio | Critério de pronto |
|---|---|---|---|
| CARE-01 | Definir catálogo de serviços (pós-venda, reativação, campanhas) | P2 | Escopo e preço por serviço |
| CARE-02 | Arquitetura do CRC (filas, SLA, roteamento) | P3 | Desenho aprovado |
| CARE-03 | IA conversacional sobre a base da Capital/Core | P3 | Piloto com taxa de resolução medida |
| CARE-04 | Reaproveitar a régua da Capital como serviço de relacionamento | P3 | Um único motor de cadência para o grupo |

## 4. VITTAE CORE (CORE) — Fase 5 (2030)

| # | Tarefa | Prio | Critério de pronto |
|---|---|---|---|
| CORE-01 | Consolidar modelo de dados comum do portfólio | P2 | Dicionário de dados único |
| CORE-02 | BI com indicadores consolidados do grupo | P3 | Painel executivo por empresa |
| CORE-03 | Barramento de automação entre empresas | P3 | Eventos integrados sem acoplamento direto |
| CORE-04 | ERP operacional (financeiro, estoque, pessoas) | P3 | Substitui planilhas nas unidades |

## 5. Escala, holding e aquisições — Fases 6 a 8

| # | Tarefa | Prio | Critério de pronto |
|---|---|---|---|
| VG-10 | Playbook de replicação de unidade | P3 | Nova unidade aberta com o manual |
| VG-11 | Estrutura de holding patrimonial e societária | P3 | Constituída e com governança definida |
| VG-12 | Tese e critérios de aquisição | P3 | Filtro objetivo de alvos |

---

## Como esta lista é mantida

1. Toda tarefa entra aqui antes de virar código.
2. Ao concluir, marque `[x]` com a data e cite o caminho do artefato no commit.
3. Prioridade é definida pela fase corrente do roadmap — nada de P0 fora da Fase 1
   sem justificativa de caixa.
