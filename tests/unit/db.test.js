const fs = require('fs');
const path = require('path');
const db = require('../../utils/db');

const DB_FILE = path.join(process.cwd(), 'processados.json');
const EMAILS_DB_FILE = path.join(process.cwd(), 'emails_processados.json');

describe('utils/db.js', () => {
  beforeEach(() => {
    // Remove arquivos de teste se existirem
    if (fs.existsSync(DB_FILE)) fs.unlinkSync(DB_FILE);
    if (fs.existsSync(EMAILS_DB_FILE)) fs.unlinkSync(EMAILS_DB_FILE);
  });
  
  afterEach(() => {
    // Limpa arquivos de teste
    if (fs.existsSync(DB_FILE)) fs.unlinkSync(DB_FILE);
    if (fs.existsSync(EMAILS_DB_FILE)) fs.unlinkSync(EMAILS_DB_FILE);
  });
  
  test('init deve criar arquivos se não existirem', () => {
    db.init();
    
    expect(fs.existsSync(DB_FILE)).toBe(true);
    expect(fs.existsSync(EMAILS_DB_FILE)).toBe(true);
  });
  
  test('addMensagem deve adicionar ID e persistir', () => {
    db.init();
    
    db.addMensagem('msg_123');
    
    const mensagens = db.getMensagens();
    expect(mensagens).toContain('msg_123');
    
    // Verifica persistência
    const fileContent = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
    expect(fileContent.mensagens).toContain('msg_123');
  });
  
  test('addAcaoTrello deve adicionar ID e persistir', () => {
    db.init();
    
    db.addAcaoTrello('action_456');
    
    const acoes = db.getAcoesTrello();
    expect(acoes).toContain('action_456');
    
    // Verifica persistência
    const fileContent = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
    expect(fileContent.acoesTrello).toContain('action_456');
  });
  
  test('addEmailProcessado deve adicionar ID e persistir', () => {
    db.init();
    
    db.addEmailProcessado('email_789');
    
    const emails = db.getEmailsProcessados();
    expect(emails.has('email_789')).toBe(true);
    
    // Verifica persistência
    const fileContent = JSON.parse(fs.readFileSync(EMAILS_DB_FILE, 'utf-8'));
    expect(fileContent.emails).toContain('email_789');
  });
  
  test('deve usar indentação de 2 espaços', () => {
    db.init();
    db.addMensagem('test');
    
    const fileContent = fs.readFileSync(DB_FILE, 'utf-8');
    expect(fileContent).toContain('  '); // Verifica indentação
  });
  
  test('não deve adicionar IDs duplicados', () => {
    db.init();
    
    db.addMensagem('msg_123');
    db.addMensagem('msg_123');
    
    const mensagens = db.getMensagens();
    expect(mensagens.filter(id => id === 'msg_123').length).toBe(1);
  });
});
