const { client } = require('../integrations/whatsapp/client');
const trelloClient = require('../integrations/trello/trelloClient');
const config = require('../config');
const logger = require('../utils/logger');
const { format } = require('date-fns');

async function processarAcaoTrello(action, isSync = false) {
  if (!action.data || !action.data.card) return;
  
  const cardId = action.data.card.id;
  logger.debug(`Processando ação ${action.type} para card ${action.data.card?.name || 'desconhecido'} (sync: ${isSync})`);
  
  try {
    // Busca detalhes do cartão para obter os membros
    const cardDetails = await trelloClient.buscarDetalhesCartao(cardId);
    const membrosNoCartao = cardDetails.idMembers;
    
    // Identifica o grupo de destino
    for (const [idGrupo, grupoConfig] of Object.entries(config.GRUPOS_CONFIG)) {
      if (membrosNoCartao.includes(grupoConfig.idMembroMonitorado)) {
        let msgZap = '';
        const cardName = action.data.card.name || 'Pedido';
        const memberCreator = action.memberCreator?.fullName || 'Sistema';
        
        switch (action.type) {
          case 'updateCard':
            // Mudança de lista
            if (action.data.listBefore && action.data.listAfter) {
              msgZap = `🚚 Pedido *${cardName}* movido de *${action.data.listBefore.name}* para *${action.data.listAfter.name}* por ${memberCreator}`;
            }
            // Mudança de data de entrega
            else if (action.data.old && action.data.old.due !== undefined) {
              if (action.data.old.due !== null && action.data.card.due !== action.data.old.due) {
                const novaData = action.data.card.due ? format(new Date(action.data.card.due), 'dd/MM HH:mm') : 'sem data';
                msgZap = `⏰ Pedido *${cardName}* - data de entrega alterada para *${novaData}* por ${memberCreator}`;
              }
            }
            // Fechamento do cartão
            else if (action.data.old && action.data.old.closed === false && action.data.card.closed === true) {
              msgZap = `✅ Pedido *${cardName}* marcado como concluído por ${memberCreator}`;
            }
            break;
          
          case 'commentCard':
            msgZap = `💬 Pedido *${cardName}*, *${memberCreator}* comentou: ${action.data.text}`;
            break;
        }
        
        if (msgZap) {
          const prefixo = isSync ? '[SINC] ' : '';
          try {
            await client.sendMessage(idGrupo, prefixo + msgZap, { sendSeen: false });
            logger.info(`Mensagem enviada para ${grupoConfig.nomeIdentificador}`);
          } catch (sendError) {
            logger.error(`Erro ao enviar para ${grupoConfig.nomeIdentificador}`, { error: sendError.message });
          }
        }
      }
    }
  } catch (e) {
    logger.error('Erro ao processar ação', { error: e.message, actionId: action.id });
  }
}

module.exports = {
  processarAcaoTrello
};
