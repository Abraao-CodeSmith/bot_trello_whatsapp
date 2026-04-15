const logger = require('../../utils/logger');

describe('utils/logger.js', () => {
  let consoleOutput = [];
  let originalLog;
  
  beforeEach(() => {
    consoleOutput = [];
    originalLog = console.log;
    console.log = (msg) => consoleOutput.push(msg);
  });
  
  afterEach(() => {
    console.log = originalLog;
  });
  
  test('deve ter métodos info, warn, error, debug', () => {
    expect(typeof logger.info).toBe('function');
    expect(typeof logger.warn).toBe('function');
    expect(typeof logger.error).toBe('function');
    expect(typeof logger.debug).toBe('function');
  });
  
  test('info deve aceitar mensagem e contexto', () => {
    expect(() => {
      logger.info('Test message', { key: 'value' });
    }).not.toThrow();
  });
  
  test('warn deve aceitar mensagem e contexto', () => {
    expect(() => {
      logger.warn('Warning message', { key: 'value' });
    }).not.toThrow();
  });
  
  test('error deve aceitar mensagem e contexto', () => {
    expect(() => {
      logger.error('Error message', { key: 'value' });
    }).not.toThrow();
  });
  
  test('debug deve aceitar mensagem e contexto', () => {
    expect(() => {
      logger.debug('Debug message', { key: 'value' });
    }).not.toThrow();
  });
});
