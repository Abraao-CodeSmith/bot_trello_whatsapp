const fc = require('fast-check');

// Feature: whatsapp-trello-bot-refactor, Property 1: Config rejeita variáveis ausentes
describe('Property Tests: Config', () => {
  let originalEnv;
  
  beforeEach(() => {
    originalEnv = { ...process.env };
    process.env.NODE_ENV = 'test';
    delete require.cache[require.resolve('../../config')];
  });
  
  afterEach(() => {
    process.env = originalEnv;
    delete require.cache[require.resolve('../../config')];
  });
  
  test('P1: deve rejeitar quando TRELLO_KEY está ausente', () => {
    delete process.env.TRELLO_KEY;
    delete process.env.TRELLO_TOKEN;
    delete process.env.TRELLO_BOARD_ID;
    delete process.env.PORT;
    delete process.env.GMAIL_CLIENT_ID;
    delete process.env.GMAIL_CLIENT_SECRET;
    delete process.env.GMAIL_REFRESH_TOKEN;
    delete process.env.GMAIL_MONITORED_EMAIL;
    delete process.env.GMAIL_ALERT_GROUP;
    delete process.env.GRUPOS_CONFIG;
    delete process.env.MEMBRO_LASER;
    delete process.env.MEMBRO_SILK;
    
    expect(() => {
      require('../../config');
    }).toThrow(/Variável de ambiente obrigatória ausente/);
  });
  
  // Feature: whatsapp-trello-bot-refactor, Property 2: Config exporta objeto imutável
  test('P2: deve exportar objeto imutável', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 20 }),
        (newValue) => {
          // Configura todas as variáveis
          process.env.TRELLO_KEY = 'test_key';
          process.env.TRELLO_TOKEN = 'test_token';
          process.env.TRELLO_BOARD_ID = 'test_board';
          process.env.PORT = '3000';
          process.env.GMAIL_CLIENT_ID = 'test_client_id';
          process.env.GMAIL_CLIENT_SECRET = 'test_secret';
          process.env.GMAIL_REFRESH_TOKEN = 'test_refresh';
          process.env.GMAIL_MONITORED_EMAIL = 'test@example.com';
          process.env.GMAIL_ALERT_GROUP = 'test_group';
          process.env.GRUPOS_CONFIG = '{}';
          process.env.MEMBRO_LASER = 'laser_id';
          process.env.MEMBRO_SILK = 'silk_id';
          
          const config = require('../../config');
          const originalValue = config.TRELLO_KEY;
          
          // Verifica que o objeto está congelado
          expect(Object.isFrozen(config)).toBe(true);
          
          // Tenta modificar
          config.TRELLO_KEY = newValue;
          
          // Verifica que o valor não mudou
          expect(config.TRELLO_KEY).toBe(originalValue);
        }
      ),
      { numRuns: 100 }
    );
  });
});
