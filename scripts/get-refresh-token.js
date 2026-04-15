#!/usr/bin/env node
/**
 * Script auxiliar para obter o refresh token do Gmail OAuth2
 * 
 * Uso:
 * 1. Configure GMAIL_CLIENT_ID e GMAIL_CLIENT_SECRET no .env
 * 2. Execute: node scripts/get-refresh-token.js
 * 3. Siga as instruções no terminal
 * 4. Copie o refresh_token gerado para o .env
 */

require('dotenv').config();
const { google } = require('googleapis');
const readline = require('readline');

// Valida que as credenciais estão configuradas
if (!process.env.GMAIL_CLIENT_ID || !process.env.GMAIL_CLIENT_SECRET) {
  console.error('❌ Erro: Configure GMAIL_CLIENT_ID e GMAIL_CLIENT_SECRET no arquivo .env primeiro!');
  process.exit(1);
}

const oauth2Client = new google.auth.OAuth2(
  process.env.GMAIL_CLIENT_ID,
  process.env.GMAIL_CLIENT_SECRET,
  'http://localhost:3000/oauth2callback'
);

const SCOPES = ['https://www.googleapis.com/auth/gmail.modify'];

const authUrl = oauth2Client.generateAuthUrl({
  access_type: 'offline',
  scope: SCOPES,
  prompt: 'consent'
});

console.log('\n📧 Gerador de Refresh Token do Gmail\n');
console.log('1. Abra esta URL no navegador:');
console.log('----------------------------------------');
console.log(authUrl);
console.log('----------------------------------------\n');
console.log('2. Autorize o acesso à sua conta Gmail');
console.log('3. Copie o código de autorização que aparecerá\n');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

rl.question('Cole o código de autorização aqui: ', async (code) => {
  try {
    const { tokens } = await oauth2Client.getToken(code);
    
    if (!tokens.refresh_token) {
      console.error('\n❌ Erro: Nenhum refresh_token foi retornado.');
      console.error('Tente revogar o acesso em https://myaccount.google.com/permissions e execute novamente.');
      rl.close();
      return;
    }
    
    console.log('\n✅ Refresh Token gerado com sucesso!\n');
    console.log('Adicione esta linha ao seu arquivo .env:');
    console.log('----------------------------------------');
    console.log(`GMAIL_REFRESH_TOKEN=${tokens.refresh_token}`);
    console.log('----------------------------------------\n');
    
  } catch (error) {
    console.error('\n❌ Erro ao obter token:', error.message);
    console.error('\nVerifique se:');
    console.error('- O código foi copiado corretamente');
    console.error('- As credenciais no .env estão corretas');
    console.error('- A API do Gmail está ativada no Google Cloud Console');
  }
  rl.close();
});
