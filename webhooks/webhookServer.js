const express = require('express');
const bodyParser = require('body-parser');
const notificationService = require('../services/notificationService');
const trelloClient = require('../integrations/trello/trelloClient');
const db = require('../utils/db');
const logger = require('../utils/logger');
const config = require('../config');
const axios = require('axios');

const app = express();
app.use(bodyParser.json());

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    webhooksProcessados: db.getAcoesTrello().length,
    mensagensProcessadas: db.getMensagens().length,
    emailsProcessados: db.getEmailsProcessados().size,
    uptime: process.uptime()
  });
});

// Diagnóstico de webhooks
app.get('/diagnostico-webhooks', async (req, res) => {
  try {
    const webhooks = await trelloClient.listarWebhooks();
    
    let html = '<h1>🔍 Diagnóstico de Webhooks</h1>';
    html += `<p>⏰ ${new Date().toLocaleString()}</p>`;
    html += '<h2>Webhooks Registrados no Trello:</h2>';
    
    if (webhooks.length === 0) {
      html += '<p style="color:red">❌ Nenhum webhook registrado!</p>';
    } else {
      html += '<ul>';
      for (const webhook of webhooks) {
        html += `<li>
          <strong>ID:</strong> ${webhook.id}<br>
          <strong>URL:</strong> ${webhook.callbackURL}<br>
          <strong>Ativo:</strong> ${webhook.active ? '✅' : '❌'}<br>
          <strong>Criado:</strong> ${new Date(webhook.dateCreated).toLocaleString()}
        </li><br>`;
      }
      html += '</ul>';
    }
    
    html += '<br><a href="/reconfigurar-webhook-manual">🔄 Reconfigurar Webhook</a>';
    res.send(html);
  } catch (error) {
    res.send(`<h1>Erro: ${error.message}</h1>`);
  }
});

// Reconfigurar webhook manual
app.get('/reconfigurar-webhook-manual', async (req, res) => {
  try {
    const webhooks = await trelloClient.listarWebhooks();
    
    for (const webhook of webhooks) {
      if (webhook.idModel === config.TRELLO_BOARD_ID) {
        await trelloClient.deletarWebhook(webhook.id);
      }
    }
    
    res.send(`
      <h1>✅ Webhooks removidos</h1>
      <p>Reinicie o bot para criar novos webhooks com o URL atual do ngrok.</p>
      <p><a href="/diagnostico-webhooks">Voltar</a></p>
    `);
  } catch (error) {
    res.send(`<h1>❌ Erro: ${error.message}</h1>`);
  }
});

// Webhook endpoint
app.post('/webhook', async (req, res) => {
  const action = req.body.action;
  if (!action) return res.sendStatus(200);
  
  logger.debug('Webhook recebido', {
    id: action.id,
    type: action.type,
    card: action.data?.card?.name,
    date: new Date().toISOString()
  });
  
  try {
    await notificationService.processarAcaoTrello(action);
    
    if (!db.getAcoesTrello().includes(action.id)) {
      db.addAcaoTrello(action.id);
    }
    
    logger.info('Webhook processado com sucesso', { actionId: action.id });
  } catch (error) {
    logger.error('Erro ao processar webhook', { error: error.message, actionId: action.id });
  }
  
  res.sendStatus(200);
});

app.head('/webhook', (req, res) => res.status(200).send());

function start(port) {
  app.listen(port, () => logger.info(`Servidor rodando na porta ${port}`));
}

module.exports = {
  start
};
