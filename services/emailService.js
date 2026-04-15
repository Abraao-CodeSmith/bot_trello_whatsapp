const { google } = require('googleapis');
const { OAuth2 } = google.auth;
const { client } = require('../integrations/whatsapp/client');
const db = require('../utils/db');
const logger = require('../utils/logger');
const config = require('../config');
const { format } = require('date-fns');

const INTERVALO_VERIFICACAO_EMAIL = 15 * 60 * 1000; // 15 minutos

function decodeBase64URL(data) {
  try {
    let base64 = data.replace(/-/g, '+').replace(/_/g, '/');
    while (base64.length % 4) base64 += '=';
    return Buffer.from(base64, 'base64').toString('utf-8');
  } catch (e) {
    return '[Erro ao decodificar]';
  }
}

function extrairConteudoEmail(payload) {
  let corpo = '';
  let assunto = '(sem assunto)';
  let remetente = '(remetente desconhecido)';
  let data = '';
  
  if (payload.headers) {
    payload.headers.forEach(header => {
      if (header.name === 'Subject') assunto = header.value;
      if (header.name === 'From') remetente = header.value;
      if (header.name === 'Date') data = header.value;
    });
  }
  
  if (payload.body && payload.body.data) {
    corpo = decodeBase64URL(payload.body.data);
  } else if (payload.parts) {
    const parteTexto = payload.parts.find(part =>
      part.mimeType === 'text/plain' && part.body?.data
    ) || payload.parts.find(part =>
      part.mimeType === 'text/html' && part.body?.data
    );
    
    if (parteTexto) {
      corpo = decodeBase64URL(parteTexto.body.data);
    }
  }
  
  if (corpo) {
    corpo = corpo.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    if (corpo.length > 300) corpo = corpo.substring(0, 300) + '...';
  }
  
  let dataFormatada = '';
  try {
    if (data) dataFormatada = format(new Date(data), 'dd/MM/yyyy HH:mm');
  } catch (e) {
    dataFormatada = data;
  }
  
  return { assunto, remetente, corpo, dataFormatada };
}

async function verificarEmails() {
  try {
    logger.debug('Verificando emails');
    
    const oauth2Client = new OAuth2(
      config.GMAIL_CLIENT_ID,
      config.GMAIL_CLIENT_SECRET,
      'https://developers.google.com/oauthplayground'
    );
    
    oauth2Client.setCredentials({
      refresh_token: config.GMAIL_REFRESH_TOKEN
    });
    
    const gmail = google.gmail({ version: 'v1', auth: oauth2Client });
    
    const query = `from:${config.GMAIL_MONITORED_EMAIL} is:unread`;
    const res = await gmail.users.messages.list({
      userId: 'me',
      q: query,
      maxResults: 5
    });
    
    if (!res.data.messages) return;
    
    for (const message of res.data.messages) {
      // Verifica idempotência
      if (db.getEmailsProcessados().has(message.id)) continue;
      
      const email = await gmail.users.messages.get({
        userId: 'me',
        id: message.id,
        format: 'full'
      });
      
      const { assunto, remetente, corpo, dataFormatada } = extrairConteudoEmail(email.data.payload);
      
      let nomeRemetente = remetente.split('<')[0].trim() || 'Contato';
      nomeRemetente = nomeRemetente.replace(/"/g, '');
      
      const mensagem =
        `📧 *NOVO EMAIL DO CONTATO MONITORADO*\n\n` +
        `👤 *De:* ${nomeRemetente}\n` +
        `📅 *Data:* ${dataFormatada || 'Agora mesmo'}\n` +
        `📌 *Assunto:* ${assunto}\n\n` +
        `📝 *Prévia:*\n${corpo || '[Sem conteúdo]'}\n\n` +
        `🔗 *Acesse:* https://mail.google.com/`;
      
      try {
        await client.sendMessage(config.GMAIL_ALERT_GROUP, mensagem);
        logger.info(`Email enviado: ${assunto}`);
        
        // Marca como processado
        db.addEmailProcessado(message.id);
        
        // Marca como lido no Gmail
        await gmail.users.messages.modify({
          userId: 'me',
          id: message.id,
          resource: {
            removeLabelIds: ['UNREAD']
          }
        });
      } catch (zapError) {
        logger.error('Erro ao enviar email', { error: zapError.message, assunto });
      }
    }
  } catch (error) {
    logger.error('Erro na verificação de emails', { error: error.message });
  }
}

function iniciarMonitoramento() {
  logger.info('Iniciando monitoramento de email (a cada 15 minutos)');
  verificarEmails();
  setInterval(verificarEmails, INTERVALO_VERIFICACAO_EMAIL);
}

module.exports = {
  verificarEmails,
  iniciarMonitoramento
};
