const { parseDate } = require('../../utils/dateParser');
const { format, addDays, nextDay } = require('date-fns');

describe('utils/dateParser.js', () => {
  test('deve retornar data atual às 18:00 quando não há expressão de data', () => {
    const texto = 'Mensagem sem data';
    const resultado = parseDate(texto);
    const data = new Date(resultado);
    
    expect(data.getHours()).toBe(18);
    expect(data.getMinutes()).toBe(0);
  });
  
  test('deve parsear "hoje" corretamente', () => {
    const texto = '⏰ Entrega: hoje';
    const resultado = parseDate(texto);
    const data = new Date(resultado);
    const hoje = new Date();
    
    expect(data.getDate()).toBe(hoje.getDate());
    expect(data.getMonth()).toBe(hoje.getMonth());
  });
  
  test('deve parsear "amanhã" corretamente', () => {
    const texto = '⏰ Para: amanhã';
    const resultado = parseDate(texto);
    const data = new Date(resultado);
    const amanha = addDays(new Date(), 1);
    
    expect(data.getDate()).toBe(amanha.getDate());
    expect(data.getMonth()).toBe(amanha.getMonth());
  });
  
  test('deve parsear dia da semana corretamente', () => {
    const texto = '⏰ Entrega: segunda';
    const resultado = parseDate(texto);
    const data = new Date(resultado);
    
    expect(data.getDay()).toBe(1); // Segunda-feira
  });
  
  test('deve parsear formato DD/MM corretamente', () => {
    const texto = '⏰ Entrega: 25/12';
    const resultado = parseDate(texto);
    const data = new Date(resultado);
    
    expect(data.getDate()).toBe(25);
    expect(data.getMonth()).toBe(11); // Dezembro (0-indexed)
  });
  
  test('deve parsear horário HH:MM corretamente', () => {
    const texto = '⏰ Entrega: hoje 14:30';
    const resultado = parseDate(texto);
    const data = new Date(resultado);
    
    expect(data.getHours()).toBe(14);
    expect(data.getMinutes()).toBe(30);
  });
  
  test('deve parsear horário HHhMM corretamente', () => {
    const texto = '⏰ Para: amanhã 16h45';
    const resultado = parseDate(texto);
    const data = new Date(resultado);
    
    expect(data.getHours()).toBe(16);
    expect(data.getMinutes()).toBe(45);
  });
  
  test('deve retornar ISO 8601', () => {
    const texto = '⏰ Entrega: hoje';
    const resultado = parseDate(texto);
    
    expect(() => new Date(resultado)).not.toThrow();
    expect(resultado).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
  });
});
