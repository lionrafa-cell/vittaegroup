# Glossário

Termos de domínio usados no código e nos documentos. O código é escrito em
português no domínio de negócio para eliminar tradução mental entre a conversa
com a clínica e o que está implementado.

## Crédito e cobrança

**Título (a receber, `Receivable`)** — obrigação de pagamento de um paciente
com a clínica. Unidade central da carteira.

**Valor de face / valor original** — quanto o título vale sem encargos.

**Saldo** — parte do principal ainda não paga.

**Encargos** — multa e juros que incidem sobre o saldo vencido.

**Multa de mora** — penalidade única por atraso. Teto legal de 2% (CDC, art. 52,
§1º).

**Juros de mora** — remuneração pelo tempo de atraso. 1% ao mês, simples,
calculados *pro rata die* (proporcional aos dias).

**Pro rata die** — proporcional ao número de dias corridos. 15 dias de atraso a
1% a.m. custam 0,5%.

**Carência** — dias de tolerância antes de qualquer encargo incidir.

**Aging** — classificação do título pelo tempo de atraso. Faixas usadas:
`a_vencer`, `d1_a_d15`, `d16_a_d30`, `d31_a_d60`, `d61_a_d90`, `acima_d90`.

**Inadimplência** — fração da carteira ativa que está vencida.

**Taxa de recuperação** — quanto do emitido efetivamente voltou como caixa.

**Baixa / perda (`perdido`)** — reconhecimento de que o título não será
recuperado. Sai da carteira ativa, permanece na base emitida.

**Cancelamento (`cancelado`)** — o título nunca foi devido (erro de lançamento,
procedimento não realizado). Sai de todas as bases.

**Negativação** — inclusão do devedor em cadastro restritivo. Última etapa da
régua.

## Negociação

**Acordo** — renegociação de um título vencido. Encerra a origem como
`renegociado` e emite um título por parcela.

**Entrada** — valor pago no ato do acordo, registrado como pagamento do título de
origem.

**Tabela Price** — sistema de amortização com parcelas iguais.
`PMT = PV · i / (1 − (1 + i)^−n)`. Supõe pagamento ao fim de cada período: mesmo
um plano de 1x carrega um período de juros.

**Parcela mínima** — piso de valor por parcela. Evita carnê cujo custo de
cobrança supera o valor recuperado.

**Take rate** — percentual retido pela Capital sobre o valor recuperado.

**Repasse** — valor devolvido à clínica após a retenção do take rate.

## Cobrança operacional

**Régua** — sequência declarativa de etapas de contato ancoradas no vencimento.

**Etapa** — um contato: dia relativo ao vencimento, canal, objetivo e se exige
consentimento.

**Consentimento / opt-in** — autorização do paciente para contato ativo. Sem ele,
apenas etapas não eletivas rodam.

**Opt-out** — revogação do consentimento. Remove imediatamente as etapas eletivas
da fila.

**Fila de cobrança** — títulos ativos com etapa vencida, ordenados por prioridade.

**Prioridade** — combinação de saldo e tempo de atraso, com decaimento após 90
dias.

## Financeiro

**Competência** — mês de referência (`YYYY-MM`). Chave de agregação do fluxo.

**Previsto** — soma nominal esperada num período.

**Provável** — previsto ponderado pela curva de recuperação da faixa de aging.

**Curva de recuperação** — probabilidade de recebimento por faixa de aging.
Valores iniciais conservadores, a recalibrar com a carteira do piloto.

**DSO / prazo médio de recebimento** — dias médios entre emissão e vencimento dos
títulos liquidados.

**Conciliação** — casamento entre extrato bancário e baixa de título.

## Estrutura do grupo

**Holding** — empresa que detém participação nas demais. Fase 7.

**Portfólio** — conjunto das empresas independentes sob a marca VITTAE.

**Independência antes da integração** — princípio fundamental: cada empresa se
sustenta sozinha antes de depender de outra.
