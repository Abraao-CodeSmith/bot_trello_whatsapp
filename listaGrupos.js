const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');



// const client = new Client({
//     authStrategy: new LocalAuth({ clientId: "bot-final-reset" }), // Mudamos o ID para forçar novo login limpo
//     puppeteer: {
//         headless: true,
//         args: [
//             '--no-sandbox',
//             '--disable-setuid-sandbox',
//             '--disable-dev-shm-usage',
//             '--disable-accelerated-2d-canvas',
//             '--no-first-run',
//             '--no-zygote',
//             '--disable-gpu'
//         ],
//         // Isso ajuda o WhatsApp a confiar na conexão
//         userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
//     },
//     // Força o uso de uma versão web estável
//     webVersionCache: {
//         type: 'remote',
//         remotePath: 'https://raw.githubusercontent.com/wppconnect-team/wa-version/main/html/2.2412.54.html'
//     }
// } );

const client = new Client({
    authStrategy: new LocalAuth({ clientId: "bot-final-reset" }),
    puppeteer: {
        headless: true,
        args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-gpu',
            '--no-zygote'
        ],
        // Aumenta o tempo limite para 60 segundos (60000ms)
        navigationTimeout: 60000, 
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    },
    webVersionCache: {
        type: 'remote',
        remotePath: 'https://raw.githubusercontent.com/wppconnect-team/wa-version/main/html/2.2412.54.html'
    }
} );

client.on('ready', () => {
    console.log('✅ BOT ESTÁ ONLINE E CONECTADO!');
    console.log('--------------------------------------------------');
    console.log('👉 PARA PEGAR O ID DOS GRUPOS AGORA:');
    console.log('1. Abra o seu WhatsApp no celular.');
    console.log('2. Envie qualquer mensagem nos grupos que você quer usar.');
    console.log('3. O ID aparecerá aqui no terminal na mesma hora!');
    console.log('--------------------------------------------------');
});

// Este evento captura TUDO o que acontece, inclusive o que você envia
client.on('message_create', async (msg) => {
    const chat = await msg.getChat();
    
    if (chat.isGroup) {
        console.log(`\n📌 GRUPO DETECTADO:`);
        console.log(`Nome: ${chat.name}`);
        console.log(`ID: ${chat.id._serialized}`);
        console.log(`Mensagem: ${msg.body}`);
        console.log('-----------------------');
    }
});
// Este evento mostra se o navegador está ocupado ou mudando de estado
client.on('loading_screen', (percent, message) => {
    console.log('⏳ CARREGANDO WHATSAPP:', percent, '% -', message);
});

// Gera o QR Code no terminal para o usuário escanear
client.on('qr', (qr) => {
    console.log('Escaneie o QR Code abaixo com o seu WhatsApp:');
    qrcode.generate(qr, { small: true });
});

// Quando o cliente estiver pronto
// client.on('ready', async () => {
//     console.log('✅ Cliente conectado com sucesso!');
    
//     try {
//         console.log('🔍 Buscando grupos de forma rápida...');
        
//         // Em vez de getChats(), vamos usar uma busca mais direta
//         const chats = await client.getChats();
        
//         // Se getChats ainda travar, podemos tentar filtrar apenas os que o navegador já carregou
//         const groups = chats.filter(chat => chat.isGroup);

//         if (groups.length === 0) {
//             console.log('⚠️ Nenhum grupo carregado ainda. Tentando método alternativo...');
//             // Método alternativo: buscar apenas os chats recentes
//             // Mas vamos focar em dar um feedback visual
//         }

//         console.log('\n--- Lista de Grupos ---');
//         groups.forEach((group, index) => {
//             console.log(`${index + 1}. Nome: ${group.name} | ID: ${group.id._serialized}`);
//         });
        
//         console.log('\n🚀 Pronto! Se a lista acima estiver vazia, aguarde 1 minuto e envie uma mensagem em qualquer grupo pelo seu celular, o ID aparecerá aqui embaixo:');

//     } catch (error) {
//         console.error('❌ Erro:', error);
//     }
// });

// ESTA É A MELHOR FORMA: Capturar o ID quando alguém fala ou quando você fala
client.on('message_create', async (msg) => {
    const chat = await msg.getChat();
    if (chat.isGroup) {
        console.log(`\n📢 Grupo Detectado (Mensagem Recente):`);
        console.log(`Nome: ${chat.name}`);
        console.log(`ID: ${chat.id._serialized}`);
        console.log('-----------------------');
    }
});

client.initialize();
