# API — Vittae Capital

Base: `http://localhost:3000`. Todo corpo é JSON. Valores monetários são
**inteiros em centavos** (`100000` = R$ 1.000,00). Datas são `YYYY-MM-DD`.

> **Sem autenticação ainda** (`CAP-12`). Rodar apenas em rede interna.

```bash
npm run capital:dev            # sobe na porta 3000
SEED=1 npm run capital:dev     # sobe com carteira de demonstração
PORT=8080 npm run capital:dev  # outra porta
```

## Convenções

- Todo recurso de dado é escopado por `/clinicas/:clinicaId/...`.
- Recurso de outra clínica responde **404**, nunca 403.
- Parâmetro `?referencia=YYYY-MM-DD` permite consultar qualquer data — útil para
  conferência e simulação.

### Erros

```json
{ "erro": "validacao", "mensagem": "campo \"nome\" é obrigatório e deve ser texto" }
```

| Código | Status | Quando |
|---|---|---|
| `validacao` | 400 | Entrada malformada ou regra de negócio violada |
| `json_invalido` | 400 | Corpo não é JSON válido |
| `nao_encontrado` | 404 | Recurso inexistente ou de outra clínica |
| `rota_nao_encontrada` | 404 | Caminho não existe |
| `conflito` | 409 | Operação impossível no estado atual |
| `interno` | 500 | Falha inesperada |

## Rotas

### Saúde

```http
GET /saude → 200 { "status": "ok" }
```

### Clínicas

```http
GET  /clinicas
POST /clinicas
{ "nome": "Studio Vittae", "documento": "00.000.000/0001-00", "takeRate": 0.15 }
```

`takeRate` entre 0 e 0,5.

### Pacientes

```http
GET  /clinicas/:clinicaId/pacientes
POST /clinicas/:clinicaId/pacientes
{ "nome": "Ana Ribeiro", "telefone": "+5511999999999", "consentimentoContato": true }

POST /clinicas/:clinicaId/pacientes/:pacienteId/consentimento
{ "consentimentoContato": false }
```

O opt-out remove imediatamente as etapas eletivas da fila desse paciente.

### Títulos

```http
GET  /clinicas/:clinicaId/titulos
POST /clinicas/:clinicaId/titulos
{
  "pacienteId": "pac_1",
  "descricao": "Implante unitário",
  "valorOriginal": 300000,
  "emitidoEm": "2026-05-01",
  "vencimentoEm": "2026-06-04"
}

GET /clinicas/:clinicaId/titulos/:tituloId?referencia=2026-08-03
```

Resposta da consulta traz o título e os encargos na data:

```json
{
  "titulo": { "id": "tit_1", "status": "aberto", "valorOriginal": 300000, "valorPago": 0 },
  "encargos": { "principal": 300000, "multa": 6000, "juros": 6000, "total": 312000, "diasAtraso": 60 }
}
```

```http
POST /clinicas/:clinicaId/titulos/:tituloId/pagamentos
{ "valor": 100000, "pagoEm": "2026-08-25", "meio": "pix" }

POST /clinicas/:clinicaId/titulos/:tituloId/perda
POST /clinicas/:clinicaId/titulos/:tituloId/cancelamento
```

`meio`: `pix` · `boleto` · `cartao` · `dinheiro` · `transferencia`.

### Negociação

```http
GET /clinicas/:clinicaId/titulos/:tituloId/simulacao
      ?primeiroVencimento=2026-09-03&entrada=50000&desconto=0
```

Devolve o valor devido com encargos e todas as opções de parcelamento viáveis.

```http
POST /clinicas/:clinicaId/titulos/:tituloId/acordos
{ "numeroParcelas": 6, "primeiroVencimento": "2026-09-03", "entrada": 50000 }
```

Encerra a origem como `renegociado`, registra a entrada como pagamento dela e
emite um título por parcela.

### Cobrança

```http
GET  /clinicas/:clinicaId/fila?referencia=2026-08-03
POST /clinicas/:clinicaId/titulos/:tituloId/contatos
{ "etapaId": "lembrete-previo", "resultado": "sem_resposta", "observacao": "caixa postal" }

GET  /clinicas/:clinicaId/titulos/:tituloId/historico
```

`resultado`: `enviado` · `falhou` · `respondeu` · `sem_resposta` · `acordo`.

A fila devolve, por título: encargos, prioridade e a próxima ação da régua.
Contato em etapa que exige consentimento, para paciente sem opt-in, responde 409.

### Resultados

```http
GET /clinicas/:clinicaId/indicadores?referencia=2026-08-03
GET /clinicas/:clinicaId/fluxo?meses=3
GET /clinicas/:clinicaId/repasse?competencia=2026-08
```

`indicadores` traz carteira ativa, saldo vencido, inadimplência, recuperação,
atraso médio ponderado, prazo médio e aging por faixa. `fluxo` projeta por
competência com previsto e provável. `repasse` fecha a competência pelo take rate.

## Exemplo completo

```bash
SEED=1 PORT=3000 npm run capital:dev &

CID=$(curl -s localhost:3000/clinicas | python3 -c 'import json,sys; print(json.load(sys.stdin)[0]["id"])')

curl -s "localhost:3000/clinicas/$CID/indicadores"
curl -s "localhost:3000/clinicas/$CID/fila"
curl -s "localhost:3000/clinicas/$CID/fluxo"
```
