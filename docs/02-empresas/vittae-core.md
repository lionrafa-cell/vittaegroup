# VITTAE CORE

**Sistema operacional do portfólio: ERP + BI + automação.** Fase 5 (2030).

## Escopo

- **ERP** — financeiro, estoque, pessoas, nas unidades operacionais.
- **BI** — indicadores consolidados por empresa e do grupo.
- **Automação** — barramento de eventos entre as empresas do portfólio.

## Por que é a última das empresas operacionais

Software de gestão criado antes do processo congela o processo errado. O Core só
faz sentido quando existir um processo padronizado (Fase 3) rodando em mais de
uma operação (Fase 6 se aproximando) — antes disso, planilha e o produto da
Capital dão conta.

## Restrição de arquitetura

O Core **consolida**, não controla. Cada empresa do portfólio continua dona do
seu dado e do seu ciclo de vida; o Core lê eventos e agrega. Se o Core virar
pré-requisito para as empresas operarem, o princípio de independência antes da
integração foi quebrado.

Consequência prática: integração por eventos assíncronos, nunca por banco
compartilhado.

## Tarefas

`CORE-01` a `CORE-04` no [backlog](../../BACKLOG.md).
