const fc = require('fast-check');
const fs = require('fs');
const path = require('path');

const DB_FILE = path.join(process.cwd(), 'processados.json');
const EMAILS_DB_FILE = path.join(process.cwd(), 'emails_processados.json');

// Feature: whatsapp-trello-bot-refactor, Property 15: DB — round trip de persistência
describe('Property Tests: DB', () => {
  beforeEach(() => {
    if (fs.existsSync(DB_FILE)) fs.unlinkSync(DB_FILE);
    if (fs.existsSync(EMAILS_DB_FILE)) fs.unlinkSync(EMAILS_DB_FILE);
    jest.resetModules();
  });
  
  afterEach(() => {
    if (fs.existsSync(DB_FILE)) fs.unlinkSync(DB_FILE);
    if (fs.existsSync(EMAILS_DB_FILE)) fs.unlinkSync(EMAILS_DB_FILE);
  });
  
  test('P15: round trip de persistência para mensagens', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 50 }),
        (id) => {
          const db = require('../../utils/db');
          db.init();
          
          db.addMensagem(id);
          const mensagens = db.getMensagens();
          
          expect(mensagens).toContain(id);
        }
      ),
      { numRuns: 100 }
    );
  });
  
  test('P15: round trip de persistência para ações Trello', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 50 }),
        (id) => {
          const db = require('../../utils/db');
          db.init();
          
          db.addAcaoTrello(id);
          const acoes = db.getAcoesTrello();
          
          expect(acoes).toContain(id);
        }
      ),
      { numRuns: 100 }
    );
  });
  
  test('P15: round trip de persistência para emails', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 50 }),
        (id) => {
          const db = require('../../utils/db');
          db.init();
          
          db.addEmailProcessado(id);
          const emails = db.getEmailsProcessados();
          
          expect(emails.has(id)).toBe(true);
        }
      ),
      { numRuns: 100 }
    );
  });
});
