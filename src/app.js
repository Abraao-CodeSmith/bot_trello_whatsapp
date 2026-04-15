// Carrega e valida configuração
let config;
try {
  config = require('../config');
} catch (error) {
  console.error('❌ Erro ao carregar configuração:', error.message);
  process.exit(1);
}

// Inicializa logger
const logger = require('../utils/logger');
logger.info('Bot Trello iniciando...');

// Inicializa DB
const db = require('../utils/db');
try {
  db.init();
  logger.info('Banco de dados inicializado');
} catch (error) {
  logger.error('Erro ao inicializar banco de dados', { error: error.message });
  process.exit(1);
}

// Inicializa WhatsApp client
const { client, initialize } = require('../integrations/whatsapp/client');
const messageHandler = require('../handlers/messageHandler');
const cardService = require('../services/cardService');
const emailService = require('../services/emailService');
const webhookServer = require('../webhooks/webhookServer');
const ngrok = require('ngrok');
const axios = require('axios');

// Registra handler de mensagens
client.on('message', async (msg) => {
  await messageHandler.handleMessage(msg);
});

// Handler do evento ready
client.on('ready', async () => {
  logger.info('Bot Trello Ativo!');
  
  // Configura ngrok e webhook
  let ngrokUrl = null;
  try {
    logger.info('Iniciando ngrok...');
    ngrokUrl = await ngrok.connect({
      addr: config.PORT,
      region: 'us',
      onStatusChange: (status) => {
        logger.debug('Status ngrok', { status });
      }
    });
    logger.info('ngrok iniciado com sucesso', { url: ngrokUrl });
  } catch (error) {
    logger.warn('Erro ao iniciar ngrok', { error: error.message });
    logger.info('Verificando se já existe um túnel rodando...');
    
    // Tenta detectar túnel existente
    try {
      const ngrokResponse = await axios.get('http://localhost:4040/api/tunnels');
      const tunnels = ngrokResponse.data.tunnels;
      const httpsTunnel = tunnels.find(t => t.proto === 'https');
      if (httpsTunnel) {
        ngrokUrl = httpsTunnel.public_url;
        logger.info('Ngrok detectado', { url: ngrokUrl });
      } else {
        logger.error('Nenhum túnel ngrok encontrado. Webhooks não funcionarão!');
      }
    } catch (e) {
      logger.error('Nenhum ngrok detectado. Webhooks não funcionarão!');
    }
  }
  
  // Configura webhook no Trello
  if (ngrokUrl) {
    await cardService.configurarWebhook(ngrokUrl);
  }
  
  // Sincroniza atividades perdidas
  await cardService.sincronizarAtividades();
  
  // Verifica mensagens antigas
  await messageHandler.verificarMensagensAntigas();
  
  // Inicia monitoramento de email
  emailService.iniciarMonitoramento();
  
  logger.info('Bot pronto para receber novas mensagens!');
  logger.info('Status', {
    grupos: Object.keys(config.GRUPOS_CONFIG).length,
    webhooks: db.getAcoesTrello().length,
    mensagens: db.getMensagens().length,
    emails: db.getEmailsProcessados().size
  });
});

// Inicia webhook server
try {
  webhookServer.start(config.PORT);
  logger.info('Webhook server iniciado');
} catch (error) {
  logger.error('Erro ao iniciar webhook server', { error: error.message });
  process.exit(1);
}

// Inicia WhatsApp client
try {
  initialize();
  logger.info('WhatsApp client inicializado');
} catch (error) {
  logger.error('Erro ao inicializar WhatsApp client', { error: error.message });
  process.exit(1);
}

// Captura exceções não tratadas
process.on('uncaughtException', (error) => {
  logger.error('Exceção não tratada', { error: error.message, stack: error.stack });
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Promise rejeitada não tratada', { reason, promise });
  process.exit(1);
});
