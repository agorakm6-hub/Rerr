// Получить строку сессии: node login.js (запускается один раз на своём устройстве)
const readline = require('readline/promises');
const { TelegramClient } = require('telegram');
const { StringSession } = require('telegram/sessions');
(async () => {
  const io = readline.createInterface({ input: process.stdin, output: process.stdout });
  const ask = q => io.question(q).then(s => s.trim());
  const client = new TelegramClient(new StringSession(''), Number(await ask('API_ID: ')), await ask('API_HASH: '), { connectionRetries: 5 });
  await client.start({ phoneNumber: () => ask('Телефон (+...): '), phoneCode: () => ask('Код из Telegram: '),
    password: () => ask('Пароль 2FA: '), onError: e => console.error(e.message) });
  console.log('\nTG_SESSION (никому не показывать):\n' + client.session.save());
  await client.disconnect(); io.close(); process.exit(0);
})();
