const axios = require('axios');
const FormData = require('form-data');
const config = require('../../config');
const logger = require('../../utils/logger');

const BASE_URL = 'https://api.trello.com/1';

function buildUrl(endpoint) {
  const url = new URL(`${BASE_URL}${endpoint}`);
  url.searchParams.append('key', config.TRELLO_KEY);
  url.searchParams.append('token', config.TRELLO_TOKEN);
  return url.toString();
}

async function retryOnRateLimit(fn, tentativas = 3) {
  for (let i = 0; i < tentativas; i++) {
    try {
      return await fn();
    } catch (error) {
      if (error.response?.status === 429 && i < tentativas - 1) {
        logger.warn(`Rate limit Trello. Tentando novamente em 10s... (${tentativas - i - 1} tentativas restantes)`);
        await new Promise(resolve => setTimeout(resolve, 10000));
      } else {
        throw error;
      }
    }
  }
}

async function criarCartao(params) {
  const { nome, desc, dataEntrega, idLista, membros } = params;
  
  return retryOnRateLimit(async () => {
    const url = buildUrl('/cards');
    const response = await axios.post(url, {
      name: nome,
      desc: desc,
      due: dataEntrega,
      idList: idLista,
      idMembers: membros.join(','),
      pos: 'top'
    });
    return response.data;
  });
}

async function anexarArquivo(cardId, media) {
  return retryOnRateLimit(async () => {
    const url = buildUrl(`/cards/${cardId}/attachments`);
    const form = new FormData();
    const buffer = Buffer.from(media.data, 'base64');
    form.append('file', buffer, { filename: media.filename || `anexo_${Date.now()}` });
    
    await axios.post(url, form, { headers: form.getHeaders() });
    logger.info(`Arquivo anexado ao cartão ${cardId}`);
  });
}

async function ordenarLista(idLista) {
  return retryOnRateLimit(async () => {
    const url = buildUrl(`/lists/${idLista}/cards`);
    const response = await axios.get(url);
    const cards = response.data.filter(c => c.due);
    
    if (cards.length <= 1) return;
    
    // Ordena por data de entrega
    cards.sort((a, b) => new Date(a.due) - new Date(b.due));
    
    // Atualiza posição de cada card
    for (let i = 0; i < cards.length; i++) {
      const updateUrl = buildUrl(`/cards/${cards[i].id}`);
      await axios.put(updateUrl, { pos: i + 1 });
      await new Promise(resolve => setTimeout(resolve, 300));
    }
    
    logger.info(`Lista ${idLista} ordenada com sucesso`);
  });
}

async function listarWebhooks() {
  return retryOnRateLimit(async () => {
    const url = buildUrl(`/tokens/${config.TRELLO_TOKEN}/webhooks`);
    const response = await axios.get(url);
    return response.data;
  });
}

async function criarWebhook(callbackURL) {
  return retryOnRateLimit(async () => {
    const url = buildUrl('/webhooks/');
    const response = await axios.post(url, {
      description: 'WhatsApp Bot Webhook',
      callbackURL: callbackURL,
      idModel: config.TRELLO_BOARD_ID
    });
    return response.data;
  });
}

async function deletarWebhook(webhookId) {
  return retryOnRateLimit(async () => {
    const url = buildUrl(`/webhooks/${webhookId}`);
    await axios.delete(url);
  });
}

async function buscarAcoesQuadro(since) {
  return retryOnRateLimit(async () => {
    const url = buildUrl(`/boards/${config.TRELLO_BOARD_ID}/actions`);
    const fullUrl = `${url}&since=${since}&limit=50`;
    const response = await axios.get(fullUrl);
    return response.data;
  });
}

async function buscarDetalhesCartao(cardId) {
  return retryOnRateLimit(async () => {
    const url = buildUrl(`/cards/${cardId}`);
    const response = await axios.get(url);
    return response.data;
  });
}

async function listarCardsLista(idLista) {
  return retryOnRateLimit(async () => {
    const url = buildUrl(`/lists/${idLista}/cards`);
    const response = await axios.get(url);
    return response.data;
  });
}

async function atualizarPosicaoCard(cardId, pos) {
  return retryOnRateLimit(async () => {
    const url = buildUrl(`/cards/${cardId}`);
    await axios.put(url, { pos });
  });
}

module.exports = {
  criarCartao,
  anexarArquivo,
  ordenarLista,
  listarWebhooks,
  criarWebhook,
  deletarWebhook,
  buscarAcoesQuadro,
  buscarDetalhesCartao,
  listarCardsLista,
  atualizarPosicaoCard
};
