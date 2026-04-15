#!/usr/bin/env node
/**
 * Script auxiliar para listar IDs de grupos do WhatsApp
 * 
 * Uso:
 * 1. Execute: node scripts/listar-grupos.js
 * 2. Escaneie o QR code com seu WhatsApp
 * 3. Envie uma mensagem em qualquer grupo
 * 4. O ID do grupo aparecerá no terminal
 * 5. Copie o ID para usar no GRUPOS_CONFIG do .env
 */

const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');

console.log('\n📱 Listador de Grupos do WhatsApp\n');

const client = new Client({
  authStrategy: new LocalAuth({ clientId: "listar-grupos" }),
  puppeteer: {
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
      '--no-zygote'
    ],
    navigationTimeout: 60000,
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
  },
  webVersionCache: {
    type: 'remote',
    remotePath: 'https://raw.githubusercontent.com/wppconnect-team/wa-version/main/html/2.2412.54.html'
  }
});

// Gera QR code
client.on('qr', (qr) => {
  console.log('Escaneie o QR Code abaixo com seu WhatsApp:\n');
  qrcode.generate(qr, { small: true });
  console.log('\n');
});

// Quando conectar
client.on('ready', () => {
  console.log('✅ WhatsApp conectado com sucesso!\n');
  console.log('--------------------------------------------------');
  console.log('📋 COMO OBTER OS IDs DOS GRUPOS:');
  console.log('--------------------------------------------------');
  console.log('1. Abra o WhatsApp no seu celular');
  console.log('2. Envie qualquer mensagem nos grupos desejados');
  console.log('3. Os IDs aparecerão aqui automaticamente');
  console.log('4. Copie os IDs para usar no .env');
  console.log('--------------------------------------------------\n');
  console.log('Aguardando mensagens...\n');
});

// Captura mensagens de grupos
client.on('message_create', async (msg) => {
  try {
    const chat = await msg.getChat();
    
    if (chat.isGroup) {
      console.log('📌 GRUPO DETECTADO:');
      console.log(`   Nome: ${chat.name}`);
      console.log(`   ID: ${chat.id._serialized}`);
      console.log(`   Participantes: ${chat.participants.length}`);
      console.log('');
    }
  } catch (error) {
    // Ignora erros silenciosamente
  }
});

// Status de carregamento
client.on('loading_screen', (percent, message) => {
  if (percent < 100) {
    console.log(`⏳ Carregando WhatsApp: ${percent}%`);
  }
});

// Tratamento de erros
client.on('auth_failure', () => {
  console.error('\n❌ Falha na autenticação. Tente escanear o QR code novamente.\n');
  process.exit(1);
});

client.on('disconnected', (reason) => {
  console.log('\n⚠️ WhatsApp desconectado:', reason);
  console.log('Execute o script novamente se necessário.\n');
  process.exit(0);
});

// Inicializa
console.log('Iniciando WhatsApp...\n');
client.initialize();

// Ctrl+C para sair
process.on('SIGINT', () => {
  console.log('\n\n👋 Encerrando...\n');
  client.destroy();
  process.exit(0);
});
