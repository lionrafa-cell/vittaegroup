# Visão geral

A VITTAEGROUP é uma plataforma de construção de negócios: marca-mãe hoje, holding
patrimonial e societária no futuro. O princípio que governa todas as decisões é
**independência antes da integração** — cada empresa precisa se sustentar sozinha
antes de depender de qualquer outra do portfólio.

## O que isso significa na prática

1. **Nenhuma empresa nasce para servir outra.** A Vittae Capital não existe para
   atender o Studio Vittae; ela atende o Studio Vittae *como cliente*, nas mesmas
   condições de um cliente externo. Se o produto só funciona com clínica própria,
   o produto não funciona.
2. **Integração é consequência, não premissa.** Os sistemas do grupo só se
   conectam quando cada lado já tem valor isolado. Por isso o Vittae Core (o
   sistema operacional do portfólio) é Fase 5, não Fase 1.
3. **A ordem das fases é uma ordem de caixa.** Cada fase financia a seguinte.

## Estrutura

```
Rafael Lion Adami
        │
     VITTAE  (marca → holding)
        │
        ├── STUDIO VITTAE   serviços: odontologia, harmonização, saúde, estética
        ├── VITTAE CAPITAL  fintech de recuperação de crédito para clínicas
        ├── VITTAE CARE     relacionamento: CRC + IA
        └── VITTAE CORE     ERP + BI + automação do portfólio
```

## Papel de cada empresa

| Empresa | Papel no grupo | Fase |
|---|---|---|
| **Vittae Capital** | Gera o caixa que financia o resto. Prioridade #1. | 1 (2026) |
| **Studio Vittae** | Laboratório, primeiro cliente e vitrine comercial. | 2 (2027) |
| **Vittae Care** | Transforma relacionamento em receita recorrente. | 4 (2029) |
| **Vittae Core** | Consolida operação e dados do portfólio. | 5 (2030) |

Detalhes em [`02-empresas/`](02-empresas/).

## Estado atual

Fase 1. O foco é um só: **fazer a Vittae Capital recuperar crédito real de
clínicas reais**. Tudo o que não contribui para isso está no backlog, não na
sprint. O núcleo de produto da Capital vive em
[`packages/capital`](../packages/capital) e está descrito em
[`03-arquitetura.md`](03-arquitetura.md).

As tarefas pendentes — todas elas, de todas as empresas — estão em
[`BACKLOG.md`](../BACKLOG.md).
