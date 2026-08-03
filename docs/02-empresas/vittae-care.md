# VITTAE CARE

**Empresa de relacionamento: CRC + IA.** Fase 4 (2029).

## Escopo

- **Pós-venda** — acompanhamento após o procedimento.
- **Reativação** — trazer de volta paciente que sumiu.
- **Campanhas** — ações comerciais com cadência e medição.
- **Lembretes** — confirmação de agenda e redução de falta.
- **IA conversacional** — atendimento em primeira linha, com escalonamento humano.

## Por que Fase 4, e não antes

Relacionamento automatizado sobre processo não padronizado escala a bagunça.
O Care depende da Fase 3 (padronização) para ter o que automatizar, e depende da
Capital para ter base de contatos e histórico com qualidade.

## Reaproveitamento da Capital

A régua de cobrança já implementada (`packages/capital/src/domain/collection.ts`)
é uma máquina de cadência genérica: etapas ancoradas num evento, canal por etapa,
consentimento e trilha de auditoria. Cobrança é o primeiro caso de uso; pós-venda
e reativação são o mesmo motor com outra âncora e outro objetivo.

Quando o Care começar, a decisão a tomar é *extrair* esse motor para um pacote
compartilhado — não reescrevê-lo (`CARE-04`).

## Tarefas

`CARE-01` a `CARE-04` no [backlog](../../BACKLOG.md).
