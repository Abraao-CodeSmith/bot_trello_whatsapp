# Bot WhatsApp + Trello

Bot automatizado que integra grupos do WhatsApp com quadros do Trello, criando cartões automaticamente a partir de mensagens e enviando notificações de atualizações de volta aos grupos.

## Funcionalidades

- 📱 Escuta mensagens de grupos específicos no WhatsApp
- 📋 Cria cartões no Trello automaticamente com base em padrões de mensagem
- 🔔 Envia notificações ao WhatsApp quando cartões são movidos, comentados ou concluídos
- 📧 Monitora conta Gmail e encaminha e-mails não lidos para grupo WhatsApp
- 🔄 Sincroniza atividades perdidas durante quedas do sistema
- 📎 Anexa arquivos enviados no WhatsApp aos cartões correspondentes
- 🗓️ Interpreta datas em português (hoje, amanhã, dias da semana, DD/MM)

## Requisitos

- Node.js 16+
- Conta Trello com API Key e Token
- Conta Gmail com OAuth2 configurado
- ngrok instalado (para receber webhooks do Trello)

## Instalação

```bash
# Clone o repositório
git clone https://github.com/Abraao-CodeSmith/bot_trello_whatsapp.git
cd <nome-do-projeto>

# Instale as dependências
npm install
```

## Configuração

### 1. Variáveis de Ambiente

Crie um arquivo `.env` na raiz do projeto com as seguintes variáveis:

```env
# Trello
TRELLO_KEY=sua_api_key_do_trello
TRELLO_TOKEN=seu_token_do_trello
TRELLO_BOARD_ID=id_do_quadro_trello

# Servidor
PORT=3000

# Gmail
GMAIL_CLIENT_ID=seu_client_id_oauth2
GMAIL_CLIENT_SECRET=seu_client_secret_oauth2
GMAIL_REFRESH_TOKEN=seu_refresh_token
GMAIL_MONITORED_EMAIL=email@monitorado.com
GMAIL_ALERT_GROUP=120363423653055791@g.us

# Membros especiais do Trello
MEMBRO_LASER=id_do_membro_laser
MEMBRO_SILK=id_do_membro_silk

# Membros padrão globais (opcional - aplicados a TODOS os cartões)
# Formato: JSON array de IDs de membros do Trello
# Exemplo: ["5f9a1b2c3d4e5f6g7h8i9j0k","1a2b3c4d5e6f7g8h9i0j1k2l"]
MEMBROS_PADRAO_GLOBAL=["id_membro_1","id_membro_2"]

# Configuração de grupos (JSON)
GRUPOS_CONFIG={"120363423653055791@g.us":{"nomeIdentificador":"PEDIDOS ANDRESSA","idListaTrello":"id_da_lista","membrosPadrao":[],"idMembroMonitorado":"id_do_membro"}}

# Ambiente
NODE_ENV=development
```

### 2. Obter Credenciais do Trello

1. Acesse https://trello.com/app-key
2. Copie sua **API Key** para `TRELLO_KEY`
3. Clique em "Token" e autorize o acesso
4. Copie o **Token** para `TRELLO_TOKEN`
5. Abra seu quadro no Trello e copie o ID da URL:
   - URL: `https://trello.com/b/ABC123/nome-do-quadro`
   - ID: `ABC123` → `TRELLO_BOARD_ID`

### 3. Obter Credenciais do Gmail

1. Acesse o [Google Cloud Console](https://console.cloud.google.com/)
2. Crie um projeto ou selecione um existente
3. Ative a **Gmail API**
4. Crie credenciais OAuth 2.0:
   - Tipo: Aplicativo de desktop
   - Copie `Client ID` e `Client Secret`
5. Execute o script auxiliar para obter o refresh token:

```bash
node scripts/get-refresh-token.js
```

6. Siga as instruções no terminal para autorizar e copie o `refresh_token`

### 4. Configurar Grupos do WhatsApp

O `GRUPOS_CONFIG` é um JSON que mapeia IDs de grupos WhatsApp para configurações do Trello. Você pode configurar **múltiplos grupos**, cada um com sua própria lista e membros:

```json
{
  "120363423653055791@g.us": {
    "nomeIdentificador": "PEDIDOS ANDRESSA",
    "idListaTrello": "id_da_lista_no_trello",
    "membrosPadrao": ["id_membro_1", "id_membro_2"],
    "idMembroMonitorado": "id_do_membro_andressa"
  },
  "120363423653055792@g.us": {
    "nomeIdentificador": "PEDIDOS MARIA",
    "idListaTrello": "id_da_lista_2_no_trello",
    "membrosPadrao": ["id_membro_3"],
    "idMembroMonitorado": "id_do_membro_maria"
  },
  "120363423653055793@g.us": {
    "nomeIdentificador": "PEDIDOS JOÃO",
    "idListaTrello": "id_da_lista_3_no_trello",
    "membrosPadrao": [],
    "idMembroMonitorado": "id_do_membro_joao"
  }
}
```

**Campos:**
- `nomeIdentificador`: Nome descritivo do grupo (para logs)
- `idListaTrello`: ID da lista no Trello onde os cartões serão criados
- `membrosPadrao`: Array de IDs de membros específicos deste grupo (além dos membros globais)
- `idMembroMonitorado`: ID do membro do Trello usado para identificar qual grupo deve receber notificações

**Membros nos cartões:**
Os cartões criados terão a seguinte combinação de membros:
1. Membros de `MEMBROS_PADRAO_GLOBAL` (se definido) - aplicados a TODOS os cartões
2. Membros de `membrosPadrao` do grupo específico
3. `MEMBRO_LASER` (se a mensagem contiver "laser" ou "gravação")
4. `MEMBRO_SILK` (se a mensagem contiver "silk" ou "serigrafia")

**Exemplo prático:**
```env
# Estes 2 membros serão adicionados a TODOS os cartões de TODOS os grupos
MEMBROS_PADRAO_GLOBAL=["5f9a1b2c3d4e5f6g7h8i9j0k","1a2b3c4d5e6f7g8h9i0j1k2l"]

# Este grupo terá: membros globais + membro_especifico_andressa
GRUPOS_CONFIG={"120363423653055791@g.us":{"nomeIdentificador":"PEDIDOS ANDRESSA","idListaTrello":"lista_1","membrosPadrao":["membro_especifico_andressa"],"idMembroMonitorado":"id_andressa"}}
```

**Como obter o ID do grupo:**

```bash
# Execute o script auxiliar
node scripts/listar-grupos.js

# Escaneie o QR code e aguarde
# O script listará todos os grupos com seus IDs
```

**Como obter IDs de listas e membros do Trello:**

Use a API do Trello ou ferramentas como Postman:

```bash
# Listar listas do quadro
curl "https://api.trello.com/1/boards/BOARD_ID/lists?key=KEY&token=TOKEN"

# Listar membros do quadro
curl "https://api.trello.com/1/boards/BOARD_ID/members?key=KEY&token=TOKEN"
```

## Uso

### Iniciar o Bot

```bash
npm start
```

Na primeira execução, um QR code será exibido no terminal. Escaneie com o WhatsApp para autenticar.

### Criar Cartões no Trello

Envie uma mensagem no grupo monitorado seguindo o padrão:

```
👤 Cliente: João Silva
⏰ Entrega: amanhã às 14h
Descrição do pedido aqui
```

O bot criará automaticamente um cartão no Trello com:
- Nome: "João Silva"
- Data de entrega: calculada a partir de "amanhã às 14h"
- Descrição: texto completo da mensagem

### Adicionar Membros Especiais

Inclua palavras-chave na mensagem para adicionar membros automaticamente:

- `laser` ou `gravação` → adiciona membro laser
- `silk` ou `serigrafia` → adiciona membro silk

Exemplo:
```
👤 Cliente: Maria Santos
⏰ Para: sexta-feira
Caneca com gravação laser
```

### Anexar Arquivos

Após criar um cartão, você pode enviar imagens/documentos no grupo. O bot anexará automaticamente ao último cartão criado por você.

Para encerrar a sessão e parar de anexar arquivos, envie:
```
x
```

### Formatos de Data Suportados

- `hoje` ou `hj`
- `amanhã` ou `amanha`
- Dias da semana: `segunda`, `terça`, `quarta`, `quinta`, `sexta`, `sábado`, `domingo`
- Formato numérico: `25/12`, `25.12`
- Com horário: `amanhã às 14h`, `25/12 15:30`, `sexta 18h`

Se nenhuma data for especificada, o bot usa a data atual às 18:00.

## Notificações Automáticas

O bot envia notificações ao grupo quando:

- 🚚 Cartão é movido entre listas
- ⏰ Data de entrega é alterada
- ✅ Cartão é marcado como concluído
- 💬 Alguém comenta no cartão

Exemplo de notificação:
```
🚚 Pedido *João Silva* movido de *A Fazer* para *Em Andamento* por Maria
```

## Monitoramento de E-mails

O bot verifica e-mails não lidos a cada 15 minutos e encaminha para o grupo configurado em `GMAIL_ALERT_GROUP`:

```
📧 Novo e-mail de: contato@empresa.com
📅 Data: 15/04/2026 10:30
📌 Assunto: Orçamento urgente
---
Prévia do corpo do e-mail (máximo 300 caracteres)...
```

## Endpoints de Diagnóstico

Com o bot em execução, acesse:

- `http://localhost:3000/health` → Status do sistema (JSON)
- `http://localhost:3000/diagnostico-webhooks` → Lista de webhooks registrados (HTML)
- `http://localhost:3000/reconfigurar-webhook-manual` → Remove webhooks antigos (HTML)

## Estrutura do Projeto

```
.
├── src/
│   └── app.js                    # Ponto de entrada
├── config/
│   └── index.js                  # Carregamento de variáveis de ambiente
├── handlers/
│   └── messageHandler.js         # Eventos do WhatsApp
├── services/
│   ├── cardService.js            # Lógica de criação de cartões
│   ├── notificationService.js    # Envio de notificações
│   └── emailService.js           # Monitoramento de e-mails
├── integrations/
│   ├── whatsapp/
│   │   └── client.js             # Cliente WhatsApp
│   └── trello/
│       └── trelloClient.js       # Cliente Trello
├── webhooks/
│   └── webhookServer.js          # Servidor Express
├── utils/
│   ├── db.js                     # Persistência JSON
│   ├── logger.js                 # Logs estruturados
│   └── dateParser.js             # Parser de datas
├── tests/
│   ├── unit/                     # Testes unitários
│   └── property/                 # Testes de propriedade
├── .env                          # Variáveis de ambiente (não versionado)
├── .env.example                  # Exemplo de configuração
├── package.json
└── README.md
```

## Testes

```bash
# Executar todos os testes
npm test

# Executar apenas testes unitários
npm run test:unit

# Executar apenas testes de propriedade
npm run test:property

# Executar com cobertura
npm run test:coverage
```

## Logs

Em desenvolvimento, os logs são formatados para leitura humana:

```
[2026-04-15T10:30:00.000Z] INFO: Bot inicializado com sucesso
[2026-04-15T10:30:15.000Z] INFO: Cartão criado: João Silva
[2026-04-15T10:30:20.000Z] WARN: Webhook já configurado, pulando
```

Em produção (`NODE_ENV=production`), os logs são emitidos em JSON:

```json
{"level":"info","time":"2026-04-15T10:30:00.000Z","msg":"Bot inicializado com sucesso"}
```

## Troubleshooting

### QR Code não aparece

- Verifique se a pasta `.wwebjs_auth` não está corrompida
- Delete a pasta e reinicie o bot para gerar nova sessão

### Webhooks não funcionam

- Certifique-se de que o ngrok está instalado: `ngrok version`
- Verifique se a porta configurada está livre
- Acesse `/diagnostico-webhooks` para ver webhooks registrados
- Use `/reconfigurar-webhook-manual` para limpar e recriar

### Cartões não são criados

- Verifique se a mensagem contém o padrão `👤 Cliente:`
- Confirme que o grupo está configurado em `GRUPOS_CONFIG`
- Verifique os logs para erros de API do Trello

### E-mails não são encaminhados

- Confirme que o refresh token está válido
- Verifique se o e-mail monitorado está correto
- Revise as permissões da API Gmail no Google Cloud Console

## Segurança

- ⚠️ Nunca commite o arquivo `.env` no repositório
- 🔒 Mantenha suas credenciais do Trello e Gmail seguras
- 🔐 Use variáveis de ambiente em produção (não arquivos .env)
- 🛡️ Restrinja o acesso à API do Trello apenas aos escopos necessários

## Contribuindo

1. Fork o projeto
2. Crie uma branch para sua feature (`git checkout -b feature/nova-funcionalidade`)
3. Commit suas mudanças (`git commit -m 'Adiciona nova funcionalidade'`)
4. Push para a branch (`git push origin feature/nova-funcionalidade`)
5. Abra um Pull Request

## Licença

Este projeto está sob a licença MIT. Veja o arquivo `LICENSE` para mais detalhes.

## Suporte

Para reportar bugs ou solicitar funcionalidades, abra uma issue no repositório.
