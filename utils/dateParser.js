const { addDays, nextDay, isBefore, startOfDay, setHours, setMinutes } = require('date-fns');

const diasSemana = {
  'domingo': 0,
  'segunda': 1,
  'terça': 2,
  'terca': 2,
  'quarta': 3,
  'quinta': 4,
  'sexta': 5,
  'sábado': 6,
  'sabado': 6
};

function parseDate(texto) {
  const agora = new Date();
  let dataFinal = setMinutes(setHours(agora, 18), 0);
  
  // Extrai a expressão de data
  const regexData = /⏰\s*(?:Entrega|Para):\s*(.*)/i;
  const match = texto.match(regexData);
  
  if (!match) {
    return dataFinal.toISOString();
  }
  
  const infoData = match[1].toLowerCase().trim();
  
  // Parsing de "hoje" ou "hj"
  if (infoData.includes('hoje') || infoData.includes('hj')) {
    dataFinal = agora;
  }
  // Parsing de "amanhã" ou "amanha"
  else if (infoData.includes('amanhã') || infoData.includes('amanha')) {
    dataFinal = addDays(agora, 1);
  }
  // Parsing de dias da semana
  else {
    let achouDia = false;
    for (let dia in diasSemana) {
      if (infoData.includes(dia)) {
        dataFinal = nextDay(agora, diasSemana[dia]);
        achouDia = true;
        break;
      }
    }
    
    // Parsing de formato DD/MM ou DD.MM
    if (!achouDia) {
      const matchDDMM = infoData.match(/(\d{1,2})[\/\.](\d{1,2})/);
      if (matchDDMM) {
        const dia = parseInt(matchDDMM[1]);
        const mes = parseInt(matchDDMM[2]) - 1;
        dataFinal = new Date(agora.getFullYear(), mes, dia);
        
        // Se a data já passou, usa o ano seguinte
        if (isBefore(dataFinal, startOfDay(agora))) {
          dataFinal.setFullYear(agora.getFullYear() + 1);
        }
      }
    }
  }
  
  // Parsing de horário HH:MM ou HHhMM
  const matchHora = infoData.match(/(\d{1,2})[:h](\d{2})?/);
  if (matchHora) {
    const hora = parseInt(matchHora[1]);
    const min = matchHora[2] ? parseInt(matchHora[2]) : 0;
    dataFinal = setMinutes(setHours(dataFinal, hora), min);
  } else {
    // Fallback: 18:00
    dataFinal = setMinutes(setHours(dataFinal, 18), 0);
  }
  
  return dataFinal.toISOString();
}

module.exports = {
  parseDate
};
