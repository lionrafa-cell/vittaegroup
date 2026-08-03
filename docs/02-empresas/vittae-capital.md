# VITTAE CAPITAL

**Fintech de recuperação de crédito para clínicas.** Prioridade #1 do grupo e
única empresa em execução ativa na Fase 1.

## Problema

Clínica de odontologia, harmonização e estética vende tratamento caro e parcelado
sem estrutura de crédito. O resultado é previsível:

- o tratamento é entregue antes de o pagamento terminar;
- a cobrança compete com a agenda clínica e perde;
- o paciente inadimplente é também um paciente perdido — ninguém quer cobrar
  quem ainda vai voltar para consulta;
- depois de 90 dias a clínica dá o valor como perdido e para de tentar.

O crédito não some: fica parado em planilha. É esse estoque que a Capital
transforma em caixa.

## Proposta

Assumir a carteira vencida da clínica e operar recuperação com método:

1. **Diagnóstico** — carteira classificada por aging, com valor devido calculado
   corretamente (multa e juros dentro do CDC).
2. **Régua** — cadência de contato definida por dia de atraso e canal, com
   consentimento respeitado e trilha de auditoria.
3. **Negociação** — parcelamento simulado na hora, com política de desconto e
   parcela mínima; acordo fechado emite carnê.
4. **Recuperação** — recebimento conciliado, repasse à clínica e relatório.

## Modelo de receita

Take rate sobre o valor **efetivamente recuperado**. A clínica não paga
mensalidade nem paga por promessa: paga sobre dinheiro que entrou. Alinha
incentivo e derruba a barreira de entrada — o custo de tentar é zero para ela.

Faixa inicial de trabalho: 10% a 20%, definida por perfil de carteira (quanto
mais antiga, maior o take rate). Formalização: `CAP-23`.

## Regras que o produto não negocia

| Regra | Fundamento |
|---|---|
| Multa de mora ≤ 2% | CDC, art. 52, §1º |
| Juros de mora ≤ 1% a.m., simples, *pro rata die* | Prática de mora ao consumidor |
| Sem contato eletivo para quem pediu opt-out | LGPD / CDC |
| Todo contato registrado com data, canal e resultado | Defesa em disputa |
| Dinheiro em centavos inteiros | Divergência de repasse é inaceitável |

Essas regras são validadas em código, não em revisão manual — ver
`validarPolitica` e os testes em `packages/capital/test/receivable.test.ts`.

## Estado do produto

Implementado e testado (93 testes):

- aritmética monetária e calendário sem fuso;
- título a receber com ciclo de vida, aging e encargos;
- motor de parcelamento Tabela Price com política de desconto;
- régua de cobrança com consentimento e priorização de fila;
- projeção de fluxo de caixa com curva de recuperação por aging;
- indicadores de carteira e cálculo de repasse;
- API HTTP multi-clínica.

Pendente para o piloto: persistência real, autenticação, Pix, disparo real de
mensagem e onboarding das clínicas — `CAP-11` a `CAP-24` no
[backlog](../../BACKLOG.md).

## Riscos

| Risco | Mitigação |
|---|---|
| Clínica não entrega base de dados limpa | Importação tolerante + diagnóstico antes do contrato |
| Recuperação abaixo do previsto inviabiliza o take rate | Curva de recuperação recalibrada com dados do piloto |
| Contato de cobrança desgasta a relação clínica-paciente | Régua com tom escalonado e opt-out respeitado |
| Exposição regulatória (LGPD, CDC) | Limites em código, trilha de auditoria, política documentada (`VG-08`) |
