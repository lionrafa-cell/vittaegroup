# Roadmap mestre

Oito fases. Cada uma tem um objetivo único, um critério de saída verificável e
uma pergunta que ela responde. Fase não termina por calendário — termina quando o
critério de saída é atendido.

| Fase | Ano | Foco | Empresa |
|---|---|---|---|
| 1 | 2026 | CAIXA | Vittae Capital |
| 2 | 2027 | PROVA | Studio Vittae |
| 3 | 2028 | PADRONIZAÇÃO | — |
| 4 | 2029 | AUTOMAÇÃO | Vittae Care |
| 5 | 2030 | SISTEMA | Vittae Core |
| 6 | 2031 | ESCALA | — |
| 7 | 2032 | HOLDING | VITTAE |
| 8 | 2033+ | AQUISIÇÕES | VITTAE |

---

## Fase 1 — CAIXA (2026) · **fase corrente**

**Pergunta:** clínicas pagam para recuperar crédito que já dão como perdido?

**Objetivo:** receita recorrente vinda da Vittae Capital, sem depender de aporte.

**Critério de saída**
- 3 clínicas pagantes com carteira processada fim a fim;
- taxa de recuperação medida e reproduzível por faixa de aging;
- receita da Capital cobrindo o custo de operação da Capital.

**Em execução:** núcleo de domínio, régua, parcelamento, indicadores e API
(`packages/capital`). **Pendente:** persistência, Pix, disparo real e piloto —
tarefas `CAP-11` a `CAP-24` no [backlog](../BACKLOG.md).

## Fase 2 — PROVA (2027)

**Pergunta:** o método funciona em operação própria, com dados reais?

**Objetivo:** o Studio Vittae vira o caso de prova da Capital — carteira real,
números auditáveis, material de venda com resultado verificável.

**Critério de saída:** case documentado, com antes/depois de inadimplência e
prazo médio de recebimento.

## Fase 3 — PADRONIZAÇÃO (2028)

**Pergunta:** o que funciona é replicável ou depende de pessoas específicas?

**Objetivo:** transformar prática em manual — protocolos clínicos, comerciais e
financeiros documentados a ponto de treinar alguém de fora.

**Critério de saída:** playbook completo, testado por alguém que não o escreveu.

## Fase 4 — AUTOMAÇÃO (2029) — Vittae Care

**Pergunta:** dá para manter o relacionamento sem crescer o time na mesma proporção?

**Objetivo:** CRC + IA assumindo pós-venda, reativação e campanhas. A régua da
Capital é o embrião do motor de cadência do Care.

**Critério de saída:** taxa de resolução sem humano medida; custo por contato caindo.

## Fase 5 — SISTEMA (2030) — Vittae Core

**Pergunta:** o grupo consegue se enxergar num único painel?

**Objetivo:** ERP + BI + automação consolidando dados das empresas.

**Critério de saída:** fechamento mensal do grupo sem planilha manual.

## Fase 6 — ESCALA (2031)

**Objetivo:** replicar o que está padronizado — mais unidades, mais clínicas
atendidas, mesma estrutura.

**Critério de saída:** nova unidade aberta e operando pelo playbook, sem
intervenção do fundador.

## Fase 7 — HOLDING (2032)

**Objetivo:** constituir a holding patrimonial e societária e migrar as
participações. Governança formal, conselho, política de distribuição.

**Critério de saída:** holding constituída, participações migradas, governança
funcionando.

## Fase 8 — AQUISIÇÕES E ECOSSISTEMA (2033+)

**Objetivo:** crescer por aquisição de clínicas e empresas adjacentes, aplicando
o playbook do grupo.

**Critério de saída:** primeira aquisição integrada e rentável.

---

## Por que esta ordem

Caixa antes de prova porque prova sem caixa vira hobby. Padronização antes de
automação porque automatizar processo ruim só produz processo ruim mais rápido.
Sistema depois de padronização porque software que precede o processo vira
software que engessa o processo errado. Holding depois de escala porque
estrutura societária cara sem receita é despesa, não proteção.
