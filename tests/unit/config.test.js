const path = require('path');

describe('config/index.js', () => {
  let originalEnv;
  
  beforeEach(() => {
    originalEnv = { ...process.env };
    process.env.NODE_ENV = 'test';
    // Limpa o cache dos módulos
    delete require.cache[require.resolve('../../config')];
  });
  
  afterEach(() => {
    process.env = originalEnv;
    delete require.cache[require.resolve('../../config')];
  });
  
  test('deve lançar erro quando variável obrigatória está ausente', () => {
    delete require.cache[require.resolve('../../config')];
    
    // Limpa todas as variáveis de ambiente relacionadas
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
  
  test('deve lançar erro quando GRUPOS_CONFIG contém JSON inválido', () => {
    delete require.cache[require.resolve('../../config')];
    
    process.env.TRELLO_KEY = 'test_key';
    process.env.TRELLO_TOKEN = 'test_token';
    process.env.TRELLO_BOARD_ID = 'test_board';
    process.env.PORT = '3000';
    process.env.GMAIL_CLIENT_ID = 'test_client_id';
    process.env.GMAIL_CLIENT_SECRET = 'test_secret';
    process.env.GMAIL_REFRESH_TOKEN = 'test_refresh';
    process.env.GMAIL_MONITORED_EMAIL = 'test@example.com';
    process.env.GMAIL_ALERT_GROUP = 'test_group';
    process.env.MEMBRO_LASER = 'laser_id';
    process.env.MEMBRO_SILK = 'silk_id';
    process.env.GRUPOS_CONFIG = '{invalid json}';
    
    expect(() => {
      require('../../config');
    }).toThrow(/GRUPOS_CONFIG contém JSON inválido/);
  });
  
  test('deve exportar objeto imutável', () => {
    delete require.cache[require.resolve('../../config')];
    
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
    delete process.env.MEMBROS_PADRAO_GLOBAL; // Garante que não está definido
    
    const config = require('../../config');
    
    // Verifica que o objeto está congelado
    expect(Object.isFrozen(config)).toBe(true);
    
    // Tenta modificar e verifica que não mudou
    const originalValue = config.TRELLO_KEY;
    config.TRELLO_KEY = 'modified';
    expect(config.TRELLO_KEY).toBe(originalValue);
  });
  
  test('deve retornar array vazio quando MEMBROS_PADRAO_GLOBAL não está definido', () => {
    delete require.cache[require.resolve('../../config')];
    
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
    delete process.env.MEMBROS_PADRAO_GLOBAL;
    
    const config = require('../../config');
    
    expect(Array.isArray(config.MEMBROS_PADRAO_GLOBAL)).toBe(true);
  });
});
