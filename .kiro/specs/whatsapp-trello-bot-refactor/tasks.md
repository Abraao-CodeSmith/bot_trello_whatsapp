# Tasks: whatsapp-trello-bot-refactor

## Task List

- [x] 1. Setup inicial do projeto modular
  - [x] 1.1 Criar estrutura de diretórios: `src/`, `config/`, `handlers/`, `services/`, `integrations/whatsapp/`, `integrations/trello/`, `webhooks/`, `utils/`, `tests/unit/`, `tests/property/`
  - [x] 1.2 Criar arquivo `.env.example` com todas as variáveis obrigatórias documentadas
  - [x] 1.3 Adicionar `dotenv`, `fast-check` e `jest` às dependências de desenvolvimento no `package.json`
  - [x] 1.4 Configurar `jest.config.js` com suporte a testes unitários e de propriedade

- [-] 2. Implementar `config/index.js`
  - [ ] 2.1 Carregar variáveis obrigatórias via `dotenv` e validar presença de cada uma
  - [ ] 2.2 Parsear `GRUPOS_CONFIG` do JSON da variável de ambiente
  - [ ] 2.3 Exportar objeto imutável via `Object.freeze()`
  - [ ] 2.4 Lançar `Error` descritivo com nome da variável ausente

- [ ] 3. Implementar `utils/logger.js`
  - [ ] 3.1 Criar wrapper sobre `pino` com métodos `info`, `warn`, `error`, `debug`
  - [ ] 3.2 Emitir JSON em `NODE_ENV=production`, formato legível caso contrário
  - [ ] 3.3 Incluir timestamp ISO 8601 em todas as mensagens

- [ ] 4. Implementar `utils/db.js`
  - [ ] 4.1 Implementar `init()` que cria `processados.json` e `emails_processados.json` se ausentes
  - [ ] 4.2 Implementar `getMensagens()`, `addMensagem(id)` para `processados.json`
  - [ ] 4.3 Implementar `getAcoesTrello()`, `addAcaoTrello(id)` para `processados.json`
  - [ ] 4.4 Implementar `getEmailsProcessados()`, `addEmailProcessado(id)` para `emails_processados.json`
  - [ ] 4.5 Garantir serialização com indentação de 2 espaços em todas as escritas

- [ ] 5. Implementar `utils/dateParser.js`
  - [ ] 5.1 Extrair expressão de data via regex `⏰ Entrega:` / `⏰ Para:`
  - [ ] 5.2 Implementar parsing de `hoje`/`hj` e `amanhã`/`amanha`
  - [ ] 5.3 Implementar parsing de dias da semana em português para próxima ocorrência
  - [ ] 5.4 Implementar parsing de formato `DD/MM` e `DD.MM` com lógica de ano
  - [ ] 5.5 Implementar parsing de horário `HH:MM` e `HHhMM`
  - [ ] 5.6 Implementar fallback para data atual às 18:00 quando nenhuma expressão for encontrada
  - [ ] 5.7 Retornar sempre string ISO 8601

- [ ] 6. Implementar `integrations/trello/trelloClient.js`
  - [ ] 6.1 Centralizar construção de URLs com `key` e `token` como query params
  - [ ] 6.2 Implementar `criarCartao(params)` — POST /cards
  - [ ] 6.3 Implementar `anexarArquivo(cardId, media)` — POST /cards/:id/attachments com FormData
  - [ ] 6.4 Implementar `ordenarLista(idLista)` — GET lista de cards, PUT posição com delay de 300ms
  - [ ] 6.5 Implementar `listarWebhooks()`, `criarWebhook(callbackURL)`, `deletarWebhook(webhookId)`
  - [ ] 6.6 Implementar `buscarAcoesQuadro(since)`, `buscarDetalhesCartao(cardId)`, `listarCardsLista(idLista)`, `atualizarPosicaoCard(cardId, pos)`
  - [ ] 6.7 Implementar retry automático para HTTP 429: aguardar 10s, máximo 3 tentativas
  - [ ] 6.8 Lançar imediatamente para erros HTTP 4xx (exceto 429)

- [ ] 7. Implementar `integrations/whatsapp/client.js`
  - [ ] 7.1 Instanciar `Client` com `LocalAuth` e configurações de puppeteer
  - [ ] 7.2 Registrar handler de QR code
  - [ ] 7.3 Exportar instância `client` e função `initialize()`

- [ ] 8. Implementar `services/notificationService.js`
  - [ ] 8.1 Implementar `processarAcaoTrello(action, isSync)` com switch por `action.type`
  - [ ] 8.2 Montar mensagem para `updateCard` com mudança de lista (formato: `🚚 Pedido *<nome>* movido de *<lista_anterior>* para *<lista_nova>* por <membro>`)
  - [ ] 8.3 Montar mensagem para `updateCard` com mudança de data (formato: `⏰ Pedido *<nome>* - data de entrega alterada para *<nova_data>* por <membro>`)
  - [ ] 8.4 Montar mensagem para `updateCard` com fechamento (formato: `✅ Pedido *<nome>* marcado como concluído por <membro>`)
  - [ ] 8.5 Montar mensagem para `commentCard` (formato: `💬 Pedido *<nome>*, *<membro>* comentou: <texto>`)
  - [ ] 8.6 Identificar grupo de destino pelo `idMembroMonitorado` presente nos membros do cartão
  - [ ] 8.7 Prefixar mensagem com `[SINC] ` quando `isSync=true`
  - [ ] 8.8 Registrar erros via logger sem propagar

- [ ] 9. Implementar `services/cardService.js`
  - [ ] 9.1 Gerenciar estado `sessaoAtiva` em memória (Map autor → cardId)
  - [ ] 9.2 Implementar `processarMensagem(msg, config)` com detecção do padrão `👤 Cliente`
  - [ ] 9.3 Extrair nome do cartão do padrão `👤 Cliente: <nome>`
  - [ ] 9.4 Detectar termos `laser`/`gravação` e `silk`/`serigrafia` para adicionar membros especiais
  - [ ] 9.5 Combinar membros: MEMBROS_PADRAO_GLOBAL + membrosPadrao do grupo + membros especiais (laser/silk)
  - [ ] 9.6 Verificar ID da mensagem no DB antes de processar (idempotência)
  - [ ] 9.7 Persistir ID da mensagem no DB após criação bem-sucedida do cartão
  - [ ] 9.8 Implementar lógica de sessão ativa para anexar mídia ao cartão correto
  - [ ] 9.9 Implementar encerramento de sessão com mensagem `x`/`X` e acionar ordenação
  - [ ] 9.10 Implementar `ordenarListaDebounced(idLista, delay)` com controle de debounce
  - [ ] 9.11 Implementar `configurarWebhook(ngrokUrl)` com lógica de criar/atualizar webhook
  - [ ] 9.12 Implementar `sincronizarAtividades()` buscando ações das últimas 2 horas
  - [ ] 9.13 Registrar erros de criação de cartão via logger sem encerrar o processo

- [ ] 10. Implementar `services/emailService.js`
  - [ ] 10.1 Configurar cliente OAuth2 do Gmail com credenciais do `config`
  - [ ] 10.2 Implementar `verificarEmails()` buscando mensagens não lidas do endereço monitorado
  - [ ] 10.3 Implementar extração de conteúdo do e-mail (assunto, remetente, data, corpo com máx 300 chars)
  - [ ] 10.4 Verificar ID do e-mail no DB antes de processar (idempotência)
  - [ ] 10.5 Enviar mensagem formatada ao grupo configurado em `GMAIL_ALERT_GROUP`
  - [ ] 10.6 Marcar e-mail como lido e persistir ID no DB apenas após envio bem-sucedido
  - [ ] 10.7 Implementar `iniciarMonitoramento()` com `setInterval` de 15 minutos
  - [ ] 10.8 Capturar exceções sem interromper o intervalo de verificação

- [ ] 11. Implementar `handlers/messageHandler.js`
  - [ ] 11.1 Implementar `handleMessage(msg)` que verifica grupo monitorado e delega ao `cardService`
  - [ ] 11.2 Implementar `verificarMensagensAntigas()` que busca últimas 50 mensagens de cada grupo
  - [ ] 11.3 Processar cada mensagem antiga pelo fluxo normal via `cardService.processarMensagem`
  - [ ] 11.4 Não conter lógica de negócio — apenas delegação

- [ ] 12. Implementar `webhooks/webhookServer.js`
  - [ ] 12.1 Configurar Express com `body-parser` JSON
  - [ ] 12.2 Implementar `POST /webhook` — delegar ao `notificationService`, persistir ID no DB, responder 200
  - [ ] 12.3 Implementar `HEAD /webhook` — responder 200 sem corpo
  - [ ] 12.4 Implementar `GET /health` — retornar JSON com `status`, `timestamp`, `webhooksProcessados`, `mensagensProcessadas`, `emailsProcessados`, `uptime`
  - [ ] 12.5 Implementar `GET /diagnostico-webhooks` — listar webhooks do Trello em HTML
  - [ ] 12.6 Implementar `GET /reconfigurar-webhook-manual` — remover todos os webhooks do quadro e confirmar em HTML
  - [ ] 12.7 Capturar exceções no processamento do webhook, logar e responder 200 mesmo assim
  - [ ] 12.8 Exportar função `start(port)`

- [ ] 13. Implementar `src/app.js`
  - [ ] 13.1 Importar e validar config (encerrar com código 1 se falhar)
  - [ ] 13.2 Inicializar logger e DB
  - [ ] 13.3 Inicializar WhatsApp client e registrar handler `message`
  - [ ] 13.4 Iniciar webhook server
  - [ ] 13.5 No evento `ready`: iniciar ngrok, configurar webhook, sincronizar atividades, verificar mensagens antigas, iniciar monitoramento de e-mails
  - [ ] 13.6 Implementar lógica de fallback do ngrok (detectar túnel existente em `localhost:4040`)
  - [ ] 13.7 Capturar exceções não tratadas no boot e encerrar com `process.exit(1)`

- [ ] 14. Escrever testes unitários
  - [ ] 14.1 Testes para `config/index.js` — variáveis ausentes, JSON inválido, imutabilidade
  - [ ] 14.2 Testes para `utils/dateParser.js` — hoje, amanhã, fallback sem data
  - [ ] 14.3 Testes para `utils/db.js` — init, leitura/escrita, criação de arquivos ausentes
  - [ ] 14.4 Testes para `utils/logger.js` — níveis, formato por ambiente
  - [ ] 14.5 Testes para `integrations/trello/trelloClient.js` — retry 429, falha imediata 4xx, construção de URL
  - [ ] 14.6 Testes para `services/cardService.js` — criação de cartão, sessão ativa, encerramento com 'x', idempotência
  - [ ] 14.7 Testes para `services/notificationService.js` — formatos de mensagem por tipo de ação, identificação de grupo
  - [ ] 14.8 Testes para `services/emailService.js` — idempotência, falha no envio não marca como lido
  - [ ] 14.9 Testes para `webhooks/webhookServer.js` — endpoints /health, /webhook POST, HEAD, exceção responde 200
  - [ ] 14.10 Testes para `src/app.js` — sequência de inicialização, encerramento em falha

- [ ] 15. Escrever testes de propriedade (fast-check)
  - [ ] 15.1 P1 — Config rejeita qualquer subconjunto de variáveis ausentes
  - [ ] 15.2 P2 — Config exporta objeto imutável
  - [ ] 15.3 P3 — dateParser retorna ISO 8601 para qualquer input válido
  - [ ] 15.4 P4 — dateParser: dia da semana retorna próxima ocorrência correta
  - [ ] 15.5 P5 — dateParser: formato DD/MM preserva dia e mês
  - [ ] 15.6 P6 — dateParser: horário é aplicado corretamente
  - [ ] 15.7 P7 — Mensagens com padrão '👤 Cliente' geram cartão com nome correto
  - [ ] 15.8 P8 — Termos laser/silk adicionam membros corretos ao cartão
  - [ ] 15.9 P9 — Criação de cartão persiste ID no DB (round trip)
  - [ ] 15.10 P10 — Encerramento de sessão com 'x' para qualquer autor
  - [ ] 15.11 P11 — Idempotência: mensagens com ID já no DB não geram cartão
  - [ ] 15.12 P12 — Formato de notificação correto por tipo de ação Trello
  - [ ] 15.13 P13 — Identificação correta do grupo de destino pelo membro monitorado
  - [ ] 15.14 P14 — Sincronização não reprocessa ações já no DB e adiciona prefixo [SINC]
  - [ ] 15.15 P15 — DB: round trip de persistência para qualquer ID
  - [ ] 15.16 P16 — Logger inclui timestamp ISO 8601 em qualquer mensagem
  - [ ] 15.17 P17 — trelloClient: retry bem-sucedido após sequência de HTTP 429
  - [ ] 15.18 P18 — trelloClient: falha imediata para qualquer erro 4xx exceto 429
  - [ ] 15.19 P19 — emailService: idempotência para e-mails já processados

- [ ] 16. Migração e limpeza
  - [ ] 16.1 Verificar que `bot_trello.js` original pode ser removido ou mantido como backup
  - [ ] 16.2 Atualizar `package.json` com script `"start": "node src/app.js"` e `"test": "jest"`
  - [ ] 16.3 Criar `.env` a partir do `.env.example` com os valores do arquivo original
  - [ ] 16.4 Validar que o bot inicializa corretamente com a nova estrutura
