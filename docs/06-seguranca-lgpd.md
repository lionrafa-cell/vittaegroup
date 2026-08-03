# Segurança e proteção de dados

A Vittae Capital trata duas categorias sensíveis ao mesmo tempo: **dado
financeiro** (dívida, pagamento) e **dado de saúde** (o título descreve um
procedimento clínico). Dado de saúde é dado pessoal sensível pela LGPD (art. 5º,
II), com regime mais restrito que dado comum.

## Bases legais

| Tratamento | Base legal |
|---|---|
| Cobrança de dívida existente | Execução de contrato (art. 7º, V) e exercício regular de direito (art. 7º, VI) |
| Contato ativo por WhatsApp, SMS e e-mail | Consentimento do titular (art. 7º, I) |
| Descrição do procedimento no título | Consentimento específico ou tutela da saúde (art. 11) |

A distinção importa na prática: **cobrar é lícito sem consentimento; contatar por
canal eletivo, não.** Por isso a régua separa etapas que exigem consentimento das
que não exigem, e o opt-out remove as primeiras imediatamente da fila.

## Princípios aplicados no produto

**Minimização.** O título carrega o mínimo para cobrar. A descrição do
procedimento é útil para o paciente reconhecer a dívida, mas é dado de saúde:
quando a clínica puder enviar uma referência genérica ("tratamento odontológico"),
prefira-a à descrição detalhada.

**Finalidade.** Dado recebido para cobrança não é usado para campanha comercial.
Quando a Vittae Care existir (Fase 4), reaproveitar essa base exigirá nova base
legal — não é decisão técnica.

**Isolamento.** Cada clínica é controladora dos seus dados; a Capital é
operadora. Nenhuma leitura cruza clínicas: `clinicaId` é parâmetro obrigatório e
recurso alheio responde 404, verificado em teste
(`packages/capital/test/http.test.ts`).

**Transparência.** Todo contato de cobrança fica registrado com data, canal,
etapa e resultado. É o que sustenta a defesa da clínica se a cobrança for
questionada, e o que permite ao titular saber o que foi feito com o dado dele.

**Direito do titular.** Consulta, correção e revogação de consentimento precisam
ser atendidas. Hoje o produto expõe a revogação
(`POST /clinicas/:id/pacientes/:id/consentimento`); portabilidade e eliminação
dependem da persistência real (`CAP-11`) e entram junto com ela.

## Limites de cobrança que o código impõe

Além da LGPD, o CDC restringe a *forma* de cobrar (art. 42: sem exposição a
ridículo, sem constrangimento ou ameaça):

| Limite | Onde é aplicado |
|---|---|
| Multa de mora ≤ 2% | `validarPolitica` |
| Juros de mora ≤ 1% a.m., simples | `validarPolitica` |
| Sem contato eletivo sem opt-in | `acoesPendentes`, `registrarContato` |
| Escalonamento gradual, sem salto para medida formal | `REGUA_PADRAO` |

Cobrança é feita ao titular da dívida, nunca a terceiros, e o conteúdo da
mensagem não revela o procedimento a quem não é o paciente — restrição a
respeitar no template de mensagem quando o disparo real for implementado
(`CAP-16`).

## Pendências de segurança técnica

Estado atual: o serviço **não tem autenticação** e guarda dados em memória. É
adequado para desenvolvimento e demonstração, não para carteira real.

Antes do primeiro dado real de paciente:

| # | Item | Estado |
|---|---|---|
| `CAP-12` | Autenticação e autorização por clínica | Pendente — **bloqueante** |
| `CAP-11` | Persistência com dado em repouso criptografado e backup | Pendente — **bloqueante** |
| `CAP-22` | Log de auditoria imutável | Pendente |
| — | TLS obrigatório na borda | Pendente |
| — | Retenção e descarte: prazo definido por categoria | Pendente |
| — | Contrato de operador com cada clínica | Pendente (`CAP-23`) |

Enquanto `CAP-11` e `CAP-12` não estiverem prontos, o serviço só roda em rede
interna com dados sintéticos (`SEED=1`).

## Incidentes

Incidente com risco relevante ao titular exige comunicação à ANPD e aos
titulares afetados em prazo razoável. O procedimento formal — quem decide, quem
comunica, em quanto tempo — precisa existir antes do piloto, junto de `CAP-24`.
