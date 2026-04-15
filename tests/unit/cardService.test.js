const cardService = require('../../services/cardService');
const trelloClient = require('../../integrations/trello/trelloClient');
const db = require('../../utils/db');

jest.mock('../../integrations/trello/trelloClient');
jest.mock('../../utils/db');
jest.mock('../../config', () => ({
  MEMBRO_LASER: 'laser_id',
  MEMBRO_SILK: 'silk_id',
  MEMBROS_PADRAO_GLOBAL: ['global_1', 'global_2']
}));

describe('services/cardService.js', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    db.getMensagens.mockReturnValue([]);
    trelloClient.criarCartao.mockResolvedValue({ id: 'card_123' });
  });
  
  test('deve criar cartão com padrão "👤 Cliente"', async () => {
    const msg = {
      body: '👤 Cliente: João Silva\n⏰ Entrega: hoje',
      id: { _serialized: 'msg_123' },
      author: 'author_1',
      from: 'group_1'
    };
    
    const grupoConfig = {
      nomeIdentificador: 'Test Group',
      idListaTrello: 'list_123',
      membrosPadrao: ['member_1'],
      idMembroMonitorado: 'monitor_1'
    };
    
    await cardService.processarMensagem(msg, grupoConfig);
    
    expect(trelloClient.criarCartao).toHaveBeenCalledWith(
      expect.objectContaining({
        nome: 'João Silva',
        idLista: 'list_123'
      })
    );
    
    expect(db.addMensagem).toHaveBeenCalledWith('msg_123');
  });
  
  test('deve adicionar membro laser quando texto contém "laser"', async () => {
    const msg = {
      body: '👤 Cliente: Test\nPreciso de gravação laser',
      id: { _serialized: 'msg_456' },
      author: 'author_1',
      from: 'group_1'
    };
    
    const grupoConfig = {
      idListaTrello: 'list_123',
      membrosPadrao: ['member_1']
    };
    
    await cardService.processarMensagem(msg, grupoConfig);
    
    expect(trelloClient.criarCartao).toHaveBeenCalledWith(
      expect.objectContaining({
        membros: expect.arrayContaining(['laser_id'])
      })
    );
  });
  
  test('deve adicionar membro silk quando texto contém "silk"', async () => {
    const msg = {
      body: '👤 Cliente: Test\nPreciso de serigrafia silk',
      id: { _serialized: 'msg_789' },
      author: 'author_1',
      from: 'group_1'
    };
    
    const grupoConfig = {
      idListaTrello: 'list_123',
      membrosPadrao: ['member_1']
    };
    
    await cardService.processarMensagem(msg, grupoConfig);
    
    expect(trelloClient.criarCartao).toHaveBeenCalledWith(
      expect.objectContaining({
        membros: expect.arrayContaining(['silk_id'])
      })
    );
  });
  
  test('não deve processar mensagem já registrada no DB', async () => {
    db.getMensagens.mockReturnValue(['msg_existing']);
    
    const msg = {
      body: '👤 Cliente: Test',
      id: { _serialized: 'msg_existing' },
      author: 'author_1',
      from: 'group_1'
    };
    
    const grupoConfig = {
      idListaTrello: 'list_123',
      membrosPadrao: []
    };
    
    await cardService.processarMensagem(msg, grupoConfig);
    
    expect(trelloClient.criarCartao).not.toHaveBeenCalled();
  });
  
  test('deve incluir membros padrão globais', async () => {
    const msg = {
      body: '👤 Cliente: Test',
      id: { _serialized: 'msg_global' },
      author: 'author_1',
      from: 'group_1'
    };
    
    const grupoConfig = {
      idListaTrello: 'list_123',
      membrosPadrao: ['member_1']
    };
    
    await cardService.processarMensagem(msg, grupoConfig);
    
    expect(trelloClient.criarCartao).toHaveBeenCalledWith(
      expect.objectContaining({
        membros: expect.arrayContaining(['global_1', 'global_2', 'member_1'])
      })
    );
  });
});
