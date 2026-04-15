const pino = require('pino');

// Determina o formato de log baseado no ambiente
const isProduction = process.env.NODE_ENV === 'production';

// Configuração do logger
const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  timestamp: () => `,"time":"${new Date().toISOString()}"`,
  formatters: {
    level: (label) => {
      return { level: label };
    }
  },
  // Em produção, emite JSON; caso contrário, usa formato legível
  transport: !isProduction ? {
    target: 'pino-pretty',
    options: {
      colorize: true,
      translateTime: 'SYS:standard',
      ignore: 'pid,hostname'
    }
  } : undefined
});

module.exports = {
  info: (msg, context) => logger.info(context || {}, msg),
  warn: (msg, context) => logger.warn(context || {}, msg),
  error: (msg, context) => logger.error(context || {}, msg),
  debug: (msg, context) => logger.debug(context || {}, msg)
};
