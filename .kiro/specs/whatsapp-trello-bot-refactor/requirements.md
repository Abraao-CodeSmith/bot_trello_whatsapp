# Documento de Requisitos

## Introdução

Refatoração do bot WhatsApp + Trello atualmente implementado como um único arquivo monolítico (`bot_trello.js`) com ~500 linhas. O objetivo é reorganizar o código em módulos bem definidos, eliminar credenciais hardcoded, padronizar o tratamento de erros e logs, e separar responsabilidades sem alterar o comportamento funcional existente.

O sistema escuta mensagens de grupos específicos no WhatsApp, cria cartões no Trello com base nessas mensagens, recebe atualizações do Trello via webhook e envia notificações de volta para os grupos. Adicionalmente, monitora uma conta Gmail e encaminha e-mails não lidos para um grupo WhatsApp.

---

## Glossário

- **Bot**: O sistema Node.js como um todo, responsável por orquestrar todas as integrações.
- **WhatsApp_Client**: Módulo responsável pela inicialização e comunicação com a API do WhatsApp via `whatsapp-web.js`.
- **Message_Handler**: Módulo responsável por receber eventos de mensagem do WhatsApp e delegar ao serviço correto.
- **Trello_Client**: Módulo responsável por todas as chamadas HTTP à API do Trello.
- **Webhook_Server**: Servidor Express responsável por receber eventos do Trello via HTTP.
- **Card_Service**: Serviço responsável pela lógica de criação e ordenação de cartões no Trello.
- **Notification_Service**: Serviço responsável por enviar mensagens de notificação para grupos do WhatsApp.
- **Email_Service**: Serviço responsável por monitorar e-mails não lidos e encaminhá-los ao WhatsApp.
- **Config**: Módulo que carrega e expõe todas as variáveis de ambiente e configurações do sistema.
- **DB**: Módulo utilitário responsável pela leitura e escrita dos arquivos JSON de persistência (`processados.json`, `emails_processados.json`).
- **Logger**: Módulo utilitário responsável por emitir logs estruturados.
- **Sessao_Ativa**: Estado em memória que associa um autor a um cartão Trello recém-criado, permitindo anexar arquivos subsequentes ao mesmo cartão.

---

## Requisitos

### Requisito 1: Configuração via Variáveis de Ambiente

**User Story:** Como operador do sistema, quero que todas as credenciais e IDs sejam carregados de variáveis de ambiente, para que não haja segredos expostos no código-fonte.

#### Critérios de Aceitação

1. THE **Config** SHALL carregar as seguintes variáveis obrigatórias do arquivo `.env` via `dotenv`: `TRELLO_KEY`, `TRELLO_TOKEN`, `TRELLO_BOARD_ID`, `PORT`, `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REFRESH_TOKEN`, `GMAIL_MONITORED_EMAIL`, `GMAIL_ALERT_GROUP`.
2. THE **Config** SHALL carregar a configuração de grupos do WhatsApp a partir de uma variável de ambiente `GRUPOS_CONFIG` no formato JSON.
3. THE **Config** SHALL carregar a variável opcional `MEMBROS_PADRAO_GLOBAL` como JSON array de IDs de membros que serão adicionados a todos os cartões de todos os grupos.
4. IF uma variável de ambiente obrigatória estiver ausente ao iniciar, THEN THE **Bot** SHALL registrar um erro descritivo via **Logger** e encerrar o processo com código de saída 1.
5. THE **Config** SHALL exportar um objeto único e imutável com todos os valores carregados, acessível pelos demais módulos.
6. WHEN criando um cartão, THE **Card_Service** SHALL adicionar os membros de `MEMBROS_PADRAO_GLOBAL` (se definido) combinados com os `membrosPadrao` específicos do grupo.

---

### Requisito 2: Modularização da Estrutura de Arquivos

**User Story:** Como desenvolvedor, quero que o código esteja organizado em módulos com responsabilidades únicas, para que seja fácil localizar, entender e modificar cada parte do sistema.

#### Critérios de Aceitação

1. THE **Bot** SHALL organizar o código-fonte na seguinte estrutura de diretórios:
   - `src/app.js` — ponto de entrada e orquestração da inicialização
   - `config/index.js` — carregamento de variáveis de ambiente
   - `handlers/messageHandler.js` — recebimento de eventos do WhatsApp
   - `services/cardService.js` — lógica de criação e ordenação de cartões
   - `services/notificationService.js` — envio de notificações ao WhatsApp
   - `services/emailService.js` — monitoramento e encaminhamento de e-mails
   - `integrations/whatsapp/client.js` — inicialização do WhatsApp_Client
   - `integrations/trello/trelloClient.js` — chamadas HTTP à API do Trello
   - `webhooks/webhookServer.js` — servidor Express e rotas
   - `utils/db.js` — persistência em JSON
   - `utils/logger.js` — logs estruturados
   - `utils/dateParser.js` — extração e parsing de datas
2. THE **Message_Handler** SHALL conter apenas o código de recebimento de eventos e delegação, sem lógica de negócio.
3. THE **Card_Service** SHALL conter toda a lógica de criação de cartões, detecção de membros especiais (laser/silk) e ordenação de listas.
4. THE **Trello_Client** SHALL ser o único módulo a realizar chamadas HTTP à API do Trello.

---

### Requisito 3: Inicialização e Orquestração

**User Story:** Como desenvolvedor, quero que o ponto de entrada do sistema orquestre a inicialização de todos os módulos em ordem correta, para que o bot inicie de forma previsível e sem condições de corrida.

#### Critérios de Aceitação

1. WHEN o processo Node.js iniciar, THE **Bot** SHALL executar a inicialização na seguinte ordem: carregar **Config**, inicializar **Logger**, inicializar **DB**, inicializar **WhatsApp_Client**, inicializar **Webhook_Server**.
2. WHEN o **WhatsApp_Client** emitir o evento `ready`, THE **Bot** SHALL executar em sequência: configurar o webhook no Trello, sincronizar atividades perdidas, verificar mensagens antigas e iniciar o monitoramento de e-mails.
3. IF qualquer etapa da inicialização lançar uma exceção não tratada, THEN THE **Bot** SHALL registrar o erro via **Logger** e encerrar o processo com código de saída 1.

---

### Requisito 4: Processamento de Mensagens do WhatsApp

**User Story:** Como usuário do grupo WhatsApp, quero que o bot crie cartões no Trello automaticamente quando envio uma mensagem com o padrão correto, para que meus pedidos sejam registrados sem intervenção manual.

#### Critérios de Aceitação

1. WHEN uma mensagem contendo o texto `👤 Cliente` for recebida em um grupo monitorado, THE **Message_Handler** SHALL delegar ao **Card_Service** a criação de um cartão no Trello.
2. THE **Card_Service** SHALL extrair o nome do cartão do padrão `👤 Cliente: <nome>` presente no corpo da mensagem.
3. THE **Card_Service** SHALL extrair a data de entrega do padrão `⏰ Entrega: <data>` ou `⏰ Para: <data>` via **dateParser**.
4. WHEN o corpo da mensagem contiver os termos `laser` ou `gravação`, THE **Card_Service** SHALL adicionar o membro laser ao cartão.
5. WHEN o corpo da mensagem contiver os termos `silk` ou `serigrafia`, THE **Card_Service** SHALL adicionar o membro silk ao cartão.
6. WHEN um cartão for criado com sucesso, THE **Card_Service** SHALL registrar o ID da mensagem no **DB** para evitar reprocessamento.
7. WHEN uma mensagem de mídia for recebida de um autor com **Sessao_Ativa**, THE **Card_Service** SHALL anexar o arquivo ao cartão associado via **Trello_Client**.
8. WHEN uma mensagem contendo apenas caracteres `x` ou `X` for recebida de um autor com **Sessao_Ativa**, THE **Card_Service** SHALL encerrar a sessão ativa daquele autor e acionar a ordenação da lista.
9. IF a criação do cartão falhar, THEN THE **Card_Service** SHALL registrar o erro via **Logger** sem encerrar o processo.

---

### Requisito 5: Parsing de Datas

**User Story:** Como usuário, quero que o bot interprete corretamente expressões de data em português, para que os cartões tenham a data de entrega correta.

#### Critérios de Aceitação

1. WHEN o **dateParser** receber a expressão `hoje` ou `hj`, THE **dateParser** SHALL retornar a data atual.
2. WHEN o **dateParser** receber a expressão `amanhã` ou `amanha`, THE **dateParser** SHALL retornar a data do dia seguinte.
3. WHEN o **dateParser** receber um nome de dia da semana em português (ex: `segunda`, `terça`, `quarta`, `quinta`, `sexta`, `sábado`, `domingo`), THE **dateParser** SHALL retornar a próxima ocorrência daquele dia.
4. WHEN o **dateParser** receber uma data no formato `DD/MM` ou `DD.MM`, THE **dateParser** SHALL retornar a data correspondente no ano corrente, ou no ano seguinte se a data já tiver passado.
5. WHEN o **dateParser** receber um horário no formato `HH:MM` ou `HHhMM`, THE **dateParser** SHALL aplicar esse horário à data calculada.
6. IF nenhuma expressão de data for encontrada na mensagem, THEN THE **dateParser** SHALL retornar a data atual com horário 18:00.
7. FOR ALL expressões de data válidas, THE **dateParser** SHALL retornar uma string no formato ISO 8601.

---

### Requisito 6: Recebimento e Processamento de Webhooks do Trello

**User Story:** Como usuário do grupo WhatsApp, quero receber notificações automáticas quando um pedido for movido, comentado ou concluído no Trello, para que eu acompanhe o status em tempo real.

#### Critérios de Aceitação

1. WHEN o **Webhook_Server** receber uma requisição `POST /webhook` com uma ação do Trello, THE **Webhook_Server** SHALL delegar o processamento ao **Notification_Service** e responder com HTTP 200.
2. WHEN o **Notification_Service** processar uma ação do tipo `updateCard` com mudança de lista, THE **Notification_Service** SHALL enviar ao grupo correspondente a mensagem: `🚚 Pedido *<nome>* movido de *<lista_anterior>* para *<lista_nova>* por <membro>`.
3. WHEN o **Notification_Service** processar uma ação do tipo `updateCard` com mudança de data de entrega, THE **Notification_Service** SHALL enviar ao grupo correspondente a mensagem: `⏰ Pedido *<nome>* - data de entrega alterada para *<nova_data>* por <membro>`.
4. WHEN o **Notification_Service** processar uma ação do tipo `updateCard` com fechamento do cartão, THE **Notification_Service** SHALL enviar ao grupo correspondente a mensagem: `✅ Pedido *<nome>* marcado como concluído por <membro>`.
5. WHEN o **Notification_Service** processar uma ação do tipo `commentCard`, THE **Notification_Service** SHALL enviar ao grupo correspondente a mensagem: `💬 Pedido *<nome>*, *<membro>* comentou: <texto>`.
6. THE **Notification_Service** SHALL identificar o grupo de destino verificando se o membro monitorado do grupo está presente nos membros do cartão.
7. WHEN o **Webhook_Server** receber uma requisição `HEAD /webhook`, THE **Webhook_Server** SHALL responder com HTTP 200 sem corpo.
8. IF o processamento do webhook lançar uma exceção, THEN THE **Webhook_Server** SHALL registrar o erro via **Logger** e ainda assim responder com HTTP 200 para evitar reenvios do Trello.

---

### Requisito 7: Configuração Automática do Webhook no Trello

**User Story:** Como operador, quero que o bot configure automaticamente o webhook no Trello ao iniciar, para que não seja necessária intervenção manual após cada reinicialização.

#### Critérios de Aceitação

1. WHEN o bot iniciar e o **WhatsApp_Client** estiver pronto, THE **Card_Service** SHALL verificar se já existe um webhook registrado no Trello para o quadro configurado.
2. IF nenhum webhook existir, THEN THE **Card_Service** SHALL criar um novo webhook apontando para `<url_publica>/webhook`.
3. IF um webhook existir com URL diferente da atual, THEN THE **Card_Service** SHALL remover o webhook antigo e criar um novo com a URL correta.
4. THE **Bot** SHALL obter a URL pública via ngrok, iniciando-o programaticamente na porta configurada.
5. IF o ngrok não puder ser iniciado, THEN THE **Bot** SHALL tentar detectar um túnel ngrok já em execução consultando `http://localhost:4040/api/tunnels`.
6. IF nenhum túnel ngrok for detectado, THEN THE **Bot** SHALL registrar um aviso via **Logger** indicando que webhooks não funcionarão.

---

### Requisito 8: Sincronização Pós-Queda

**User Story:** Como operador, quero que o bot recupere ações do Trello ocorridas durante uma queda, para que nenhuma notificação seja perdida.

#### Critérios de Aceitação

1. WHEN o **WhatsApp_Client** emitir o evento `ready`, THE **Card_Service** SHALL buscar as ações do quadro Trello das últimas 2 horas via **Trello_Client**.
2. THE **Card_Service** SHALL processar apenas as ações cujos IDs não estejam registrados no **DB**.
3. WHEN uma ação de sincronização gerar uma notificação, THE **Notification_Service** SHALL prefixar a mensagem com `[SINC] `.
4. WHEN a sincronização for concluída, THE **Card_Service** SHALL registrar todos os IDs processados no **DB**.

---

### Requisito 9: Verificação de Mensagens Antigas

**User Story:** Como operador, quero que o bot verifique mensagens recentes dos grupos ao iniciar, para que pedidos enviados enquanto o bot estava offline sejam processados.

#### Critérios de Aceitação

1. WHEN o **WhatsApp_Client** emitir o evento `ready`, THE **Message_Handler** SHALL buscar as últimas 50 mensagens de cada grupo monitorado.
2. THE **Message_Handler** SHALL processar cada mensagem encontrada através do fluxo normal de processamento.
3. THE **Message_Handler** SHALL ignorar mensagens cujos IDs já estejam registrados no **DB**.

---

### Requisito 10: Monitoramento de E-mails

**User Story:** Como operador, quero que o bot monitore uma conta Gmail e encaminhe e-mails não lidos para um grupo WhatsApp, para que alertas por e-mail sejam visíveis no WhatsApp.

#### Critérios de Aceitação

1. WHEN o **WhatsApp_Client** emitir o evento `ready`, THE **Email_Service** SHALL iniciar um intervalo de verificação de 15 minutos.
2. WHEN o **Email_Service** verificar e-mails, THE **Email_Service** SHALL buscar mensagens não lidas do endereço configurado em `GMAIL_MONITORED_EMAIL`.
3. WHEN um e-mail não processado for encontrado, THE **Email_Service** SHALL enviar ao grupo configurado em `GMAIL_ALERT_GROUP` uma mensagem formatada contendo: remetente, data, assunto e prévia do corpo (máximo 300 caracteres).
4. WHEN um e-mail for encaminhado com sucesso, THE **Email_Service** SHALL marcar o e-mail como lido na conta Gmail e registrar o ID no **DB**.
5. IF o envio da mensagem WhatsApp falhar, THEN THE **Email_Service** SHALL registrar o erro via **Logger** sem marcar o e-mail como lido.
6. IF a verificação de e-mails lançar uma exceção, THEN THE **Email_Service** SHALL registrar o erro via **Logger** sem interromper o intervalo de verificação.

---

### Requisito 11: Persistência de Dados

**User Story:** Como operador, quero que o bot persista os IDs de mensagens e ações já processadas, para que não haja duplicação de cartões ou notificações após reinicializações.

#### Critérios de Aceitação

1. THE **DB** SHALL ler e escrever dados em dois arquivos JSON: `processados.json` (mensagens WhatsApp e ações Trello) e `emails_processados.json` (IDs de e-mails).
2. IF os arquivos de persistência não existirem ao iniciar, THEN THE **DB** SHALL criá-los com estrutura vazia válida.
3. WHEN o **DB** receber uma operação de escrita, THE **DB** SHALL serializar os dados com indentação de 2 espaços.
4. THE **DB** SHALL exportar funções síncronas para leitura e escrita, garantindo consistência dentro de um único processo Node.js.

---

### Requisito 12: Logs Estruturados

**User Story:** Como operador, quero que o bot emita logs com nível e contexto, para que seja fácil diagnosticar problemas em produção.

#### Critérios de Aceitação

1. THE **Logger** SHALL suportar os níveis: `info`, `warn`, `error`, `debug`.
2. WHEN o **Logger** emitir uma mensagem, THE **Logger** SHALL incluir o timestamp no formato ISO 8601.
3. THE **Logger** SHALL ser baseado na biblioteca `pino`, já presente nas dependências do projeto.
4. WHEN o ambiente for `production`, THE **Logger** SHALL emitir logs em formato JSON. WHEN o ambiente for diferente de `production`, THE **Logger** SHALL emitir logs em formato legível para humanos.

---

### Requisito 13: Tratamento de Erros e Rate Limiting da API Trello

**User Story:** Como operador, quero que o bot lide com erros da API do Trello de forma resiliente, para que falhas temporárias não interrompam o funcionamento do sistema.

#### Critérios de Aceitação

1. WHEN o **Trello_Client** receber uma resposta HTTP 429 (rate limit), THE **Trello_Client** SHALL aguardar 10 segundos e tentar novamente, por até 3 tentativas.
2. IF todas as tentativas falharem, THEN THE **Trello_Client** SHALL lançar o erro para o serviço chamador.
3. THE **Trello_Client** SHALL centralizar a construção de URLs da API do Trello, incluindo `key` e `token` como parâmetros de query.
4. IF uma chamada à API do Trello retornar erro HTTP 4xx (exceto 429), THEN THE **Trello_Client** SHALL lançar o erro imediatamente sem retentativas.

---

### Requisito 14: Endpoints de Diagnóstico e Administração

**User Story:** Como operador, quero acessar endpoints HTTP para verificar o status do bot e reconfigurar webhooks, para que eu possa diagnosticar problemas sem reiniciar o processo.

#### Critérios de Aceitação

1. THE **Webhook_Server** SHALL expor o endpoint `GET /health` retornando JSON com: `status`, `timestamp`, `webhooksProcessados`, `mensagensProcessadas`, `emailsProcessados` e `uptime`.
2. THE **Webhook_Server** SHALL expor o endpoint `GET /diagnostico-webhooks` retornando HTML com a lista de webhooks registrados no Trello para o quadro configurado.
3. THE **Webhook_Server** SHALL expor o endpoint `GET /reconfigurar-webhook-manual` que remove todos os webhooks do quadro configurado e retorna HTML confirmando a operação.
