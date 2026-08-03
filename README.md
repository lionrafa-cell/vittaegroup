# VITTAEGROUP

A VITTAEGROUP é uma estrutura estratégica e plataforma de construção de negócios,
atuando como marca-mãe e futura holding patrimonial e societária para um
portfólio de empresas independentes. Seu princípio fundamental é a
**independência antes da integração**.

## Estrutura societária

Rafael Lion Adami → VITTAE (marca e futura holding) → portfólio de empresas
independentes.

| Empresa | O que é | Fase |
|---|---|---|
| **[VITTAE CAPITAL](docs/02-empresas/vittae-capital.md)** | Fintech de recuperação de crédito para clínicas: recebimentos, parcelamento, cobrança e fluxo financeiro. **Prioridade #1.** | 1 |
| **[STUDIO VITTAE](docs/02-empresas/studio-vittae.md)** | Prestação de serviços (odontologia, harmonização facial, saúde, estética). Laboratório, cliente inicial e vitrine comercial. | 2 |
| **[VITTAE CARE](docs/02-empresas/vittae-care.md)** | Relacionamento (CRC + IA): pós-venda, reativação, campanhas, lembretes. | 4 |
| **[VITTAE CORE](docs/02-empresas/vittae-core.md)** | Sistema operacional do portfólio (ERP + BI + automação). | 5 |

## Roadmap mestre

| Fase | Ano | Foco principal |
|---|---|---|
| 1 | 2026 | CAIXA → Vittae Capital |
| 2 | 2027 | PROVA → Studio Vittae |
| 3 | 2028 | PADRONIZAÇÃO |
| 4 | 2029 | AUTOMAÇÃO → Vittae Care |
| 5 | 2030 | SISTEMA → Vittae Core |
| 6 | 2031 | ESCALA |
| 7 | 2032 | HOLDING |
| 8 | 2033+ | AQUISIÇÕES E ECOSSISTEMA |

Detalhamento, critérios de saída e a razão da ordem em
[`docs/01-roadmap.md`](docs/01-roadmap.md).

## Estado atual — Fase 1

O foco é um só: fazer a **Vittae Capital** recuperar crédito real de clínicas
reais. O núcleo de produto está implementado e testado em
[`packages/capital`](packages/capital):

- título a receber com ciclo de vida, aging e encargos de mora dentro do CDC
  (multa 2%, juros 1% a.m. *pro rata die*);
- motor de parcelamento (Tabela Price) com política de desconto e parcela mínima;
- régua de cobrança com consentimento respeitado e fila priorizada;
- projeção de fluxo de caixa com curva de recuperação por faixa de atraso;
- indicadores de carteira e cálculo de repasse por take rate;
- API HTTP multi-clínica, com isolamento verificado por teste.

Pendente para o piloto: persistência real, autenticação, Pix, disparo real de
mensagem e onboarding das clínicas.

## Rodar

```bash
npm install
npm test                    # 93 testes, ~2s
npm run typecheck
SEED=1 npm run capital:dev  # API na porta 3000 com carteira de demonstração
```

Node 22.18+. Zero dependências em runtime, sem etapa de build.

## Documentação

| Documento | Conteúdo |
|---|---|
| [`BACKLOG.md`](BACKLOG.md) | **Todas as tarefas pendentes**, por empresa, com prioridade e critério de pronto |
| [`docs/00-visao-geral.md`](docs/00-visao-geral.md) | O grupo, o princípio e o papel de cada empresa |
| [`docs/01-roadmap.md`](docs/01-roadmap.md) | As oito fases e seus critérios de saída |
| [`docs/03-arquitetura.md`](docs/03-arquitetura.md) | Decisões técnicas e suas razões |
| [`docs/04-glossario.md`](docs/04-glossario.md) | Termos de crédito, cobrança e negociação |
| [`docs/05-api-capital.md`](docs/05-api-capital.md) | Referência da API da Capital |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | Como trabalhar no repositório |
