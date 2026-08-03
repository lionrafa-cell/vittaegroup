# Prioridade Zero — Runbook de Contenção e Rotação

**Status:** aberto. Bloqueia Fase 2, inversão de autonomia e incorporação do Vittae Core.
**Escopo:** contenção de exposição e rotação de credenciais na VM de produção.
**Regra:** rotacionar **antes** de purgar. Purgar primeiro só destrói a evidência e mantém o acesso do atacante.

Este documento é procedimento, não inventário. **Nenhuma credencial, hostname interno, IP ou token entra
neste arquivo** — nem em qualquer arquivo versionado. O objetivo do runbook é justamente encerrar o hábito
que criou o incidente.

---

## Classe da vulnerabilidade (o que realmente falhou)

O problema não é "um arquivo com senhas". É que a pasta sincronizada do OneDrive foi tratada como local de
armazenamento operacional. Qualquer arquivo colocado ali é replicado para uma conta em nuvem, indexado, e
mantido em **histórico de versões e lixeira** mesmo depois de apagado.

Consequência prática, que muda o plano: **apagar o arquivo não remove as cópias.** A rotação é obrigatória
porque a purga é incompleta por design. Trate toda credencial que já passou por aquela pasta como
comprometida, independentemente de haver evidência de acesso.

---

## Item 0 — Chave da Anthropic embutida nos workflows do n8n

Primeiro por ser o único item com custo financeiro correndo em tempo real, e o mais barato de todos:
rotação em minutos, sem downtime, sem dependência de acesso SSH.

1. Console da Anthropic → revisar o log de uso da chave atual antes de revogar. Procurar picos fora do
   horário de operação da clínica ou volume incompatível com o tráfego do n8n. Isso é a única janela para
   detectar abuso; depois de revogar, o histórico continua, mas a atribuição fica mais difícil.
2. Criar chave nova.
3. No n8n, cadastrar a chave nova como **credencial** (Credentials → Anthropic), não como texto em um nó.
4. Reapontar todos os nós que hoje têm a chave embutida para essa credencial. Buscar por nós HTTP Request
   com header `x-api-key` além dos nós nativos — a chave embutida normalmente está num HTTP Request manual.
5. Revogar a chave antiga no console.
6. Confirmar: rodar um workflow que use o modelo e verificar resposta 200.

> **Por que credencial e não variável de ambiente:** credencial do n8n é referenciada por ID no JSON do
> workflow. Isso significa que exportar/versionar workflows deixa de vazar a chave — pré-requisito para
> resolver o item "sem versionamento git" sem criar um vazamento novo.

---

## Item 1 — Evolution Manager exposto na 8080 sem autenticação

### Armadilha, ler antes de executar

**Regra de firewall (UFW/firewalld) não bloqueia porta publicada por container Docker.** O Docker escreve
direto nas chains `DOCKER`/`DOCKER-USER` do iptables, que são avaliadas antes das regras do UFW. Um
`ufw deny 8080/tcp` vai reportar sucesso e a porta continua aberta para a internet. Já vi esse erro fechar
incidente por engano.

A correção correta é no **binding da publicação**, não no firewall.

### Diagnóstico

```bash
# O que está escutando, e em qual interface
ss -tlnp | grep -E ':(8080|5678|5432)'
# 0.0.0.0:8080 ou :::8080  -> exposto à internet
# 127.0.0.1:8080           -> apenas local

# Qual container publica a porta
docker ps --format 'table {{.Names}}\t{{.Ports}}'
```

Confirmação externa, **de fora da VM** (de outra máquina, não da própria):

```bash
curl -m 5 -o /dev/null -w '%{http_code}\n' http://<IP_PUBLICO>:8080/
```

Qualquer resposta que não seja timeout confirma exposição.

### Correção

No `docker-compose.yml` do Evolution, trocar a publicação:

```yaml
# antes  — escuta em todas as interfaces
ports:
  - "8080:8080"

# depois — escuta apenas em loopback
ports:
  - "127.0.0.1:8080:8080"
```

Aplicar com `docker compose up -d` (recria só o container afetado).

**Não quebra o n8n**, desde que n8n e Evolution estejam na mesma rede Docker e o n8n chame o Evolution pelo
**nome do serviço** (`http://evolution:8080`), não por IP nem por `localhost`. Verificar isso *antes* de
aplicar — é a única forma de a mudança causar interrupção.

### Reforço (independente do binding)

Evolution API tem autenticação nativa por chave. Definir `AUTHENTICATION_API_KEY` no ambiente do container
e passar a exigir o header `apikey` nas chamadas. Binding em loopback e autenticação são camadas
independentes: aplicar as duas. Se o Manager precisar de acesso remoto depois, expor via túnel SSH ou
reverse proxy com autenticação — nunca republicando a porta.

### Convergência com o item de rede do Postgres

O IP interno do Postgres que muda a cada restart e a exposição da 8080 têm a **mesma correção**: uma rede
Docker nomeada. Criar `vittae-net`, colocar Postgres, n8n e Evolution nela, e passar a resolver por nome de
serviço — o DNS interno do Docker torna o IP irrelevante. Uma mudança fecha dois itens do backlog.

```yaml
networks:
  vittae-net:
    name: vittae-net
```

Isso não é arquitetura nova entrando na frente da validação: é remover uma variável não determinística da
infra existente. Fica dentro da lei de governança.

---

## Item 2 — Chave SSH da VM

### Armadilha, ler antes de executar

**Nunca feche a sessão SSH atual durante este procedimento.** Abrir uma segunda sessão para testar a chave
nova é o que separa "rotação" de "perder acesso à VM de produção". Se o teste falhar e a sessão original já
estiver fechada, o caminho de volta é o console de recuperação do provedor.

### Procedimento

1. **Na máquina local**, gerar par novo:
   ```bash
   ssh-keygen -t ed25519 -f ~/.ssh/vittae_vm_ed25519
   ```
   Definir passphrase. Guardar em `~/.ssh`, **jamais** em pasta sincronizada.

2. **Na sessão SSH já aberta**, adicionar a chave pública nova sem remover a antiga:
   ```bash
   cat >> ~/.ssh/authorized_keys   # colar a pubkey, Ctrl-D
   chmod 600 ~/.ssh/authorized_keys
   ```

3. **Em um terminal novo**, testar antes de qualquer remoção:
   ```bash
   ssh -i ~/.ssh/vittae_vm_ed25519 <usuario>@<host>
   ```

4. Só com o passo 3 funcionando: remover a linha da chave antiga de `authorized_keys`.

5. Endurecer o `sshd_config`:
   ```
   PasswordAuthentication no
   PermitRootLogin prohibit-password
   PubkeyAuthentication yes
   ```
   ```bash
   sudo sshd -t && sudo systemctl reload sshd   # -t valida antes; nunca reload sem ele
   ```

6. Auditar o que já entrou:
   ```bash
   sudo last -20
   sudo grep 'Accepted' /var/log/auth.log | tail -50
   ```
   Procurar IPs desconhecidos e horários fora de operação.

---

## Item 3 — n8n: encryption key + token de API

### Armadilha, ler antes de executar

**Rotacionar `N8N_ENCRYPTION_KEY` é destrutivo.** Essa chave criptografa todas as credenciais salvas no
n8n. Trocá-la torna **todas** as credenciais existentes indecifráveis — todos os workflows que dependem
delas param. Isso não é reversível sem a chave antiga.

Antes de trocar, escolher um dos dois caminhos:

**Caminho A — recadastro manual (recomendado se forem poucas credenciais).**
Listar as credenciais na UI, ter em mãos os valores de origem, trocar a chave, recadastrar. Mais lento,
mas nenhum segredo toca o disco em texto plano.

**Caminho B — export/import.** Requer escrever credenciais decifradas em disco:
```bash
docker exec n8n n8n export:credentials --all --decrypted --output=/tmp/cred.json
```
Se usar este caminho: o arquivo é texto plano com **todos** os segredos. Nunca em pasta sincronizada,
apagar imediatamente após o reimport (`shred -u`), e considerar tudo que estava nele como exposto se o
passo de apagar falhar. Caminho A é preferível justamente por não criar esse arquivo.

### Ordem

1. Escolher o caminho e preparar (inventário ou export).
2. Trocar `N8N_ENCRYPTION_KEY` no ambiente do container. Valor novo gerado com
   `openssl rand -hex 32`. Guardar no gerenciador de segredos do Item 5 — não em arquivo.
3. Reiniciar o n8n, recadastrar/reimportar as credenciais.
4. **Separadamente e sem risco:** rotacionar o token de API do n8n (Settings → API) e a senha do owner.
   Essas duas rotações não são destrutivas e podem ser feitas antes das outras, se quiser reduzir a
   janela de exposição enquanto planeja a troca da encryption key.
5. Validar: executar um workflow de cada integração (Evolution, Postgres, Anthropic) e confirmar sucesso.

---

## Item 4 — Token Vercel e senha do dashboard

Sem armadilhas; são as rotações mais simples.

**Vercel:** Account Settings → Tokens → revogar o token exposto → criar novo com **escopo mínimo** (projeto
específico, não conta inteira) e expiração definida. Atualizar onde for consumido (CI, deploy local).
Revisar Deployments em busca de deploys não reconhecidos no período de exposição.

**Dashboard:** trocar a senha. Se o dashboard tem usuário único e senha compartilhada, registrar como
dívida — autenticação por usuário nomeado é pré-requisito para qualquer trilha de auditoria confiável, e
trilha de auditoria é pré-requisito do Policy Engine real. Não resolver agora; registrar.

---

## Item 5 — Gerenciador de segredos, e só então a purga

### Destino dos segredos

Ordem de preferência:

1. **Gerenciador dedicado** (Infisical, Vaultwarden self-hosted, 1Password) — injeta em runtime, tem
   auditoria e rotação. É o alvo final.
2. **Docker secrets / arquivo `.env` fora de qualquer pasta sincronizada**, `chmod 600`, dono não-root
   apenas se necessário, e no `.gitignore`. Aceitável como transição.
3. Pasta sincronizada — **nunca**, para nada, em nenhuma hipótese.

Regra permanente: se o caminho do arquivo contém OneDrive, Dropbox, Google Drive ou iCloud, ele não pode
conter segredo.

### Purga — somente depois de 0 a 4 concluídos

Apagar o arquivo do OneDrive **não basta**. É preciso, nesta ordem:

1. Apagar o arquivo.
2. Esvaziar a **lixeira** do OneDrive (mantém 30 dias por padrão).
3. Limpar o **histórico de versões** do arquivo — cada versão anterior contém os segredos e sobrevive à
   exclusão do arquivo atual.
4. Verificar se o arquivo foi compartilhado por link em algum momento; revogar o link.
5. Verificar cópias locais em máquinas que sincronizavam a pasta.

Se qualquer um desses passos não for possível de completar, isso **não bloqueia nada** — as credenciais já
foram rotacionadas nos itens 0 a 4, que é exatamente o motivo de a rotação vir antes. Registrar o que ficou
e seguir.

---

## Critério de encerramento da Prioridade Zero

- [ ] Chave Anthropic rotacionada, log de uso revisado, nenhuma chave embutida em nó de workflow
- [ ] 8080 respondendo apenas em loopback, confirmado por teste externo
- [ ] `AUTHENTICATION_API_KEY` ativa no Evolution
- [ ] Rede Docker nomeada, serviços resolvendo por nome (fecha também o item do IP do Postgres)
- [ ] Chave SSH nova em uso, antiga removida, `PasswordAuthentication no`, log de acesso auditado
- [ ] `N8N_ENCRYPTION_KEY` rotacionada e todas as credenciais funcionando
- [ ] Token de API do n8n e senha do owner rotacionados
- [ ] Token Vercel revogado e recriado com escopo mínimo; deploys revisados
- [ ] Senha do dashboard trocada
- [ ] Segredos migrados para destino não sincronizado
- [ ] Arquivo, lixeira e histórico de versões purgados no OneDrive

---

## Portão seguinte — não abrir antes de fechar o acima

Único portão desbloqueado depois da Prioridade Zero: **teste "Oi" E2E**.

"Oi" real via webhook → confirmar **4 linhas com o mesmo `trace_id`**: entrada, decisões, saída, resposta
do webhook. Esse teste é o que produz a primeira evidência de operação real — e, pela lei de governança,
nenhuma abstração nova entra antes dela. Em particular: inversão de autonomia, cirurgia de separação
motor/clínica e Policy Engine real permanecem congelados até o teste passar e o diagnóstico da VM ter
veredito.
