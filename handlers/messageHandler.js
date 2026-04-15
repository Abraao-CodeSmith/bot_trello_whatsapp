const cardService = require('../services/cardService');
const { client } = require('../integrations/whatsapp/client');
const config = require('../config');
const logger = require('../utils/logger');

async function handleMessage(msg) {
  const grupoConfig = config.GRUPOS_CONFIG[msg.from];
  if (!grupoConfig) return;
  
  await cardService.processarMensagem(msg, grupoConfig);
}

async function verificarMensagensAntigas() {
  logger.info('Verificando mensagens antigas em segundo plano');
  try {
    for (const [idGrupo, grupoConfig] of Object.entries(config.GRUPOS_CONFIG)) {
      const chat = await client.getChatById(idGrupo);
      const mensagens = await chat.fetchMessages({ limit: 50 });
      
      await Promise.all(mensagens.map(msg => cardService.processarMensagem(msg, grupoConfig)));
      cardService.ordenarListaDebounced(grupoConfig.idListaTrello);
      
      logger.info(`Verificação concluída para o grupo: ${grupoConfig.nomeIdentificador}`);
    }
    logger.info('Verificação de todas as mensagens antigas concluída');
  } catch (error) {
    logger.error('Erro durante a verificação de mensagens antigas', { error: error.message });
  }
}

module.exports = {
  handleMessage,
  verificarMensagensAntigas
};
