# Design Técnico: whatsapp-trello-bot-refactor

## Visão Geral

O `bot_trello.js` atual é um arquivo monolítico de ~500 linhas que mistura configuração, lógica de negócio, integrações externas e infraestrutura. A refatoração proposta extrai cada responsabilidade para um módulo dedicado, sem alterar o comportamento funcional existente.

O sistema continua operando da mesma forma: escuta mensagens de grupos WhatsApp, cria cartões no Trello, recebe atualizações via webhook e envia notificações de volta. A diferença é que cada parte do sistema passa a ter um lugar claro e testável.

**Tecnologias mantidas:** Node.js, `whatsapp-web.js`, `axios`, `express`, `pino`, `date-fns`, `googleapis`, `ngrok`, `dotenv`.

---

## Arquitetura

O sistema segue uma arquitetura em camadas com fluxo unidirecional de dependências:

```
┌─────────────────────────────────────────────────────────┐
│                      src/app.js                         │
│              (orquestração e inicialização)              │
└────────────┬────────────────────────┬───────────────────┘
             │                        │
    ┌────────▼────────┐    ┌──────────▼──────────┐
    │   handlers/     │    │    webhooks/         │
    │ messageHandler  │    │  webhookServer.js    │
    └────────┬────────┘    └──────────┬──────────┘
             │                        │
    ┌────────▼────────────────────────▼──────────┐
    │                 services/                   │
    │  cardService  │ notificationService │ emailService │
    └────────┬──────────────────────────┬────────┘
             │                          │
    ┌────────▼────────┐    ┌────────────▼────────┐
    │  integrations/  │    │  integrations/       │
    │  trello/        │    │  whatsapp/           │
    │  trelloClient   │    │  client.js           │
    └────────┬────────┘    └─────────────────────┘
             │
    ┌────────▼────────────────────────────────────┐
    │                   utils/                    │
    │    db.js  │  logger.js  │  dateParser.js    │
    └─────────────────────────────────────────────┘
             │
    ┌────────▼────────┐
    │   config/       │
    │   index.js      │
    └─────────────────┘
```

**Regra de dependência:** camadas superiores dependem de camadas inferiores. Nenhum módulo de `utils/` ou `config/` importa de `services/` ou `handlers/`.

### Fluxo de Mensagem WhatsApp → Trello

```
WhatsApp Event
     │
     ▼
messageHandler.js  ──► verifica grupo monitorado
     │
     ▼
cardService.js  ──► extrai nome, data, membros
     │
     ├──► dateParser.js  (parsing de data)
     │
     ▼
trelloClient.js  ──► POST /cards
     │
     ▼
db.js  ──► persiste ID da mensagem
```

### Fluxo Webhook Trello → WhatsApp

```
POST /webhook
     │
     ▼
webhookServer.js  ──► valida e delega
     │
     ▼
notificationService.js  ──► monta mensagem
     │
     ▼
whatsapp/client.js  ──► sendMessage()
```

---

## Componentes e Interfaces

### `config/index.js`

Carrega `.env` via `dotenv` e exporta objeto imutável. Valida presença de todas as variáveis obrigatórias na inicialização.

```js
// Interface exportada
module.exports = Object.freeze({
  TRELLO_KEY: string,
  TRELLO_TOKEN: string,
  TRELLO_BOARD_ID: string,
  PORT: number,
  GMAIL_CLIENT_ID: string,
  GMAIL_CLIENT_SECRET: string,
  GMAIL_REFRESH_TOKEN: string,
  GMAIL_MONITORED_EMAIL: string,
  GMAIL_ALERT_GROUP: string,
  GRUPOS_CONFIG: { [groupId: string]: GrupoConfig },
  MEMBROS_PADRAO_GLOBAL: string[],  // opcional, default []
  MEMBRO_LASER: string,
  MEMBRO_SILK: string,
});
```

Se qualquer variável obrigatória estiver ausente, lança `Error` com mensagem descritiva antes de exportar.

---

### `utils/logger.js`

Wrapper sobre `pino`. Em `NODE_ENV=production` emite JSON; caso contrário usa `pino-pretty` ou formato legível.

```js
// Interface exportada
module.exports = {
  info(msg, context?),
  warn(msg, context?),
  error(msg, context?),
  debug(msg, context?),
}
```

---

### `utils/db.js`

Leitura e escrita síncrona de dois arquivos JSON. Inicializa arquivos ausentes com estrutura vazia.

```js
// Interface exportada
module.exports = {
  init(),                          // cria arquivos se não existirem
  getMensagens(): string[],
  addMensagem(id: string): void,
  getAcoesTrello(): string[],
  addAcaoTrello(id: string): void,
  getEmailsProcessados(): Set<string>,
  addEmailProcessado(id: string): void,
}
```

---

### `utils/dateParser.js`

Extrai e interpreta expressões de data em português a partir de texto livre.

```js
// Interface exportada
module.exports = {
  parseDate(texto: string): string,  // retorna ISO 8601
}
```

Lógica interna: regex para `⏰ Entrega:` / `⏰ Para:`, mapeamento de dias da semana, formatos `DD/MM` e `DD.MM`, horários `HH:MM` e `HHhMM`. Fallback: data atual às 18:00.

---

### `integrations/trello/trelloClient.js`

Único módulo que faz chamadas HTTP à API do Trello. Centraliza construção de URLs com `key` e `token`. Implementa retry com backoff para HTTP 429 (até 3 tentativas, 10s de espera). Lança imediatamente para erros 4xx (exceto 429).

```js
// Interface exportada
module.exports = {
  async criarCartao(params): Promise<Card>,
  async anexarArquivo(cardId, media): Promise<void>,
  async ordenarLista(idLista): Promise<void>,
  async listarWebhooks(): Promise<Webhook[]>,
  async criarWebhook(callbackURL): Promise<Webhook>,
  async deletarWebhook(webhookId): Promise<void>,
  async buscarAcoesQuadro(since: string): Promise<Action[]>,
  async buscarDetalhesCartao(cardId): Promise<Card>,
  async listarCardsLista(idLista): Promise<Card[]>,
  async atualizarPosicaoCard(cardId, pos): Promise<void>,
}
```

---

### `integrations/whatsapp/client.js`

Inicializa e exporta a instância do `whatsapp-web.js`. Expõe o cliente para uso pelos serviços.

```js
// Interface exportada
module.exports = {
  client: Client,          // instância do whatsapp-web.js
  initialize(): void,
}
```

---

### `handlers/messageHandler.js`

Recebe eventos `message` do WhatsApp e delega ao `cardService`. Não contém lógica de negócio.

```js
// Interface exportada
module.exports = {
  handleMessage(msg): Promise<void>,
  verificarMensagensAntigas(): Promise<void>,
}
```

---

### `services/cardService.js`

Toda a lógica de criação de cartões, detecção de membros especiais e ordenação de listas. Gerencia o estado `sessaoAtiva` em memória.

```js
// Interface exportada
module.exports = {
  async processarMensagem(msg, config): Promise<void>,
  async configurarWebhook(ngrokUrl): Promise<void>,
  async sincronizarAtividades(): Promise<void>,
  ordenarListaDebounced(idLista, delay?): void,
}
```

---

### `services/notificationService.js`

Monta e envia mensagens de notificação para grupos WhatsApp com base em ações do Trello.

```js
// Interface exportada
module.exports = {
  async processarAcaoTrello(action, isSync?): Promise<void>,
}
```

---

### `services/emailService.js`

Monitora Gmail e encaminha e-mails não lidos para grupo WhatsApp.

```js
// Interface exportada
module.exports = {
  async verificarEmails(): Promise<void>,
  iniciarMonitoramento(): void,   // configura setInterval de 15min
}
```

---

### `webhooks/webhookServer.js`

Servidor Express com rotas: `POST /webhook`, `HEAD /webhook`, `GET /health`, `GET /diagnostico-webhooks`, `GET /reconfigurar-webhook-manual`.

```js
// Interface exportada
module.exports = {
  start(port: number): void,
}
```

---

### `src/app.js`

Ponto de entrada. Orquestra inicialização na ordem correta e registra handlers de eventos.

```js
// Sequência de inicialização
1. config/index.js       → valida variáveis de ambiente
2. utils/logger.js       → inicializa logger
3. utils/db.js           → init() — cria arquivos se ausentes
4. whatsapp/client.js    → initialize()
5. webhooks/server.js    → start(PORT)

// No evento 'ready' do WhatsApp:
6. cardService.configurarWebhook(ngrokUrl)
7. cardService.sincronizarAtividades()
8. messageHandler.verificarMensagensAntigas()
9. emailService.iniciarMonitoramento()
```

---

## Modelos de Dados

### GrupoConfig

```js
{
  nomeIdentificador: string,      // ex: 'PEDIDOS ANDRESSA'
  idListaTrello: string,          // ID da lista no Trello
  membrosPadrao: string[],        // IDs dos membros padrão
  idMembroMonitorado: string,     // ID do membro que identifica o grupo
}
```

### SessaoAtiva (estado em memória)

```js
// Map em memória dentro de cardService.js
{
  [autorId: string]: string,  // autorId → cardId
}
```

### processados.json

```json
{
  "mensagens": ["msg_id_1", "msg_id_2"],
  "acoesTrello": ["action_id_1", "action_id_2"]
}
```

### emails_processados.json

```json
{
  "emails": ["gmail_msg_id_1", "gmail_msg_id_2"]
}
```

### Variáveis de Ambiente (.env)

```
TRELLO_KEY=
TRELLO_TOKEN=
TRELLO_BOARD_ID=
PORT=3000
GMAIL_CLIENT_ID=
GMAIL_CLIENT_SECRET=
GMAIL_REFRESH_TOKEN=
GMAIL_MONITORED_EMAIL=
GMAIL_ALERT_GROUP=
GRUPOS_CONFIG={"120363423653055791@g.us":{"nomeIdentificador":"...","idListaTrello":"...","membrosPadrao":[],"idMembroMonitorado":"..."}}
MEMBROS_PADRAO_GLOBAL=["id_membro_1","id_membro_2","id_membro_3"]
MEMBRO_LASER=
MEMBRO_SILK=
NODE_ENV=development
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Config rejeita variáveis ausentes

*Para qualquer* subconjunto das variáveis obrigatórias que esteja ausente do ambiente, o módulo `config/index.js` deve lançar um erro com mensagem descritiva identificando a variável faltante.

**Validates: Requirements 1.1, 1.3**

---

### Property 2: Config exporta objeto imutável

*Para qualquer* tentativa de modificar uma propriedade do objeto exportado por `config/index.js`, o valor original deve permanecer inalterado (Object.freeze).

**Validates: Requirements 1.4**

---

### Property 3: dateParser retorna ISO 8601 para qualquer input válido

*Para qualquer* string de texto contendo uma expressão de data válida (hoje, amanhã, dia da semana, DD/MM, DD.MM), o resultado de `parseDate()` deve ser uma string parseable como data ISO 8601 válida.

**Validates: Requirements 5.7**

---

### Property 4: dateParser — dia da semana retorna próxima ocorrência

*Para qualquer* nome de dia da semana em português, a data retornada por `parseDate()` deve ter o dia da semana correto e ser maior ou igual à data atual.

**Validates: Requirements 5.3**

---

### Property 5: dateParser — formato DD/MM preserva dia e mês

*Para qualquer* data válida no formato `DD/MM` ou `DD.MM`, a data retornada deve ter o dia e mês correspondentes, e o ano deve ser o corrente ou o seguinte se a data já passou.

**Validates: Requirements 5.4**

---

### Property 6: dateParser — horário é aplicado corretamente

*Para qualquer* texto contendo um horário no formato `HH:MM` ou `HHhMM`, a data retornada deve ter a hora e minuto correspondentes.

**Validates: Requirements 5.5**

---

### Property 7: Mensagens com padrão '👤 Cliente' geram cartão

*Para qualquer* mensagem de grupo monitorado contendo o padrão `👤 Cliente: <nome>`, o `cardService` deve invocar `trelloClient.criarCartao` com o nome extraído corretamente.

**Validates: Requirements 4.1, 4.2**

---

### Property 8: Termos laser/silk adicionam membros corretos

*Para qualquer* mensagem contendo `laser` ou `gravação`, o cartão criado deve incluir `MEMBRO_LASER` na lista de membros. *Para qualquer* mensagem contendo `silk` ou `serigrafia`, o cartão deve incluir `MEMBRO_SILK`.

**Validates: Requirements 4.4, 4.5**

---

### Property 9: Criação de cartão persiste ID no DB (round trip)

*Para qualquer* mensagem processada com sucesso que resulte em criação de cartão, o ID da mensagem deve estar presente em `db.getMensagens()` após o processamento.

**Validates: Requirements 4.6, 11.1**

---

### Property 10: Encerramento de sessão com 'x'

*Para qualquer* autor com sessão ativa, ao receber uma mensagem composta apenas de caracteres `x` ou `X`, a sessão desse autor deve ser removida do estado `sessaoAtiva`.

**Validates: Requirements 4.8**

---

### Property 11: Idempotência no processamento de mensagens

*Para qualquer* mensagem cujo ID já esteja registrado no DB, o `messageHandler` não deve criar um novo cartão nem modificar o estado do sistema.

**Validates: Requirements 4.6, 9.3**

---

### Property 12: Formato de notificação por tipo de ação Trello

*Para qualquer* ação do tipo `updateCard` com mudança de lista, a mensagem gerada pelo `notificationService` deve conter o nome do cartão, a lista anterior e a lista nova. *Para qualquer* ação do tipo `commentCard`, a mensagem deve conter o nome do cartão, o nome do membro e o texto do comentário.

**Validates: Requirements 6.2, 6.3, 6.4, 6.5**

---

### Property 13: Identificação correta do grupo de destino

*Para qualquer* cartão com um conjunto de membros, o `notificationService` deve enviar a notificação apenas para o grupo cujo `idMembroMonitorado` está presente nos membros do cartão.

**Validates: Requirements 6.6**

---

### Property 14: Sincronização não reprocessa ações conhecidas

*Para qualquer* conjunto de ações retornadas pela API do Trello, o `cardService.sincronizarAtividades()` deve processar apenas as ações cujos IDs não estejam no DB, e o prefixo `[SINC]` deve estar presente nas mensagens geradas.

**Validates: Requirements 8.2, 8.3**

---

### Property 15: DB — round trip de persistência

*Para qualquer* ID adicionado via `db.addMensagem()`, `db.addAcaoTrello()` ou `db.addEmailProcessado()`, uma leitura subsequente via as funções de leitura correspondentes deve retornar um conjunto que contém esse ID.

**Validates: Requirements 11.1, 11.3, 11.4**

---

### Property 16: Logger inclui timestamp ISO 8601

*Para qualquer* chamada a `logger.info()`, `logger.warn()`, `logger.error()` ou `logger.debug()`, o output deve conter um timestamp no formato ISO 8601.

**Validates: Requirements 12.1, 12.2**

---

### Property 17: Trello_Client — retry em HTTP 429

*Para qualquer* sequência de respostas HTTP 429 seguida de uma resposta de sucesso (dentro de 3 tentativas), o `trelloClient` deve eventualmente retornar o resultado com sucesso sem propagar o erro 429.

**Validates: Requirements 13.1**

---

### Property 18: Trello_Client — falha imediata em 4xx (exceto 429)

*Para qualquer* resposta HTTP 4xx diferente de 429, o `trelloClient` deve lançar o erro imediatamente sem realizar retentativas.

**Validates: Requirements 13.4**

---

### Property 19: E-mails não são reprocessados (idempotência)

*Para qualquer* e-mail cujo ID já esteja em `db.getEmailsProcessados()`, o `emailService` não deve enviar mensagem WhatsApp nem modificar o estado do sistema.

**Validates: Requirements 10.4**

---

## Tratamento de Erros

### Estratégia geral

Todos os erros são capturados e registrados via `logger.error()`. Nenhum erro de integração externa deve encerrar o processo — apenas falhas na inicialização (variáveis ausentes, exceções não tratadas no boot) encerram com código 1.

### Por módulo

**config/index.js**
- Variável ausente → lança `Error` com nome da variável → `app.js` captura, loga e chama `process.exit(1)`
- `GRUPOS_CONFIG` com JSON inválido → lança `SyntaxError` com contexto

**trelloClient.js**
- HTTP 429 → aguarda 10s e retenta (máx 3x) → se esgotar, lança para o chamador
- HTTP 4xx (exceto 429) → lança imediatamente
- Timeout / erro de rede → lança para o chamador

**cardService.js**
- Falha ao criar cartão → `logger.error()`, não propaga (Req 4.9)
- Falha ao anexar arquivo → `logger.error()`, não propaga

**notificationService.js**
- Falha ao enviar mensagem WhatsApp → `logger.error()`, não propaga

**emailService.js**
- Falha no envio WhatsApp → `logger.error()`, não marca e-mail como lido (Req 10.5)
- Exceção geral na verificação → `logger.error()`, não interrompe o `setInterval` (Req 10.6)

**webhookServer.js**
- Exceção no processamento do webhook → `logger.error()`, responde HTTP 200 mesmo assim (Req 6.8)

**app.js**
- Qualquer exceção não tratada no boot → `logger.error()` + `process.exit(1)` (Req 3.3)

---

## Estratégia de Testes

### Abordagem dual

Os testes combinam **testes unitários** (exemplos específicos, edge cases, integrações com mocks) e **testes baseados em propriedades** (cobertura ampla via inputs gerados). Ambos são complementares e necessários.

**Biblioteca de property-based testing:** [`fast-check`](https://github.com/dubzzz/fast-check) — madura, bem mantida, integra com Jest/Vitest sem configuração extra.

**Framework de testes:** Jest (já compatível com o ecossistema Node.js do projeto).

### Testes unitários (exemplos e edge cases)

Focados em:
- Comportamento específico de cada módulo com inputs concretos
- Edge cases: `hoje`, `amanhã`, ausência de data, e-mail sem corpo
- Integração entre módulos com mocks (ex: `cardService` + `trelloClient` mockado)
- Sequência de inicialização em `app.js`
- Endpoints HTTP em `webhookServer.js` (usando `supertest`)

### Testes baseados em propriedades

Cada property do design deve ser implementada por **um único teste de propriedade** com mínimo de **100 iterações**.

Tag obrigatória em cada teste:
```
// Feature: whatsapp-trello-bot-refactor, Property N: <texto da property>
```

| Property | Módulo alvo | Geradores fast-check |
|----------|-------------|----------------------|
| P1 | config/index.js | `fc.subarray(REQUIRED_VARS)` |
| P2 | config/index.js | `fc.string()` como valor de propriedade |
| P3 | utils/dateParser.js | `fc.oneof(fc.constant('hoje'), fc.constant('amanhã'), ...)` |
| P4 | utils/dateParser.js | `fc.constantFrom(...diasSemana)` |
| P5 | utils/dateParser.js | `fc.integer({min:1,max:28}), fc.integer({min:1,max:12})` |
| P6 | utils/dateParser.js | `fc.integer({min:0,max:23}), fc.integer({min:0,max:59})` |
| P7 | services/cardService.js | `fc.string()` como nome do cliente |
| P8 | services/cardService.js | `fc.constantFrom('laser','gravação','silk','serigrafia')` |
| P9 | services/cardService.js + utils/db.js | `fc.string()` como ID de mensagem |
| P10 | services/cardService.js | `fc.string()` como autor |
| P11 | handlers/messageHandler.js | IDs já presentes no DB |
| P12 | services/notificationService.js | `fc.record({type, data, memberCreator})` |
| P13 | services/notificationService.js | `fc.array(fc.string())` como membros do cartão |
| P14 | services/cardService.js | `fc.array(fc.record({id, type}))` como ações |
| P15 | utils/db.js | `fc.string()` como ID |
| P16 | utils/logger.js | `fc.string()` como mensagem de log |
| P17 | integrations/trello/trelloClient.js | `fc.integer({min:0,max:2})` como nº de 429s antes do sucesso |
| P18 | integrations/trello/trelloClient.js | `fc.integer({min:400,max:499}).filter(n => n !== 429)` |
| P19 | services/emailService.js | IDs já presentes no DB de e-mails |

### Estrutura de arquivos de teste

```
tests/
  unit/
    config.test.js
    dateParser.test.js
    db.test.js
    logger.test.js
    trelloClient.test.js
    cardService.test.js
    notificationService.test.js
    emailService.test.js
    messageHandler.test.js
    webhookServer.test.js
  property/
    config.property.test.js
    dateParser.property.test.js
    db.property.test.js
    logger.property.test.js
    trelloClient.property.test.js
    cardService.property.test.js
    notificationService.property.test.js
    emailService.property.test.js
```
