const fs = require('fs');
const path = require('path');

const DB_FILE = path.join(process.cwd(), 'processados.json');
const EMAILS_DB_FILE = path.join(process.cwd(), 'emails_processados.json');

let db = null;
let dbEmails = null;
let emailsProcessados = null;

function init() {
  // Inicializa processados.json
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify({ mensagens: [], acoesTrello: [] }, null, 2));
  }
  db = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
  
  // Garante que acoesTrello existe
  if (!db.acoesTrello) {
    db.acoesTrello = [];
  }
  
  // Inicializa emails_processados.json
  if (!fs.existsSync(EMAILS_DB_FILE)) {
    fs.writeFileSync(EMAILS_DB_FILE, JSON.stringify({ emails: [] }, null, 2));
  }
  dbEmails = JSON.parse(fs.readFileSync(EMAILS_DB_FILE, 'utf-8'));
  emailsProcessados = new Set(dbEmails.emails || []);
}

function salvarDB() {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

function salvarEmailsDB() {
  dbEmails.emails = Array.from(emailsProcessados);
  fs.writeFileSync(EMAILS_DB_FILE, JSON.stringify(dbEmails, null, 2));
}

function getMensagens() {
  return db.mensagens;
}

function addMensagem(id) {
  if (!db.mensagens.includes(id)) {
    db.mensagens.push(id);
    salvarDB();
  }
}

function getAcoesTrello() {
  return db.acoesTrello;
}

function addAcaoTrello(id) {
  if (!db.acoesTrello.includes(id)) {
    db.acoesTrello.push(id);
    salvarDB();
  }
}

function getEmailsProcessados() {
  return emailsProcessados;
}

function addEmailProcessado(id) {
  emailsProcessados.add(id);
  salvarEmailsDB();
}

module.exports = {
  init,
  getMensagens,
  addMensagem,
  getAcoesTrello,
  addAcaoTrello,
  getEmailsProcessados,
  addEmailProcessado
};
