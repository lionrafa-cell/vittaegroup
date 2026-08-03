# Arquitetura

## Princípio

A arquitetura de software espelha o princípio do grupo: **independência antes da
integração**. Cada empresa é um pacote autônomo em `packages/`, sem dependência
de código entre elas. Integração, quando vier, será por contrato explícito
(eventos ou API), nunca por importação direta ou banco compartilhado.

```
vittaegroup/
├── docs/                    estratégia, roadmap, empresas
├── packages/
│   └── capital/             Vittae Capital (único pacote em execução)
└── BACKLOG.md               todas as tarefas pendentes
```

## Escolhas técnicas e seus porquês

| Escolha | Razão |
|---|---|
| TypeScript sobre Node 22, sem etapa de build | Node 22 executa `.ts` nativamente. Um passo a menos entre escrever e rodar. |
| Zero dependências em runtime | Produto que trata dado financeiro e de saúde: cada dependência é superfície de auditoria e de supply chain. |
| `node:test` como runner | Já vem no runtime. Sem framework de teste para manter. |
| Dinheiro em centavos inteiros | Ponto flutuante em cobrança gera divergência de repasse. |
| Datas como `YYYY-MM-DD` sem fuso | Vencimento é fato de calendário, não instante. |
| Relógio e IDs injetados | Todo comportamento é determinístico em teste. |

## Camadas do pacote da Capital

```
src/
├── domain/     regras puras, sem I/O, sem relógio, sem banco
├── app/        orquestração: serviços, repositório, erros
├── http/       borda: roteador e servidor
├── seed.ts     carteira sintética para demonstração
└── main.ts     ponto de entrada
```

A dependência aponta sempre para dentro: `http` → `app` → `domain`. O domínio não
sabe que existe HTTP nem banco.

### `domain/` — o que o negócio é

| Módulo | Responsabilidade |
|---|---|
| `money.ts` | Centavos inteiros, arredondamento half-up, rateio sem perda |
| `dates.ts` | Datas de calendário, aritmética de meses com âncora no último dia |
| `receivable.ts` | Título: ciclo de vida, aging, encargos de mora dentro do CDC |
| `installment.ts` | Parcelamento Tabela Price, política de desconto e parcela mínima |
| `collection.ts` | Régua de cobrança, consentimento, priorização de fila |
| `cashflow.ts` | Projeção por competência com curva de recuperação por aging |
| `kpi.ts` | Inadimplência, recuperação, aging, prazo médio, repasse |

Funções puras: mesma entrada, mesma saída, sempre. A data de referência é sempre
parâmetro — nunca leitura de relógio dentro do cálculo.

### `app/` — o que o sistema faz

`CapitalService` é o único ponto que escreve estado. Recebe relógio e gerador de
IDs por injeção. `Repository` é interface; `InMemoryRepository` é a implementação
atual, trocável por PostgreSQL (`CAP-11`) sem tocar em domínio ou HTTP.

**Isolamento multi-clínica:** toda leitura exige `clinicaId` como parâmetro
posicional, não como filtro opcional. Recurso de outra clínica responde 404 —
nunca 403, que confirmaria a existência do recurso.

### `http/` — a borda

Roteador próprio sobre `node:http`. Traduz exceção em resposta: `AppError` carrega
o status; erro inesperado vira 500 sem vazar detalhe interno.

**Ainda não há autenticação** (`CAP-12`). Até lá, o serviço só deve rodar em rede
interna.

## Fluxo de uma cobrança

```
Título lançado (aberto)
      │
      ├── vence ─────────────► encargos passam a correr (multa + juros pro rata die)
      │
      ├── régua ─────────────► fila priorizada → contato → evento auditado
      │
      ├── pagamento total ───► pago
      │
      ├── acordo ────────────► origem: renegociado
      │                        N títulos-parcela (origemId aponta para a origem)
      │
      └── sem recuperação ───► perdido (baixa) ou cancelado (nunca foi devido)
```

Parcelas de acordo carregam `origemId` e por isso **não** entram de novo na base
de valor emitido — contá-las duas vezes inflaria a carteira e distorceria a taxa
de recuperação.

## Testes

93 testes cobrindo domínio, serviço e API. Rodam em ~2 s, sem banco e sem rede
externa. A suíte cobre explicitamente: limites legais de encargos, arredondamento
sem perda de centavo, isolamento entre clínicas, opt-out de contato e
comportamento da API sob entrada malformada.

```bash
npm test         # suíte completa
npm run typecheck
```
