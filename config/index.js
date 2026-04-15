// Carrega .env apenas se não estiver em ambiente de teste ou se explicitamente solicitado
if (process.env.NODE_ENV !== 'test') {
  require('dotenv').config();
}

const REQUIRED_VARS = [
  'TRELLO_KEY',
  'TRELLO_TOKEN',
  'TRELLO_BOARD_ID',
  'PORT',
  'GMAIL_CLIENT_ID',
  'GMAIL_CLIENT_SECRET',
  'GMAIL_REFRESH_TOKEN',
  'GMAIL_MONITORED_EMAIL',
  'GMAIL_ALERT_GROUP',
  'GRUPOS_CONFIG',
  'MEMBRO_LASER',
  'MEMBRO_SILK'
];

// Valida presença de variáveis obrigatórias
for (const varName of REQUIRED_VARS) {
  if (!process.env[varName]) {
    throw new Error(`Variável de ambiente obrigatória ausente: ${varName}`);
  }
}

// Parseia GRUPOS_CONFIG
let gruposConfig;
try {
  gruposConfig = JSON.parse(process.env.GRUPOS_CONFIG);
} catch (error) {
  throw new SyntaxError(`GRUPOS_CONFIG contém JSON inválido: ${error.message}`);
}

// Parseia MEMBROS_PADRAO_GLOBAL (opcional)
let membrosPadraoGlobal = [];
if (process.env.MEMBROS_PADRAO_GLOBAL) {
  const value = process.env.MEMBROS_PADRAO_GLOBAL.trim();
  
  // Tenta JSON primeiro (se começar com [ ou {)
  if (value.startsWith('[') || value.startsWith('{')) {
    try {
      membrosPadraoGlobal = JSON.parse(value);
    } catch (error) {
      throw new SyntaxError(`MEMBROS_PADRAO_GLOBAL contém JSON inválido: ${error.message}`);
    }
  } else {
    // Caso contrário, trata como CSV
    membrosPadraoGlobal = value
      .split(',')
      .map(id => id.trim())
      .filter(Boolean);
  }
}

// Exporta objeto imutável
module.exports = Object.freeze({
  TRELLO_KEY: process.env.TRELLO_KEY,
  TRELLO_TOKEN: process.env.TRELLO_TOKEN,
  TRELLO_BOARD_ID: process.env.TRELLO_BOARD_ID,
  PORT: parseInt(process.env.PORT, 10),
  GMAIL_CLIENT_ID: process.env.GMAIL_CLIENT_ID,
  GMAIL_CLIENT_SECRET: process.env.GMAIL_CLIENT_SECRET,
  GMAIL_REFRESH_TOKEN: process.env.GMAIL_REFRESH_TOKEN,
  GMAIL_MONITORED_EMAIL: process.env.GMAIL_MONITORED_EMAIL,
  GMAIL_ALERT_GROUP: process.env.GMAIL_ALERT_GROUP,
  GRUPOS_CONFIG: gruposConfig,
  MEMBROS_PADRAO_GLOBAL: membrosPadraoGlobal,
  MEMBRO_LASER: process.env.MEMBRO_LASER,
  MEMBRO_SILK: process.env.MEMBRO_SILK
});
