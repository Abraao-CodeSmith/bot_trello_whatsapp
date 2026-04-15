const axios = require('axios');
const trelloClient = require('../../integrations/trello/trelloClient');

jest.mock('axios');
jest.mock('../../config', () => ({
  TRELLO_KEY: 'test_key',
  TRELLO_TOKEN: 'test_token',
  TRELLO_BOARD_ID: 'test_board'
}));

describe('integrations/trello/trelloClient.js', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });
  
  test('criarCartao deve incluir key e token na URL', async () => {
    axios.post.mockResolvedValue({ data: { id: 'card_123' } });
    
    await trelloClient.criarCartao({
      nome: 'Test Card',
      desc: 'Description',
      dataEntrega: '2024-01-01T00:00:00Z',
      idLista: 'list_123',
      membros: ['member_1']
    });
    
    expect(axios.post).toHaveBeenCalled();
    const url = axios.post.mock.calls[0][0];
    expect(url).toContain('key=test_key');
    expect(url).toContain('token=test_token');
  });
  
  test('deve fazer retry em HTTP 429', async () => {
    axios.get
      .mockRejectedValueOnce({ response: { status: 429 } })
      .mockRejectedValueOnce({ response: { status: 429 } })
      .mockResolvedValueOnce({ data: [] });
    
    jest.useFakeTimers();
    
    const promise = trelloClient.listarCardsLista('list_123');
    
    // Avança os timers para simular os delays
    await jest.advanceTimersByTimeAsync(10000);
    await jest.advanceTimersByTimeAsync(10000);
    
    const result = await promise;
    
    expect(axios.get).toHaveBeenCalledTimes(3);
    expect(result).toEqual([]);
    
    jest.useRealTimers();
  });
  
  test('deve lançar erro imediatamente para HTTP 4xx (exceto 429)', async () => {
    axios.get.mockRejectedValue({ response: { status: 404 } });
    
    await expect(trelloClient.listarCardsLista('list_123')).rejects.toMatchObject({
      response: { status: 404 }
    });
    
    expect(axios.get).toHaveBeenCalledTimes(1);
  });
  
  test('ordenarLista deve ordenar cards por data de entrega', async () => {
    const cards = [
      { id: 'card_2', due: '2024-01-15T00:00:00Z' },
      { id: 'card_1', due: '2024-01-10T00:00:00Z' },
      { id: 'card_3', due: '2024-01-20T00:00:00Z' }
    ];
    
    axios.get.mockResolvedValue({ data: cards });
    axios.put.mockResolvedValue({ data: {} });
    
    jest.useFakeTimers();
    
    const promise = trelloClient.ordenarLista('list_123');
    
    // Avança os timers para os delays entre updates
    await jest.advanceTimersByTimeAsync(1000);
    
    await promise;
    
    expect(axios.put).toHaveBeenCalledTimes(3);
    
    // Verifica ordem: card_1, card_2, card_3
    expect(axios.put.mock.calls[0][1]).toMatchObject({ pos: 1 });
    expect(axios.put.mock.calls[1][1]).toMatchObject({ pos: 2 });
    expect(axios.put.mock.calls[2][1]).toMatchObject({ pos: 3 });
    
    jest.useRealTimers();
  });
});
