const trelloClient = require('../integrations/trello/trelloClient');
const notificationService = require('./notificationService');
const db = require('../utils/db');
const logger = require('../utils/logger');
const dateParser = require('../utils/dateParser');
const config = require('../config');
const { subHours } = require('date-fns');
const axios = require('axios');

// Estado em memória: autor → cardId
const sessaoAtiva = {};

// Controle de debounce para ordenação
const ordenacaoPendente = {};

function ordenarListaDebounced(idLista, delay = 5000) {
  if (ordenacaoPendente[idLista]) return;
  
  ordenacaoPendente[idLista] = true;
  setTimeout(async () => {
    try {
      await trelloClient.ordenarLista(idLista);
    } catch (error) {
      logger.error('Erro ao ordenar lista', { error: error.message, idLista });
    } finally {
      ordenacaoPendente[idLista] = false;
    }
  }, delay);
}

async function processarMensagem(msg, grupoConfig) {
  const texto = (msg.body || "").trim();
  const autor = msg.author || msg.from;
  
  // Verifica se é uma mensagem de criação de cartão
  if (texto.includes('👤 Cliente')) {
    // Verifica idempotência
    if (db.getMensagens().includes(msg.id._serialized)) {
      logger.debug('Mensagem já processada', { msgId: msg.id._serialized });
      return;
    }
    
    // Encerra sessão ativa anterior do autor
    if (sessaoAtiva[autor]) {
      delete sessaoAtiva[autor];
      ordenarListaDebounced(grupoConfig.idListaTrello);
    }
    
    // Extrai nome do cartão
    const nomeMatch = texto.match(/👤 Cliente[:\s]*(.*)/i);
    const nomeCartao = nomeMatch ? nomeMatch[1].trim() : 'Novo Pedido';
    
    // Extrai data de entrega
    const dataEntrega = dateParser.parseDate(texto);
    
    // Monta lista de membros
    let membros = [...grupoConfig.membrosPadrao];
    
    // Adiciona membros padrão globais
    if (config.MEMBROS_PADRAO_GLOBAL && Array.isArray(config.MEMBROS_PADRAO_GLOBAL)) {
      membros = [...new Set([...membros, ...config.MEMBROS_PADRAO_GLOBAL])];
    }
    
    // Detecta membros especiais
    const descLower = texto.toLowerCase();
    if (descLower.includes('laser') || descLower.includes('gravação') || descLower.includes('gravacao')) {
      if (!membros.includes(config.MEMBRO_LASER)) {
        membros.push(config.MEMBRO_LASER);
      }
    }
    if (descLower.includes('silk') || descLower.includes('serigrafia')) {
      if (!membros.includes(config.MEMBRO_SILK)) {
        membros.push(config.MEMBRO_SILK);
      }
    }
    
    try {
      const cartao = await trelloClient.criarCartao({
        nome: nomeCartao,
        desc: texto,
        dataEntrega: dataEntrega,
        idLista: grupoConfig.idListaTrello,
        membros: membros
      });
      
      // Persiste ID da mensagem
      db.addMensagem(msg.id._serialized);
      
      // Inicia sessão ativa
      sessaoAtiva[autor] = cartao.id;
      
      logger.info(`Cartão criado: ${nomeCartao}`, { cardId: cartao.id });
    } catch (e) {
      logger.error('Erro ao criar cartão', { error: e.message, nomeCartao });
    }
    return;
  }
  
  // Verifica se é anexo de mídia em sessão ativa
  const cardIdAtivo = sessaoAtiva[autor];
  if (cardIdAtivo && msg.hasMedia) {
    try {
      const media = await msg.downloadMedia();
      if (media) {
        await trelloClient.anexarArquivo(cardIdAtivo, media);
      }
    } catch (e) {
      logger.error('Erro ao anexar arquivo', { error: e.message, cardId: cardIdAtivo });
    }
  }
  
  // Verifica se é encerramento de sessão
  if (/^[xX]+$/.test(texto)) {
    if (sessaoAtiva[autor]) {
      delete sessaoAtiva[autor];
      ordenarListaDebounced(grupoConfig.idListaTrello);
      logger.debug('Sessão encerrada', { autor });
    }
  }
}

async function configurarWebhook(ngrokUrl) {
  try {
    const webhookCompleto = `${ngrokUrl}/webhook`;
    logger.info('Configurando webhook', { url: webhookCompleto });
    
    const existing = await trelloClient.listarWebhooks();
    const webhookExistente = existing.find(w => w.idModel === config.TRELLO_BOARD_ID);
    
    if (!webhookExistente) {
      logger.info('Criando novo webhook');
      await trelloClient.criarWebhook(webhookCompleto);
    } else if (webhookExistente.callbackURL !== webhookCompleto) {
      logger.info('URL mudou, recriando webhook', {
        antiga: webhookExistente.callbackURL,
        nova: webhookCompleto
      });
      await trelloClient.deletarWebhook(webhookExistente.id);
      await trelloClient.criarWebhook(webhookCompleto);
    } else {
      logger.info('Webhook já está configurado corretamente', { url: webhookCompleto });
    }
    
    // Testa webhook
    try {
      await axios.head(webhookCompleto, { timeout: 5000 });
      logger.info('Webhook respondendo corretamente');
    } catch (error) {
      logger.warn('Webhook configurado mas não respondendo', { error: error.message });
    }
  } catch (error) {
    logger.error('Erro ao configurar webhook', { error: error.message });
  }
}

async function sincronizarAtividades() {
  logger.info('Sincronizando atividades do Trello (Pós-queda)');
  try {
    const since = subHours(new Date(), 2).toISOString();
    const acoes = await trelloClient.buscarAcoesQuadro(since);
    
    for (const action of acoes.reverse()) {
      if (db.getAcoesTrello().includes(action.id)) continue;
      
      await notificationService.processarAcaoTrello(action, true);
      db.addAcaoTrello(action.id);
    }
    
    logger.info('Sincronização concluída');
  } catch (e) {
    logger.error('Erro na sincronização', { error: e.message });
  }
}

module.exports = {
  processarMensagem,
  configurarWebhook,
  sincronizarAtividades,
  ordenarListaDebounced
};
