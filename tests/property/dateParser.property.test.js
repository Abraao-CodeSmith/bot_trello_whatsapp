const fc = require('fast-check');
const { parseDate } = require('../../utils/dateParser');

// Feature: whatsapp-trello-bot-refactor, Property 3: dateParser retorna ISO 8601 para qualquer input válido
describe('Property Tests: dateParser', () => {
  test('P3: deve retornar ISO 8601 para qualquer expressão de data válida', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          fc.constant('hoje'),
          fc.constant('hj'),
          fc.constant('amanhã'),
          fc.constant('amanha'),
          fc.constantFrom('segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo')
        ),
        (expressao) => {
          const texto = `⏰ Entrega: ${expressao}`;
          const resultado = parseDate(texto);
          
          // Verifica se é ISO 8601 válido
          const data = new Date(resultado);
          expect(data).toBeInstanceOf(Date);
          expect(isNaN(data.getTime())).toBe(false);
          expect(resultado).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
        }
      ),
      { numRuns: 100 }
    );
  });
  
  // Feature: whatsapp-trello-bot-refactor, Property 4: dia da semana retorna próxima ocorrência
  test('P4: dia da semana deve retornar próxima ocorrência', () => {
    const diasSemana = {
      'domingo': 0,
      'segunda': 1,
      'terça': 2,
      'quarta': 3,
      'quinta': 4,
      'sexta': 5,
      'sábado': 6
    };
    
    fc.assert(
      fc.property(
        fc.constantFrom(...Object.keys(diasSemana)),
        (dia) => {
          const texto = `⏰ Entrega: ${dia}`;
          const resultado = parseDate(texto);
          const data = new Date(resultado);
          const hoje = new Date();
          
          // Verifica se o dia da semana está correto
          expect(data.getDay()).toBe(diasSemana[dia]);
          
          // Verifica se é maior ou igual à data atual
          expect(data >= hoje || Math.abs(data - hoje) < 86400000).toBe(true);
        }
      ),
      { numRuns: 100 }
    );
  });
  
  // Feature: whatsapp-trello-bot-refactor, Property 5: formato DD/MM preserva dia e mês
  test('P5: formato DD/MM deve preservar dia e mês', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 28 }),
        fc.integer({ min: 1, max: 12 }),
        (dia, mes) => {
          const texto = `⏰ Entrega: ${dia}/${mes}`;
          const resultado = parseDate(texto);
          const data = new Date(resultado);
          
          expect(data.getDate()).toBe(dia);
          expect(data.getMonth()).toBe(mes - 1); // 0-indexed
        }
      ),
      { numRuns: 100 }
    );
  });
  
  // Feature: whatsapp-trello-bot-refactor, Property 6: horário é aplicado corretamente
  test('P6: horário deve ser aplicado corretamente', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 23 }),
        fc.integer({ min: 0, max: 59 }),
        (hora, minuto) => {
          const texto = `⏰ Entrega: hoje ${hora}:${minuto.toString().padStart(2, '0')}`;
          const resultado = parseDate(texto);
          const data = new Date(resultado);
          
          expect(data.getHours()).toBe(hora);
          expect(data.getMinutes()).toBe(minuto);
        }
      ),
      { numRuns: 100 }
    );
  });
});
