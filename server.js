// RedPeach: бот (webhook) + API мини-аппа
const http = require('http'), https = require('https'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { spawn } = require('child_process');
const zlib = require('zlib');
const { Readable } = require('stream');
const TERMS = require('./public/terms');
try { process.loadEnvFile(path.join(__dirname, '.env')); } catch {}
const BOT_TOKEN = process.env.BOT_TOKEN || '';
const PORT = process.env.PORT || 10000;
const EXTERNAL_URL = (process.env.RENDER_EXTERNAL_URL || process.env.WEBHOOK_URL || '').replace(/\/$/, '');
if (!BOT_TOKEN || !EXTERNAL_URL) { console.error('❌ Нужны BOT_TOKEN и RENDER_EXTERNAL_URL (или WEBHOOK_URL)'); process.exit(1); }
const WEBHOOK_PATH = `/bot${BOT_TOKEN}`;
const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET || crypto.randomBytes(24).toString('hex');
const ADMIN_ID = process.env.ADMIN_ID || '6811074441';
const FFMPEG = process.env.FFMPEG_PATH || require('ffmpeg-static');
const MAX_FILE = Number(process.env.MAX_FILE_MB || 200) * 1048576, CHUNK = 4 * 1048576, MAX_SEC = 3 * 60;
const MAX_STORAGE = Number(process.env.MAX_STORAGE_GB || 1000) * 1e9; // предохранитель общего объёма

const store = require('./store');
const { MEDIA, TMP } = store;
const createContests = require('./contest');
let db, timer;
const flush = () => { clearTimeout(timer); timer = null; return store.persist(db).catch(e => { console.error('save:', e.message); save(5000); }); };
const save = (ms = 15000) => { // пачками: каждая запись — это файл в канале
  timer ||= setTimeout(flush, ms);
};
process.on('SIGTERM', () => (db ? flush() : Promise.resolve()).then(() => store.close()).finally(() => process.exit(0)));
process.on('uncaughtException', e => console.error('Uncaught Exception:', e));
process.on('unhandledRejection', e => console.error('Unhandled Rejection:', e));

const hmac = (k, v) => crypto.createHmac('sha256', k).update(v).digest();
const isAdmin = id => String(id) === ADMIN_ID;
const find = id => db.videos.find(v => v.id === id);

// ====== TELEGRAM ======
const api = (method, body) => fetch(`https://api.telegram.org/bot${BOT_TOKEN}/${method}`, body instanceof FormData ? { method: 'POST', body }
  : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
  .then(r => r.json()).then(r => { if (!r.ok) console.error(method, r.description); return r; })
  .catch(e => { console.error(method, e.message); return { ok: false }; });
const say = (chat_id, text, extra = {}) => api('sendMessage', { chat_id, text, link_preview_options: { is_disabled: true }, ...extra });

const T = {
  ru: { ask: 'Вам есть 18 лет?', yes: 'Да, войти', no: 'Нет, выйти', enter: 'Вход в RedPeach', open: 'Открыть RedPeach', bye: 'Доступ закрыт. Раздел только для совершеннолетних.', failed: 'Не получилось опубликовать', long: 'Видео длиннее 3 минут', bad: 'Файл не похож на видео', err: 'ошибка обработки' },
  en: { ask: 'Are you 18 or older?', yes: 'Yes, enter', no: 'No, leave', enter: 'Enter RedPeach', open: 'Open RedPeach', bye: 'Access denied. Adults only.', failed: 'Could not publish', long: 'The video is longer than 3 minutes', bad: 'This file is not a video', err: 'processing error' },
  uk: { ask: 'Вам є 18 років?', yes: 'Так, увійти', no: 'Ні, вийти', enter: 'Вхід у RedPeach', open: 'Відкрити RedPeach', bye: 'Доступ закрито. Лише для повнолітніх.', failed: 'Не вдалося опублікувати', long: 'Відео довше за 3 хвилини', bad: 'Файл не схожий на відео', err: 'помилка обробки' },
  ro: { ask: 'Ai cel puțin 18 ani?', yes: 'Da, intră', no: 'Nu, ieși', enter: 'Intrare în RedPeach', open: 'Deschide RedPeach', bye: 'Acces refuzat. Doar pentru adulți.', failed: 'Nu s-a putut publica', long: 'Videoclipul depășește 3 minute', bad: 'Fișierul nu este un videoclip', err: 'eroare de procesare' }
};
const EMOJI = { ask: { id: '5422542669584800702', alt: '🔞' }, done: { id: '5424998570539373838', alt: '🔥' } };
async function loadEmoji() {
  const r = await api('getCustomEmojiStickers', { custom_emoji_ids: Object.values(EMOJI).map(e => e.id) });
  for (const s of r.result || []) { const e = Object.values(EMOJI).find(x => x.id === s.custom_emoji_id); if (e && s.emoji) e.alt = s.emoji; }
}
async function sendEmoji(chat_id, e, rest = '', extra = {}) {
  const r = await say(chat_id, e.alt + rest, { ...extra, entities: [{ type: 'custom_emoji', offset: 0, length: e.alt.length, custom_emoji_id: e.id }] });
  if (!r.ok) await say(chat_id, e.alt + rest, extra);
}

// ====== УДАЛЕНИЕ И БАН ======
const filesOf = v => [...new Set([v.file, v.thumb, v.raw].filter(Boolean))];
const dropFiles = v => Promise.all(filesOf(v).map(f => store.del(f).catch(e => console.error('delete:', e.message))));
function removeVideo(v) {
  const i = db.videos.indexOf(v);
  if (i >= 0) db.videos.splice(i, 1);
  dropFiles(v);
  save();
}
function ban(uid) {
  if (isAdmin(uid)) return false;
  db.banned[uid] = Date.now();
  for (const v of db.videos.filter(v => String(v.owner) === String(uid))) removeVideo(v);
  for (const v of db.videos) {
    v.comments = v.comments.filter(c => String(c.uid) !== String(uid));
    v.comments = v.comments.filter(c => !c.to || v.comments.some(p => p.id === c.to));
  }
  dropAvatar(db.prof[uid]); delete db.prof[uid]; delete db.subs[uid];
  for (const u in db.subs) db.subs[u] = db.subs[u].filter(x => x !== String(uid));
  for (const [id, u] of uploads) if (String(u.owner) === String(uid)) dropUpload(id);
  save();
  contests.banned().catch(e => console.error('contest:', e.message));
  return true;
}

const modButtons = v => ({ inline_keyboard: [
  [{ text: '🗑 Удалить ролик', callback_data: 'del:' + v.id }, { text: '⛔ Бан автора', callback_data: 'ban:' + v.id }],
  [{ text: '✅ Оставить', callback_data: 'keep:' + v.id }]] });
// жалоба приходит вместе с самим файлом; Bot API принимает от бота до 50 МБ
async function sendReport(v, by, reason) {
  const link = fileUrl(v.file, 7 * 864e5, true);
  const caption = `🚩 Жалоба: ${v.title}\nАвтор: ${v.owner}\nОт: ${by}\nПричина: ${reason}\nПолный файл (7 дней): ${link}`.slice(0, 1024);
  let file = path.join(MEDIA, v.file), clip, copy;
  if (!fs.existsSync(file)) {
    copy = path.join(TMP, 'r-' + v.file);
    file = await store.get(v.file, copy).then(() => copy, e => { console.error('report file:', e.message); return null; });
  }
  if (file && v.kind === 'video' && fs.statSync(file).size > 49e6) {
    clip = path.join(TMP, v.id + '-clip.mp4');
    file = await run(['-y', '-i', file, '-c', 'copy', '-fs', '45M', clip]).then(() => clip, () => null);
  }
  let ok = false;
  if (file) {
    const form = new FormData(), field = v.kind === 'photo' ? 'photo' : 'video';
    form.set('chat_id', ADMIN_ID); form.set('caption', caption); form.set('reply_markup', JSON.stringify(modButtons(v)));
    form.set(field, await fs.openAsBlob(file), field === 'photo' ? 'file.jpg' : 'file.mp4');
    ok = (await api(field === 'photo' ? 'sendPhoto' : 'sendVideo', form)).ok;
  }
  if (!ok) await say(ADMIN_ID, caption, { reply_markup: modButtons(v) });
  for (const f of [clip, copy]) if (f) fs.rmSync(f, { force: true });
}

const contests = createContests({ api, say, save, flush, ADMIN_ID, getDb: () => db, audience: () => audience(), botName: () => loadBotName(),
  videoLink: v => fileUrl(v.file, 7 * 864e5, true), openButton: uid => ({ reply_markup: { inline_keyboard: [[openApp(uid)]] } }) });
const openApp = uid => ({ text: (T[db.lang[uid]] || T.ru).open, web_app: { url: `${EXTERNAL_URL}/?lang=${db.lang[uid] || 'ru'}` } });

async function onUpdate(u) {
  const m = u.message, q = u.callback_query;
  if (m?.successful_payment) return paid(m.successful_payment); // оплата зачисляется даже забаненному, но молча
  const pre = u.pre_checkout_query;
  const from = (m || q || pre)?.from;
  if (!from || db.banned[from.id]) return; // забаненным бот не отвечает вообще
  if (pre) {
    const order = parseOrder(pre), ok = order?.uid === String(from.id);
    return api('answerPreCheckoutQuery', { pre_checkout_query_id: pre.id, ok, ...(!ok && { error_message: 'Invoice error' }) });
  }
  const isNew = !db.users[from.id] && !db.lang[from.id] && !db.adults[from.id];
  // дата первого появления нужна для лимита новичков; 1 — был в боте ещё до этого учёта
  if ((q || m.chat.type === 'private') && !db.users[from.id]) { db.users[from.id] = isNew ? Date.now() : 1; save(); }
  contests.seen(from);
  if (m?.chat.type === 'private') {
    const [cmd, arg] = (m.text || '').split(/\s+/);
    if (isAdmin(m.from.id)) {
      if (cmd === '/ref' || cmd === '/contests') { draft = null; adDraft = false; }
      if (await contests.message(m, cmd)) return;
    }
    if (isAdmin(m.from.id) && /^\d+$/.test(arg || '')) {
      if (cmd === '/ban') return say(m.chat.id, ban(arg) ? `Забанен ${arg}, его ролики удалены` : 'Админа забанить нельзя');
      if (cmd === '/unban') { delete db.banned[arg]; save(); return say(m.chat.id, 'Разбанен ' + arg); }
    }
    if (isAdmin(m.from.id)) {
      if (cmd === '/add') { adDraft = true; draft = null; return say(m.chat.id, 'Пришлите видео или картинку до 20 МБ. Подпись покажется на рекламе, а ссылка или @username из неё станет кнопкой. Отмена: /cancel'); }
      if (cmd === '/delete') return listAds(m.chat.id);
      if (cmd === '/migrate') { migrateFiles(m.chat.id).catch(e => console.error('migrate:', e.message)); return; }
      if (cmd === '/fix') { queue = queue.then(() => fixVideos(m.chat.id)).catch(e => console.error(e)); return; }
      if (adDraft && pickMedia(m)) { adDraft = false; queue = queue.then(() => addAd(m.chat.id, m)).catch(e => console.error(e)); return; }
      if (cmd === '/send') {
        adDraft = false;
        if (mailing) return say(m.chat.id, 'Предыдущая рассылка ещё идёт.');
        draft = {};
        return say(m.chat.id, 'Пришлите сообщение для рассылки: текст, фото или видео. Отмена: /cancel');
      }
      if (cmd === '/cancel') { draft = null; adDraft = false; return say(m.chat.id, 'Отменено.'); }
      if (draft && !draft.id && !cmd.startsWith('/')) {
        draft.id = m.message_id;
        return say(m.chat.id, `Отправить это сообщение? Получателей: ${audience().length}`, { reply_parameters: { message_id: m.message_id },
          reply_markup: { inline_keyboard: [[{ text: '✅ Отправить', callback_data: 'bc:yes:' + m.message_id }, { text: '✖️ Отмена', callback_data: 'bc:no:' + m.message_id }]] } });
      }
    }
    if (cmd === '/terms') return sendTerms(m.chat.id, db.lang[m.from.id] || String(m.from.language_code).slice(0, 2));
    if (cmd === '/paysupport') return say(m.chat.id, 'Вопросы по оплате · Payment support: @kurihama'); // Telegram требует эту команду у ботов с оплатой
    if (cmd === '/contest') return contests.show(m.from.id);
    if (cmd === '/top' && isAdmin(m.from.id)) return contests.top(m.chat.id);
    if (cmd !== '/start') return;
    if (isNew) referral(m.from, arg);
    if (T[db.lang[m.from.id]]) return askAge(m.chat.id, db.lang[m.from.id]); // язык уже выбран
    return askLang(m.chat.id);
  }
  if (!q?.data) return;
  if (q.data.startsWith('rc:')) return contests.callback(q);
  const [kind, value, ref] = q.data.split(':'), answer = text => api('answerCallbackQuery', { callback_query_id: q.id, text });
  if (kind === 'addel') {
    if (!isAdmin(q.from.id)) return answer('Нет доступа');
    const i = db.ads.findIndex(a => a.id === value);
    if (i < 0) return answer('Уже удалена');
    const [ad] = db.ads.splice(i, 1); dropFiles(ad); save();
    await answer('Реклама убрана');
    return q.message && api('editMessageText', { chat_id: q.message.chat.id, message_id: q.message.message_id, text: '🗑 Реклама убрана.' });
  }
  if (kind === 'bc') {
    if (!isAdmin(q.from.id) || !q.message) return answer('Нет доступа');
    if (!draft || String(draft.id) !== ref || mailing) return answer('Кнопка устарела, начните с /send');
    draft = null;
    await answer();
    await api('editMessageText', { chat_id: q.message.chat.id, message_id: q.message.message_id, text: value === 'yes' ? '📣 Рассылка запущена…' : 'Рассылка отменена.' });
    if (value === 'yes') broadcast(q.message.chat.id, Number(ref)).catch(e => console.error('broadcast:', e.message));
    return;
  }
  if (['del', 'ban', 'keep'].includes(kind)) {
    if (!isAdmin(q.from.id)) return answer('Нет доступа');
    const v = find(value);
    if (!v) return answer('Ролика уже нет');
    if (kind === 'del') removeVideo(v);
    else if (kind === 'keep') { delete v.report; v.hidden = false; save(); contests.published(v.owner).catch(e => console.error('contest:', e.message)); }
    else if (!ban(v.owner)) removeVideo(v);
    const done = { del: '🗑 Удалено', ban: '⛔ Автор забанен, ролики удалены', keep: '✅ Оставлено' }[kind];
    await answer(done);
    return q.message && api('editMessageReplyMarkup', { chat_id: q.message.chat.id, message_id: q.message.message_id, reply_markup: { inline_keyboard: [[{ text: done, callback_data: 'done:' }]] } });
  }
  await answer();
  if (!q.message) return;
  const chat = q.message.chat.id, drop = () => api('deleteMessage', { chat_id: chat, message_id: q.message.message_id });
  if (kind === 'lang' && value === 'pick') { await drop(); await askLang(chat); }
  else if (kind === 'lang' && T[value]) {
    db.lang[q.from.id] = value; save();
    setCommands(value, { scope: { type: 'chat', chat_id: chat } });
    await drop();
    await askAge(chat, value);
  } else if (kind === 'age') {
    const t = T[db.lang[q.from.id]] || T.ru;
    await drop();
    if (value !== 'yes') { delete db.adults[q.from.id]; save(); return say(chat, t.bye); }
    db.adults[q.from.id] = Date.now(); save();
    await sendEmoji(chat, EMOJI.done);
    await say(chat, t.enter, { reply_markup: { inline_keyboard: [[openApp(q.from.id)]] } });
    await contests.adult(q.from);
  }
}

// ====== МЕНЮ КОМАНД И ПРАВИЛА ======
const COMMANDS = { ru: ['Запустить', 'Условия использования', 'Моя реферальная ссылка'], en: ['Start', 'Terms of use', 'My referral link'], uk: ['Запустити', 'Умови користування', 'Моє реферальне посилання'], ro: ['Pornește', 'Termeni de utilizare', 'Linkul meu de invitație'] };
const setCommands = (lang, extra = {}) => api('setMyCommands', { commands: ['start', 'terms', 'contest'].map((command, i) => ({ command, description: COMMANDS[lang][i] })), ...extra });
// у тех, кто выбрал язык, своё меню в чате: без обновления новые команды в нём не появятся
async function refreshChatMenus() {
  for (const [id, lang] of Object.entries(db.lang)) {
    if (db.banned[id] || !COMMANDS[lang]) continue;
    const r = await setCommands(lang, { scope: { type: 'chat', chat_id: Number(id) } });
    await pause(r.error_code === 429 ? (r.parameters?.retry_after || 1) * 1000 : 100);
  }
}
async function setMenu() {
  await setCommands('ru');
  for (const l of Object.keys(COMMANDS)) await setCommands(l, { language_code: l });
  await api('setChatMenuButton', { menu_button: { type: 'commands' } });
}
const askLang = chat_id => say(chat_id, 'Выберите язык · Choose a language · Оберіть мову · Alege limba', { reply_markup: { inline_keyboard: [
  [{ text: '🇷🇺 Русский', callback_data: 'lang:ru' }], [{ text: '🇬🇧 English', callback_data: 'lang:en' }], [{ text: '🇺🇦 Українська', callback_data: 'lang:uk' }], [{ text: '🇷🇴 Română', callback_data: 'lang:ro' }]] } });
const askAge = (chat_id, lang) => sendEmoji(chat_id, EMOJI.ask, ' ' + T[lang].ask, { reply_markup: { inline_keyboard: [
  [{ text: T[lang].yes, callback_data: 'age:yes' }], [{ text: T[lang].no, callback_data: 'age:no' }], [{ text: '🌐', callback_data: 'lang:pick' }]] } });
function sendTerms(chat_id, lang) {
  const t = TERMS[lang] || TERMS.ru;
  const rules = [1, 2, 3, 4, 5, 6, 7].map(i => `<b>${t[`r${i}t`]}</b>\n${t[`r${i}`]}`);
  return say(chat_id, [`<b>${t.tosTitle}</b>`, t.tosIntro, ...rules].join('\n\n'), { parse_mode: 'HTML' });
}

// ====== ПЕРСИКИ (1 персик = 1 Telegram Star) ======
const ADMIN_PEACHES = 67, REF_BONUS = 5, MAX_PEACHES = 10000;
const balance = uid => isAdmin(uid) ? ADMIN_PEACHES : db.bal[uid] || 0; // у админа тестовые, не кончаются
const addPeaches = (uid, n) => { if (!isAdmin(uid)) db.bal[uid] = (db.bal[uid] || 0) + n; };
// подарки и их цена в персиках (такой же список в public/app.js)
const GIFTS = { peach: 1, rose: 3, kiss: 5, badge: 10, lipstick: 15, heels: 25, bikini: 50, champagne: 100, ring: 200, diamond: 500, bag: 700, crown: 1000, car: 2500, yacht: 5000, castle: 10000 };
const validAmount = n => Number.isInteger(n) && n >= 1 && n <= MAX_PEACHES;
let botName = '';
const loadBotName = async () => botName ||= (await api('getMe', {})).result?.username || '';
const NOTE = {
  ru: { ref: n => `🍑 Ваш друг открыл бота. Вам +${n} персиков.`, gift: (n, title) => `🍑 Вам отправили ${n} персиков за ролик «${title}».`, paid: n => `🍑 Баланс пополнен на ${n} персиков.` },
  en: { ref: n => `🍑 Your friend opened the bot. You get +${n} peaches.`, gift: (n, title) => `🍑 You received ${n} peaches for “${title}”.`, paid: n => `🍑 ${n} peaches added to your balance.` },
  uk: { ref: n => `🍑 Ваш друг відкрив бота. Вам +${n} персиків.`, gift: (n, title) => `🍑 Вам надіслали ${n} персиків за ролик «${title}».`, paid: n => `🍑 Баланс поповнено на ${n} персиків.` },
  ro: { ref: n => `🍑 Prietenul tău a deschis botul. Primești +${n} piersici.`, gift: (n, title) => `🍑 Ai primit ${n} piersici pentru „${title}”.`, paid: n => `🍑 Ai adăugat ${n} piersici în cont.` }
};
const notes = uid => NOTE[db.lang[uid]] || NOTE.ru;
// друг считается новым, только если раньше не открывал бота
function referral(friend, arg) {
  const newId = friend.id, by = /^ref_(\d+)$/.exec(arg || '')?.[1];
  if (!by || by === String(newId) || db.refs[newId] || db.banned[by] || !(db.users[by] || db.adults[by])) return;
  db.refs[newId] = by; addPeaches(by, REF_BONUS); save();
  if (!isAdmin(by)) say(by, notes(by).ref(REF_BONUS));
  contests.joined(by, friend).catch(e => console.error('contest:', e.message));
}
// payload счёта: peach:<кто платит>:<сколько>
function parseOrder(p) {
  const x = /^peach:(\d+):(\d+)$/.exec(p?.invoice_payload || '');
  return x && p.currency === 'XTR' && p.total_amount === Number(x[2]) && validAmount(Number(x[2])) ? { uid: x[1], n: Number(x[2]) } : null;
}
async function paid(payment) {
  const order = parseOrder(payment), charge = payment.telegram_payment_charge_id;
  if (!order) return console.error('payment: непонятный счёт', charge);
  const fresh = !db.pays[charge];
  if (fresh) { // повтор от Telegram второй раз не зачисляем
    db.pays[charge] = { uid: order.uid, n: order.n, at: Date.now() };
    db.bal[order.uid] = (db.bal[order.uid] || 0) + order.n;
  }
  await store.persist(db); // деньги пишем сразу; ошибка вернёт 500, и Telegram пришлёт платёж снова
  if (fresh && !db.banned[order.uid]) say(order.uid, notes(order.uid).paid(order.n));
}

// ====== ЛИМИТ ЗАГРУЗОК ======
const DAY = 864e5;
function quota(uid) {
  if (isAdmin(uid)) return { limit: null, left: null };
  const limit = Date.now() - (db.users[uid] || 0) < 3 * DAY ? 5 : 10; // первые 3 дня по 5
  const used = (db.ups[uid] || []).filter(at => Date.now() - at < DAY).length; // за последние 24 часа; удаление ролика лимит не возвращает
  return { limit, left: Math.max(0, limit - used) };
}

// ====== РАССЫЛКА ======
let draft = null, mailing = false; // draft: сообщение админа, которое ждёт подтверждения
// все, кто писал боту, кроме забаненных и самого админа (lang и adults — те, кто заходил раньше)
const audience = () => [...new Set([db.users, db.lang, db.adults].flatMap(Object.keys))].filter(id => !db.banned[id] && !isAdmin(id));
const pause = ms => new Promise(r => setTimeout(r, ms));
async function broadcast(from_chat_id, message_id) {
  mailing = true;
  let ok = 0, bad = 0;
  try {
    for (const chat_id of audience()) {
      if (db.banned[chat_id]) continue; // забанили во время рассылки
      let r = await api('copyMessage', { chat_id, from_chat_id, message_id });
      for (let a = 0; !r.ok && r.error_code === 429 && a < 3; a++) {
        await pause((r.parameters?.retry_after || 1) * 1000 + 500);
        r = await api('copyMessage', { chat_id, from_chat_id, message_id });
      }
      r.ok ? ok++ : bad++;
      await pause(50); // лимит Telegram около 30 сообщений в секунду
    }
  } finally { mailing = false; }
  await say(from_chat_id, `📣 Рассылка закончена. Доставлено: ${ok}, не доставлено: ${bad}`);
}

// ====== ОБРАБОТКА ФАЙЛОВ ======
const run = args => new Promise((ok, fail) => {
  const p = spawn(FFMPEG, ['-hide_banner', ...args]); let err = '';
  p.stderr.on('data', d => { err = (err + d).slice(-20000); });
  p.on('error', fail); p.on('close', code => code ? fail(Object.assign(new Error(err.slice(-400)), { log: err })) : ok(err));
});
const probe = async file => {
  const log = await run(['-i', file]).catch(e => e.log || '');
  const d = /Duration: (\d+):(\d+):([\d.]+)/.exec(log);
  return { sec: d ? d[1] * 3600 + d[2] * 60 + +d[3] : 0, video: /Video: (\w+)[^\n]*/.exec(log), audio: /Audio: (\w+)/.exec(log) };
};
// телефоны гарантированно играют только 8-битный H.264 4:2:0 не больше 1920 по стороне;
// 10-битный (yuv420p10le) на многих даёт чёрный экран
function playable(info) {
  const line = info.video?.[0] || '', size = /, (\d{2,5})x(\d{2,5})/.exec(line);
  return info.video?.[1] === 'h264' && /\byuvj?420p(?!\w)/.test(line) && !!size && Math.max(size[1], size[2]) <= 1920 && (!info.audio || info.audio[1] === 'aac');
}
// /fix: перекодировать уже загруженные ролики, которые играют не везде
async function fixVideos(chat) {
  let fixed = 0, failed = 0;
  const list = db.videos.filter(v => v.ready && v.kind === 'video');
  await say(chat, `Проверяю ролики: ${list.length}. Это может занять много времени.`);
  for (const v of list) {
    const src = path.join(TMP, 'fix-' + v.id), name = `${v.id}-f.mp4`, out = path.join(TMP, 'out-' + name);
    try {
      await store.get(v.file, src);
      const info = await probe(src);
      if (playable(info)) continue;
      await encodeVideo(src, info, out);
      await store.put(name, out);
      if (!find(v.id)) { await store.del(name); continue; }
      const old = v.file; v.file = name; fixed++; save();
      await store.del(old);
    } catch (e) { failed++; console.error('fix:', v.id, e.message); }
    finally { for (const f of [src, out]) fs.rmSync(f, { force: true }); }
  }
  await say(chat, `Готово. Перекодировано: ${fixed}, ошибок: ${failed}.`);
}
// готовое h264 не перекодируем: качество и кадры остаются как есть; не-AAC звук переделываем отдельно
function encodeVideo(src, info, dest) {
  const copy = playable({ ...info, audio: null });
  const audio = !info.audio || info.audio[1] === 'aac' ? 'copy' : 'aac';
  return run(['-y', '-i', src, '-map', '0:v:0', '-map', '0:a:0?', ...(copy ? ['-c:v', 'copy', '-c:a', audio]
    : ['-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '26', '-pix_fmt', 'yuv420p', '-vf', "scale='if(gt(iw,ih),trunc(min(1280,iw)/2)*2,-2)':'if(gt(iw,ih),-2,trunc(min(1280,ih)/2)*2)'", '-c:a', 'aac', '-threads', '2']),
    '-map_metadata', '-1', '-movflags', '+faststart', dest]);
}
const tell = (uid, text) => { if (!db.banned[uid]) say(uid, text); };
function failVideo(v, e) {
  console.error('process:', v.id, e.message);
  const userFault = /^(Видео|Файл)/.test(e.message);
  dropFiles(userFault ? v : { file: v.file, thumb: v.thumb }); // при нашем сбое исходник остаётся в канале
  if (userFault) delete v.raw;
  delete v.file; delete v.thumb;
  Object.assign(v, { ready: false, bytes: 0, failed: e.message.startsWith('Видео') ? 'long' : e.message.startsWith('Файл') ? 'bad' : 'err', failedAt: Date.now() });
  db.ups[v.owner] = (db.ups[v.owner] || []).slice(0, -1); // неудачная загрузка не тратит лимит
  save();
  const t = T[db.lang[v.owner]] || T.ru;
  tell(v.owner, `${t.failed} «${v.title}»: ${t[v.failed]}`);
  if (!isAdmin(v.owner)) say(ADMIN_ID, `⚠️ Не опубликовалось: ${v.title}\nАвтор: ${v.owner}\nПричина: ${e.message.slice(0, 300)}`);
}
async function processUpload(id) {
  const v = find(id); if (!v || v.ready || v.failed) return;
  const src = path.join(TMP, v.id), out = f => path.join(TMP, 'out-' + f);
  let again = false, made = [];
  try {
    v.tries = (v.tries || 0) + 1;
    let t0 = Date.now(); const lap = s => { console.log('[video]', v.id, s, ((Date.now() - t0) / 1000).toFixed(1) + 'с'); t0 = Date.now(); };
    await flush(); // счётчик переживает падение сервера
    lap('запись базы');
    if (v.tries > 3) throw new Error('не обработалось за 3 попытки');
    if (!fs.existsSync(src)) await store.get(v.raw, src);
    const info = await probe(src);
    lap('чтение исходника');
    if (!info.video) throw new Error('Файл не похож на фото или видео');
    if (!info.sec || info.sec > MAX_SEC + 1) throw new Error('Видео длиннее 3 минут');
    v.sec = Math.round(info.sec); v.short = true;
    v.file = v.id + '.mp4'; v.thumb = v.id + '.jpg';
    made = [v.file, v.thumb];
    await encodeVideo(src, info, out(v.file));
    lap('кодирование');
    await run(['-y', '-ss', String(Math.min(1, info.sec / 2)), '-i', out(v.file), '-frames:v', '1', '-vf', 'scale=480:-2', out(v.thumb)]);
    lap('превью');
    if (!find(v.id)) return; // удалили, пока обрабатывался
    // копия в кэш на диске делается сразу, отправка в канал идёт дальше
    const stored = Promise.all(made.map(f => store.put(f, out(f))));
    v.bytes = made.reduce((n, f) => n + fs.statSync(out(f)).size, 0);
    const files = [...made];
    // исходник удаляем только после того, как готовые файлы легли в канал
    const finish = async () => {
      await stored;
      console.log('[video]', v.id, 'сохранено в канал');
      if (!find(v.id)) return Promise.all(files.map(f => store.del(f))); // удалили, пока отправлялся
      const raw = v.raw;
      delete v.raw; delete v.tries;
      await flush();
      if (raw) await store.del(raw).catch(e => console.error('delete:', e.message));
    };
    // без копии исходника в канале публикуем только после сохранения
    if (!v.raw) await stored;
    v.ready = true; v.at = Date.now();
    await flush();
    lap('опубликовано');
    finish().catch(e => console.error('store, исходник сохранён, повтор после перезапуска:', v.id, e.message));
    tell(v.owner, `✅ «${v.title}»`);
    contests.published(v.owner).catch(e => console.error('contest:', e.message));
    if (process.env.NOTIFY_UPLOADS !== '0' && !isAdmin(v.owner))
      say(ADMIN_ID, `🆕 Опубликован: ${v.title}\nАвтор: ${v.owner}\n${fileUrl(v.file, 864e5, true)}`, { reply_markup: modButtons(v) });
  } catch (e) {
    if (!find(v.id)) return;
    const userFault = /^(Видео|Файл)/.test(e.message);
    // сбой сети или хранилища: исходник не выбрасываем, пробуем ещё раз
    if (!userFault && v.tries < 3 && (v.raw || fs.existsSync(src))) {
      again = true; console.error('process, повтор:', v.id, e.message);
      setTimeout(() => enqueue(v.id), Number(process.env.RETRY_MS || 60000));
    } else failVideo(v, e);
  } finally {
    for (const f of made.map(out)) fs.rmSync(f, { force: true });
    if (!again) fs.rmSync(src, { force: true });
  }
}
let queue = Promise.resolve(), fast = Promise.resolve(); // по одному в каждой очереди, чтобы не забить память
// h264 не ждёт за роликами, которые надо перекодировать
const enqueue = id => probe(path.join(TMP, id)).then(info => {
  const next = q => q.then(() => processUpload(id)).catch(e => console.error(e));
  if (playable({ ...info, audio: null })) fast = next(fast); else queue = next(queue);
});

// /migrate: перенести файлы из Backblaze B2 в R2
let migrating = false;
async function migrateFiles(chat) {
  if (!store.canMigrate) return say(chat, 'Для переноса нужны и R2_*, и старые B2_* переменные.');
  if (migrating) return say(chat, 'Перенос уже идёт.');
  migrating = true;
  let ok = 0, bad = 0, why = '';
  try {
    await say(chat, 'Переношу файлы из B2 в R2…');
    for (const v of [...db.videos.filter(v => v.ready), ...db.ads]) {
      try {
        let bytes = 0;
        for (const f of new Set([v.file, v.thumb])) bytes += await store.migrate(f);
        v.bytes = bytes; ok++; save();
      } catch (e) { bad++; why = e.message; console.error('migrate:', v.id, e.message); }
    }
  } finally { migrating = false; }
  await say(chat, `Перенесено: ${ok}, ошибок: ${bad}.` + (bad ? ` Последняя: ${why}. Если это лимит B2, повторите /migrate после 00:00 GMT.` : ''));
}

// ====== УМНАЯ ЛЕНТА ======
// db.hist[uid][videoId] = [доля досмотра или null, когда смотрел]
const HIST_MAX = 500, PAGE = 10;
function history(uid, id) {
  const h = db.hist[uid] ||= {};
  if (!h[id]) {
    const keys = Object.keys(h);
    if (keys.length >= HIST_MAX) delete h[keys.reduce((a, b) => (h[a][1] < h[b][1] ? a : b))];
    h[id] = [null, Date.now()];
  }
  return h[id];
}
const traits = v => ['a:' + v.owner, ...String(v.tags || '').toLowerCase().split(/[\s,#]+/).filter(Boolean).map(t => 't:' + t)];
// вкус: какие авторы и теги человек лайкает и досматривает, а какие пролистывает
function taste(uid) {
  const h = db.hist[uid] || {}, sum = new Map();
  for (const v of db.videos) {
    const part = h[v.id]?.[0];
    const w = v.likes.includes(uid) || v.saves?.[uid] ? 1 : part >= 0.8 ? 0.5 : part != null && part < 0.25 ? -0.5 : 0;
    if (w) for (const k of traits(v)) sum.set(k, (sum.get(k) || 0) + w);
  }
  return sum;
}
function score(v, liking) {
  const plays = v.plays || 0;
  const finish = ((v.watch || 0) + 1.5) / (plays + 3);                 // средний досмотр, 0.5 пока данных мало
  const liked = Math.min(1, (v.likes.length + 1) / (v.views + 10) * 4); // доля лайков
  const fresh = Math.exp(-(Date.now() - v.at) / (72 * 3600e3));
  const own = traits(v).reduce((s, k) => s + (liking.get(k) || 0), 0);
  return finish + liked * 0.6 + fresh * 0.5 + Math.tanh(own / 3) * 0.8
    + (plays < 10 ? 0.3 : 0)    // новым роликам даём показаться
    + (Date.now() - v.at < 6 * 3600e3 ? 1.5 : 0) // только что опубликованные — в начало ленты
    + Math.random() * 0.15;     // чтобы лента не была каждый раз одинаковой
}
function feed(uid, exclude) {
  const h = db.hist[uid] || {}, liking = taste(uid);
  const pool = db.videos.filter(v => v.ready && !v.hidden && v.kind === 'video' && !exclude.has(v.id))
    .map(v => ({ v, seen: h[v.id]?.[1] || 0, s: score(v, liking) }))
    // сначала непросмотренные по очкам, потом просмотренные: давние раньше
    .sort((a, b) => !!a.seen - !!b.seen || (a.seen ? a.seen - b.seen : b.s - a.s));
  const page = [];
  let last;
  while (page.length < PAGE && pool.length) { // не ставим одного автора подряд, если есть другой того же разряда
    let i = pool.findIndex(x => x.v.owner !== last && !x.seen === !pool[0].seen);
    const [x] = pool.splice(Math.max(i, 0), 1);
    page.push(x.v); last = x.v.owner;
  }
  return { items: page, more: pool.length > 0 };
}

// ====== РЕКЛАМА ======
const AD_EVERY = Number(process.env.AD_EVERY) || 12; // реклама после стольких роликов
const BOT_FILE_MAX = 20 * 1048576; // больше Bot API боту скачать не даёт
let adDraft = false;
const pickMedia = m => m.video || m.animation || (m.photo && { ...m.photo.at(-1), mime_type: 'image/jpeg' })
  || (/^(video|image)\//.test(m.document?.mime_type) ? m.document : null);
// ссылка из подписи: http(s), t.me или @username
function adLink(text) {
  const x = /(https?:\/\/\S+|t\.me\/\S+|@[A-Za-z]\w{3,})/.exec(text)?.[1];
  return !x ? '' : x[0] === '@' ? 'https://t.me/' + x.slice(1) : x.startsWith('t.me') ? 'https://' + x : x;
}
async function addAd(chat, m) {
  const media = pickMedia(m), kind = String(media.mime_type || 'video/mp4').startsWith('image/') ? 'photo' : 'video';
  if (media.file_size > BOT_FILE_MAX) return say(chat, 'Файл больше 20 МБ, Telegram не даёт боту его скачать. Сожмите и пришлите снова: /add');
  const id = 'ad-' + crypto.randomUUID().slice(0, 8), src = path.join(TMP, id), out = f => path.join(TMP, 'out-' + f);
  const ad = { id, kind, file: id + (kind === 'photo' ? '.jpg' : '.mp4'), text: String(m.caption || '').slice(0, 300), url: adLink(m.caption || ''), views: 0, at: Date.now() };
  try {
    await say(chat, 'Обрабатываю рекламу…');
    const info = await api('getFile', { file_id: media.file_id });
    if (!info.ok) throw new Error('getFile');
    const r = await fetch(`https://api.telegram.org/file/bot${BOT_TOKEN}/${info.result.file_path}`);
    if (!r.ok) throw new Error('download ' + r.status);
    fs.writeFileSync(src, Buffer.from(await r.arrayBuffer()));
    const meta = await probe(src);
    if (!meta.video) throw new Error('не фото и не видео');
    if (kind === 'photo') {
      await run(['-y', '-i', src, '-frames:v', '1', '-vf', "scale='min(1600,iw)':-2", '-map_metadata', '-1', out(ad.file)]);
      ad.thumb = ad.file;
    } else {
      await encodeVideo(src, meta, out(ad.file));
      ad.thumb = id + '.jpg';
      await run(['-y', '-i', out(ad.file), '-frames:v', '1', '-vf', 'scale=480:-2', out(ad.thumb)]);
    }
    for (const f of filesOf(ad)) await store.put(f, out(f));
    db.ads.push(ad); save();
    await say(chat, `✅ Реклама добавлена. Всего: ${db.ads.length}. Показывается после каждых ${AD_EVERY} роликов.\nСсылка: ${ad.url || 'нет'}\nУбрать: /delete`);
  } catch (e) {
    console.error('ad:', e.message);
    await say(chat, 'Не получилось добавить рекламу. Попробуйте ещё раз: /add');
  } finally { for (const f of [src, ...filesOf(ad).map(out)]) fs.rmSync(f, { force: true }); }
}
async function listAds(chat) {
  if (!db.ads.length) return say(chat, 'Рекламы сейчас нет.');
  for (const [i, ad] of db.ads.entries())
    await say(chat, `${i + 1}. ${ad.kind === 'photo' ? 'Картинка' : 'Видео'}: ${ad.text || 'без подписи'}\nПоказов: ${ad.views}`,
      { reply_markup: { inline_keyboard: [[{ text: '🗑 Убрать эту рекламу', callback_data: 'addel:' + ad.id }]] } });
}
const adView = ad => ({ id: ad.id, kind: ad.kind, text: ad.text, url: ad.url, src: fileUrl(ad.file), thumb: fileUrl(ad.thumb) });

// ====== HTTP ======
const send = (res, code, obj) => { if (res.headersSent) return; res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(obj)); };
const sign = (file, e) => hmac(BOT_TOKEN, `${file}.${e}`).toString('hex');
// срок округляется, чтобы ссылка не менялась и браузер брал файл из кэша
function signed(file, ms = 6 * 3600e3) { const e = Math.ceil((Date.now() + ms) / 36e5) * 36e5; return `media/${file}?e=${e}&s=${sign(file, e)}`; }
function auth(initData = '') {
  const p = new URLSearchParams(initData), hash = p.get('hash') || ''; p.delete('hash');
  const good = hmac(hmac('WebAppData', BOT_TOKEN), [...p].map(([k, v]) => `${k}=${v}`).sort().join('\n')).toString('hex');
  if (hash.length !== good.length || !crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(good))) return null;
  if (Date.now() / 1000 - Number(p.get('auth_date')) > 86400) return null;
  try { return JSON.parse(p.get('user')); } catch { return null; }
}
async function readBody(req, max) {
  const parts = []; let n = 0;
  for await (const c of req) { if ((n += c.length) > max) throw Object.assign(new Error('Слишком большой запрос'), { code: 413 }); parts.push(c); }
  return Buffer.concat(parts);
}
// файлы отдаются через /media по подписанной ссылке: из кэша на диске или прямо из канала
const fileUrl = (file, ms, absolute) => (absolute ? EXTERNAL_URL + '/' : '') + signed(file, ms);
const json = async req => JSON.parse((await readBody(req, 16000)).toString() || '{}');
const TYPES = { '.mp4': 'video/mp4', '.jpg': 'image/jpeg', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml' };
async function media(req, res, url) {
  const file = path.basename(url.pathname), e = url.searchParams.get('e'), full = path.join(MEDIA, file);
  if (url.searchParams.get('s') !== sign(file, e) || Date.now() > Number(e)) return send(res, 403, {});
  let size, stream;
  if (fs.existsSync(full)) { size = fs.statSync(full).size; stream = (a, b) => fs.createReadStream(full, { start: a, end: b }); }
  else {
    const o = await store.open(file);
    if (!o) return send(res, 404, {});
    size = o.size; stream = (a, b) => Readable.from(o.read(a, b));
  }
  const m = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
  let from = 0, to = size - 1;
  if (m && (m[1] || m[2])) { if (m[1]) { from = +m[1]; if (m[2]) to = Math.min(+m[2], to); } else from = Math.max(size - +m[2], 0); }
  if (from > to) { res.writeHead(416, { 'content-range': `bytes */${size}` }); return res.end(); }
  res.writeHead(m ? 206 : 200, { 'content-type': TYPES[path.extname(file)], 'accept-ranges': 'bytes', 'content-length': to - from + 1,
    'cache-control': 'private, max-age=3600', ...(m && { 'content-range': `bytes ${from}-${to}/${size}` }) });
  const body = stream(from, to).on('error', err => { console.error('media:', err.message); res.destroy(); });
  res.on('close', () => body.destroy());
  body.pipe(res);
}

const uploads = new Map(); // id -> { owner, size, got, at, busy }
function dropUpload(id) { uploads.delete(id); fs.rmSync(path.join(TMP, id), { force: true }); }
setInterval(() => { for (const [id, u] of uploads) if (Date.now() - u.at > 6 * 3600e3) dropUpload(id); }, 600000).unref();

const nick = uid => 'Гость ' + (hmac(BOT_TOKEN, 'nick' + uid).readUInt32BE() % 9000 + 1000);
// публичный номер профиля: по нему нельзя узнать Telegram ID
const pid = uid => hmac(BOT_TOKEN, 'profile' + uid).toString('hex').slice(0, 16);
const person = uid => {
  const p = db.prof[uid] || {};
  return { id: pid(uid), name: p.name || nick(uid), ava: p.ava ? fileUrl(p.ava) : '', seed: p.peach ?? null };
};
const byPid = id => [...new Set([db.adults, db.users, db.prof].flatMap(Object.keys).concat(db.videos.map(v => String(v.owner))))].find(u => pid(u) === id);
const followers = uid => Object.keys(db.subs).filter(u => db.subs[u].includes(String(uid)));
const clean = s => String(s || '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim();
// профиль целиком: чужим не отдаём подписки и избранное
function profile(owner, uid, admin) {
  const list = db.videos.filter(v => v.ready && !v.hidden && v.kind === 'video' && String(v.owner) === String(owner)).reverse();
  const sum = f => list.reduce((a, v) => a + f(v), 0), mine = String(owner) === String(uid), p = db.prof[owner] || {};
  return { admin, mine, user: { ...person(owner), bio: p.bio || '', ownName: p.name || '' }, followed: !!db.subs[uid]?.includes(String(owner)),
    stats: { videos: list.length, views: sum(v => v.views), likes: sum(v => v.likes.length), followers: followers(owner).length, ...(mine && { following: (db.subs[owner] || []).length }) },
    items: list.map(v => view(v, uid)) };
}
async function setAvatar(uid, data) {
  const buf = Buffer.from(data, 'base64');
  if (buf.length < 100 || buf[0] !== 0xff || buf[1] !== 0xd8) throw new Error('не JPEG');
  const name = `ava-${pid(uid)}-${Date.now().toString(36)}.jpg`, src = path.join(TMP, 'in-' + name), out = path.join(TMP, 'out-' + name);
  try {
    fs.writeFileSync(src, buf);
    // перекодируем у себя: в хранилище попадает только настоящая картинка без метаданных
    await run(['-y', '-f', 'mjpeg', '-i', src, '-frames:v', '1', '-vf', "crop='min(iw,ih)':'min(iw,ih)',scale=320:320", '-map_metadata', '-1', out]);
    await store.put(name, out);
    return name;
  } finally { fs.rmSync(src, { force: true }); fs.rmSync(out, { force: true }); }
}
const dropAvatar = p => { if (p?.ava) store.del(p.ava).catch(e => console.error('delete:', e.message)); };
const avaBusy = new Set();
const view = (v, uid) => ({ author: person(v.owner), id: v.id, kind: v.kind, title: v.title, desc: v.desc, tags: v.tags, sec: v.sec, short: v.short, views: v.views,
  likes: v.likes.length, peaches: v.peaches || 0, liked: v.likes.includes(uid), saved: !!v.saves?.[uid], comments: v.comments.length, mine: v.owner === uid,
  src: fileUrl(v.file), thumb: fileUrl(v.thumb) });

async function handleApi(req, res, url) {
  const user = auth(req.headers['x-init-data']);
  if (user && db.banned[user.id]) return send(res, 403, { banned: true });
  if (!user || !db.adults[user.id]) return send(res, 401, { error: 'Откройте через бота: /start и подтвердите 18+' });
  const uid = user.id, admin = isAdmin(uid), post = req.method === 'POST';
  const [, , root, id, action, sub] = url.pathname.split('/');

  if (root === 'me') return send(res, 200, { lang: db.lang[uid] || null, me: person(uid), maxMb: MAX_FILE / 1048576, ...quota(uid) });
  if (root === 'mine') {
    const items = db.videos.filter(v => v.owner === uid).sort((a, b) => b.at - a.at).slice(0, 20).map(v => ({ id: v.id, title: v.title,
      status: v.ready ? (v.hidden ? 'hidden' : 'ready') : v.failed ? 'failed' : 'processing', reason: v.failed, thumb: v.ready ? fileUrl(v.thumb) : '' }));
    return send(res, 200, { items });
  }
  if (root === 'profile' && post) { // свои имя, описание, персик-аватарка и обложка
    const b = await json(req), name = clean(b.name).slice(0, 40), p = db.prof[uid] || {};
    if (name && (name.length < 2 || name.length > 24)) return send(res, 400, { error: 'Имя от 2 до 24 символов' });
    if (name && /^(гость|guest|гість|oaspete)|redpeach|админ|admin/i.test(name) && !admin) return send(res, 400, { error: 'Это имя нельзя использовать' });
    if (name && Object.entries(db.prof).some(([u, x]) => u !== String(uid) && x.name?.toLowerCase() === name.toLowerCase())) return send(res, 409, { error: 'Это имя занято' });
    Object.assign(p, { name, bio: clean(b.bio).slice(0, 150) });
    if (Number.isInteger(b.peach) && b.peach >= 0 && b.peach < 12) { dropAvatar(p); delete p.ava; p.peach = b.peach; }
    db.prof[uid] = p; save();
    return send(res, 200, person(uid));
  }
  if (root === 'avatar' && post) {
    const { data } = JSON.parse((await readBody(req, 500000)).toString() || '{}');
    if (avaBusy.has(uid)) return send(res, 429, { error: 'Не так быстро' });
    avaBusy.add(uid);
    try {
      const name = await setAvatar(uid, String(data || ''));
      const p = db.prof[uid] ||= {}; dropAvatar(p); p.ava = name; save();
      return send(res, 200, person(uid));
    } catch (e) { console.error('avatar:', e.message); return send(res, 400, { error: 'Не удалось обработать картинку' }); }
    finally { avaBusy.delete(uid); }
  }
  if (root === 'follow' && post) {
    const { id: who, on } = await json(req), target = byPid(who);
    if (!target || db.banned[target]) return send(res, 404, { error: 'Профиль недоступен' });
    if (target === String(uid)) return send(res, 400, { error: 'Нельзя подписаться на себя' });
    const list = new Set(db.subs[uid]); on ? list.add(target) : list.delete(target);
    db.subs[uid] = [...list]; save();
    return send(res, 200, { followed: list.has(target), followers: followers(target).length });
  }
  if (root === 'people' && post) { // только свои списки
    const { list } = await json(req);
    const ids = list === 'followers' ? followers(uid) : db.subs[uid] || [];
    return send(res, 200, { items: ids.filter(u => !db.banned[u]).slice(-200).reverse().map(person) });
  }
  if (root === 'reset' && post && admin) { // модератор стирает чужие имя, описание и фото
    const target = byPid((await json(req)).id);
    if (!target) return send(res, 404, { error: 'Профиль недоступен' });
    dropAvatar(db.prof[target]); delete db.prof[target]; save();
    return send(res, 200, {});
  }
  if (root === 'wallet') {
    const name = await loadBotName();
    return send(res, 200, { balance: balance(uid), bonus: REF_BONUS, invited: Object.values(db.refs).filter(by => by === String(uid)).length,
      link: name ? `https://t.me/${name}?start=ref_${uid}` : '' });
  }
  if (root === 'buy' && post) {
    const n = Number((await json(req)).amount);
    if (!validAmount(n)) return send(res, 400, { error: 'Неверная сумма' });
    const r = await api('createInvoiceLink', { title: `${n} 🍑`, description: `RedPeach: ${n} персиков`, payload: `peach:${uid}:${n}`, provider_token: '', currency: 'XTR', prices: [{ label: `${n} 🍑`, amount: n }] });
    return r.ok ? send(res, 200, { url: r.result }) : send(res, 502, { error: 'Не удалось создать счёт' });
  }
  if (root === 'feed' && post) {
    const { exclude, saved, profile: who, q } = JSON.parse((await readBody(req, 200000)).toString() || '{}'); // то, что уже в ленте
    const visible = () => db.videos.filter(v => v.ready && !v.hidden && v.kind === 'video').reverse();
    if (who) {
      const owner = byPid(who);
      if (!owner || db.banned[owner]) return send(res, 404, { error: 'Профиль недоступен' });
      return send(res, 200, { more: false, ...profile(owner, uid, admin) });
    }
    if (typeof q === 'string') { // поиск: все слова запроса в названии, описании, тегах или нике
      const words = q.toLowerCase().slice(0, 100).split(/\s+/).filter(Boolean);
      const list = visible().filter(v => { const text = `${v.title} ${v.desc} ${v.tags} ${person(v.owner).name}`.toLowerCase(); return words.every(w => text.includes(w)); });
      return send(res, 200, { admin, more: false, items: list.slice(0, 60).map(v => view(v, uid)) });
    }
    if (saved) { // избранное: новое сверху
      const list = db.videos.filter(v => v.ready && !v.hidden && v.saves?.[uid]).sort((a, b) => b.saves[uid] - a.saves[uid]);
      return send(res, 200, { admin, items: list.map(v => view(v, uid)), more: false });
    }
    const r = feed(uid, new Set(Array.isArray(exclude) ? exclude : []));
    return send(res, 200, { admin, items: r.items.map(v => view(v, uid)), more: r.more, ads: db.ads.map(adView), every: AD_EVERY });
  }
  if (root === 'upload' && post && !id) {
    const b = await json(req), size = Number(b.size), title = String(b.title || '').trim().slice(0, 100);
    const kind = String(b.mime).startsWith('video/') ? 'video' : null;
    if (!kind || !title || !(size > 0)) return send(res, 400, { error: 'Нужны название и видео' });
    if (!b.consent) return send(res, 400, { error: 'Подтвердите возраст и согласие участников' });
    if (size > MAX_FILE) return send(res, 413, { error: 'Файл слишком большой' });
    const q = quota(uid);
    if (q.left === 0) return send(res, 429, { error: 'limit', limit: q.limit });
    if ([...uploads.values()].filter(u => u.owner === uid).length >= 3) for (const [k, u] of uploads) if (u.owner === uid && !u.busy) dropUpload(k);
    const used = [...db.videos, ...db.ads].reduce((n, v) => n + (v.bytes || 0), 0) + [...uploads.values()].reduce((n, u) => n + u.size, 0);
    if (used + size > MAX_STORAGE) return send(res, 507, { error: 'На сервере нет места' });
    const disk = fs.statfsSync(TMP);
    if (disk.bavail * disk.bsize < size * 2 + 200e6) return send(res, 507, { error: 'На сервере нет места' });
    const vid = crypto.randomUUID();
    fs.writeFileSync(path.join(TMP, vid), '');
    uploads.set(vid, { id: vid, owner: uid, size, got: 0, parts: new Set(), busy: 0, at: Date.now(), meta: { kind, title, desc: String(b.desc || '').slice(0, 1000), tags: String(b.tags || '').slice(0, 100) } });
    return send(res, 200, { id: vid, chunk: CHUNK });
  }
  if (root === 'upload') {
    const u = uploads.get(id);
    // повторный «done» после обрыва связи: ролик уже принят
    if (!u && post && action === 'done' && find(id)?.owner === uid) return send(res, 200, {});
    if (!u || u.owner !== uid) return send(res, 404, { error: 'Загрузка не найдена, начните заново' });
    if (req.method === 'PUT') { // части можно слать параллельно и в любом порядке
      const offset = Number(url.searchParams.get('offset'));
      if (!Number.isInteger(offset) || offset < 0 || offset >= u.size || offset % CHUNK) return send(res, 400, { error: 'Лишние данные' });
      u.busy++;
      try {
        const part = await readBody(req, CHUNK);
        if (part.length !== Math.min(CHUNK, u.size - offset)) return send(res, 400, { error: 'Лишние данные' });
        if (!uploads.has(id)) return send(res, 404, { error: 'Загрузка отменена' });
        const fh = await fs.promises.open(path.join(TMP, id), 'r+');
        try { for (let n = 0; n < part.length;) n += (await fh.write(part, n, part.length - n, offset + n)).bytesWritten; }
        finally { await fh.close(); }
        if (!u.parts.has(offset)) { u.parts.add(offset); u.got += part.length; }
        u.at = Date.now();
        return send(res, 200, { got: u.got });
      } finally { u.busy--; }
    }
    if (post && action === 'done') {
      if (u.got !== u.size) return send(res, 409, { got: u.got });
      const q = quota(uid); // повторно: могли начать несколько загрузок сразу
      if (q.left === 0) { dropUpload(id); return send(res, 429, { error: 'limit', limit: q.limit }); }
      db.ups[uid] = [...(db.ups[uid] || []).filter(at => Date.now() - at < DAY), Date.now()];
      uploads.delete(id);
      const v = { id, owner: uid, ...u.meta, ready: false, hidden: false, bytes: u.size, views: 0, likes: [], comments: [], at: Date.now(), sent: Date.now() };
      db.videos.push(v);
      await flush();
      // исходник сразу в хранилище: перезапуск сервера больше не теряет ролик
      const t0 = Date.now();
      try { await store.put('raw-' + id, path.join(TMP, id)); v.raw = 'raw-' + id; await flush(); console.log('[video]', id, 'исходник в канале', ((Date.now() - t0) / 1000).toFixed(1) + 'с'); }
      catch (e) { console.error('raw:', e.message); }
      if (!isAdmin(uid)) say(ADMIN_ID, `⏳ Новая загрузка: ${v.title}\nАвтор: ${uid}\nИдёт обработка.`);
      enqueue(id);
      return send(res, 200, {});
    }
  }
  if (root === 'ad' && post && action === 'view') {
    const ad = db.ads.find(a => a.id === id);
    if (ad) { ad.views++; save(); }
    return send(res, 200, {});
  }
  if (root === 'ban' && post && admin) return send(res, ban(id) ? 200 : 400, {});

  const v = root === 'v' && find(id);
  if (!v || !v.ready || (v.hidden && !admin)) return send(res, 404, { error: 'Ролик недоступен' });
  if (action === 'comments') {
    if (post && sub && url.pathname.split('/')[6] === 'like') {
      const c = v.comments.find(c => c.id === sub && !c.peach);
      if (!c) return send(res, 404, { error: 'Комментарий удалён' });
      c.likes ||= [];
      const i = c.likes.indexOf(uid); i < 0 ? c.likes.push(uid) : c.likes.splice(i, 1); save();
    } else if (post && sub) {
      const c = v.comments.find(c => c.id === sub);
      if (!c || (!admin && (c.uid !== uid || c.peach))) return send(res, 403, { error: 'Нет доступа' });
      v.comments = v.comments.filter(x => x !== c && x.to !== c.id); save(); // вместе с ответами
    } else if (post) {
      const body = await json(req), text = String(body.text || '').trim().slice(0, 500);
      const parent = body.reply && v.comments.find(c => c.id === body.reply && !c.peach);
      if (body.reply && !parent) return send(res, 404, { error: 'Комментарий удалён' });
      if (!text) return send(res, 400, { error: 'Пустой комментарий' });
      if (v.comments.some(c => c.uid === uid && !c.peach && Date.now() - c.at < 3000)) return send(res, 429, { error: 'Не так быстро' });
      v.comments.push({ id: crypto.randomUUID().slice(0, 8), uid, text, at: Date.now(), ...(parent && { to: parent.to || parent.id }) }); save(); // один уровень ответов
    }
    return send(res, 200, { total: v.peaches || 0, items: v.comments.map(c => ({ id: c.id, name: person(c.uid).name, user: person(c.uid), at: c.at, to: c.to, likes: c.likes?.length || 0, liked: !!c.likes?.includes(uid), text: c.text, peach: c.peach, gift: c.gift, can: admin || (!c.peach && c.uid === uid), uid: admin ? c.uid : undefined })) });
  }
  if (!post) return send(res, 404, {});
  if (action === 'like') { const i = v.likes.indexOf(uid); i < 0 ? v.likes.push(uid) : v.likes.splice(i, 1); save(); return send(res, 200, { liked: i < 0, likes: v.likes.length }); }
  if (action === 'donate') {
    const b = await json(req), n = Number(b.amount), gift = b.gift ? String(b.gift) : undefined;
    if (!validAmount(n) || (gift && !(Object.hasOwn(GIFTS, gift) && GIFTS[gift] === n))) return send(res, 400, { error: 'Неверная сумма' });
    if (v.owner === uid) return send(res, 400, { error: 'Нельзя отправить самому себе' });
    if (!find(v.id)) return send(res, 404, { error: 'Ролик недоступен' });
    if (balance(uid) < n) return send(res, 402, { error: 'Не хватает персиков' });
    addPeaches(uid, -n); addPeaches(v.owner, n); v.peaches = (v.peaches || 0) + n;
    v.comments.push({ id: crypto.randomUUID().slice(0, 8), uid, text: '', peach: n, gift, at: Date.now() }); // подарок виден в комментариях
    await flush();
    if (!db.banned[v.owner] && !isAdmin(v.owner)) say(v.owner, notes(v.owner).gift(n, v.title));
    return send(res, 200, { balance: balance(uid), peaches: v.peaches });
  }
  if (action === 'save') {
    v.saves ||= {};
    if (v.saves[uid]) delete v.saves[uid]; else v.saves[uid] = Date.now();
    save(); return send(res, 200, { saved: !!v.saves[uid] });
  }
  if (action === 'broken') { // телефон не смог показать видео: причина видна в логах Render
    const why = String((await json(req)).why || '').slice(0, 200);
    console.warn('video broken:', v.id, v.file, why, '|', String(req.headers['user-agent'] || '').slice(0, 160));
    return send(res, 200, {});
  }
  if (action === 'view') { v.views++; history(uid, v.id)[1] = Date.now(); save(); return send(res, 200, {}); }
  if (action === 'watch') {
    const part = Number((await json(req)).part);
    if (!(part >= 0)) return send(res, 400, {});
    const h = history(uid, v.id), p = Math.round(Math.min(part, 2) * 100) / 100;
    // в статистику ролика идёт только первый просмотр человека, чтобы её нельзя было накрутить повторами
    if (h[0] === null) { v.plays = (v.plays || 0) + 1; v.watch = (v.watch || 0) + Math.min(p, 1); }
    h[0] = Math.max(h[0] || 0, p); h[1] = Date.now(); save();
    return send(res, 200, {});
  }
  if (action === 'report') {
    const reason = String((await json(req)).reason || '').trim().slice(0, 500);
    if (!reason) return send(res, 400, { error: 'Опишите причину жалобы' });
    if (!v.report) { v.report = { by: uid, reason }; v.hidden = true; save(); sendReport(v, uid, reason).catch(e => console.error('report:', e.message)); }
    return send(res, 200, {});
  }
  if (action === 'delete' && (admin || v.owner === uid)) { removeVideo(v); return send(res, 200, {}); }
  if (action === 'ban' && admin) return send(res, ban(v.owner) ? 200 : 400, { error: 'Админа забанить нельзя' });
  send(res, 403, { error: 'Нет доступа' });
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  const fail = e => { console.error(e.message); send(res, e.code === 413 ? 413 : 500, { error: 'Ошибка сервера' }); };
  if (url.pathname === '/health') return send(res, 200, { status: 'ok', uptime: process.uptime() });
  if (!db && (req.method === 'POST' || /^\/(api|media)\//.test(url.pathname))) return send(res, 503, { error: 'Сервер запускается, подождите минуту' });
  if (req.method === 'POST' && req.url === WEBHOOK_PATH) {
    if (req.headers['x-telegram-bot-api-secret-token'] !== WEBHOOK_SECRET) { send(res, 401, { ok: false }); return req.destroy(); }
    return readBody(req, 2 * 1048576).then(async b => {
      const update = JSON.parse(b);
      console.log('[upd]', Object.keys(update).filter(k => k !== 'update_id').join(','), update.message?.text?.split(' ')[0] || '');
      if (update.message?.successful_payment) { await onUpdate(update); return send(res, 200, { ok: true }); } // отвечаем только после записи
      send(res, 200, { ok: true }); return onUpdate(update);
    }).catch(fail);
  }
  if (url.pathname.startsWith('/api/')) return handleApi(req, res, url).catch(fail);
  if (url.pathname.startsWith('/media/')) return media(req, res, url).catch(fail);
  const name = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
  if (!['index.html', 'app.js', 'terms.js', 'gifts.js', 'peach.svg'].includes(name)) return send(res, 404, {});
  const gzip = /\bgzip\b/.test(req.headers['accept-encoding'] || '');
  res.writeHead(200, { 'content-type': TYPES[path.extname(name)], 'cache-control': 'no-cache', ...(gzip && { 'content-encoding': 'gzip' }) });
  const file = fs.createReadStream(path.join(__dirname, 'public', name));
  (gzip ? file.pipe(zlib.createGzip()) : file).pipe(res);
});
server.requestTimeout = 0;
const start = () => server.listen(PORT, async () => {
  console.log(`✅ Сервер на порту ${PORT}`);
  // на Render старая копия ещё работает: ждём, чтобы одна сессия не была подключена дважды
  await pause(Number(process.env.TG_START_DELAY ?? (process.env.RENDER ? 90 : 0)) * 1000);
  db = await store.load().catch(e => { console.error('❌ Старт:', e.message); process.exit(1); });
  for (const v of db.videos.filter(v => v.failed && !v.raw && Date.now() - v.failedAt > DAY)) removeVideo(v);
  // обработка прервана перезапуском: продолжаем из исходника в хранилище
  // не успели сохраниться в канал до перезапуска: собираем заново из исходника
  for (const v of db.videos.filter(v => v.ready && v.raw)) { v.ready = false; v.tries = 0; }
  const pending = db.videos.filter(v => !v.ready && !v.failed);
  for (const v of pending) v.raw ? enqueue(v.id) : failVideo(v, new Error('исходник потерян при перезапуске'));
  console.log('✅ База загружена');
  await loadEmoji();
  await setMenu();
  refreshChatMenus().catch(e => console.error('menu:', e.message));
  await loadBotName();
  const r = await api('setWebhook', { url: EXTERNAL_URL + WEBHOOK_PATH, secret_token: WEBHOOK_SECRET, allowed_updates: ['message', 'callback_query', 'pre_checkout_query'] });
  if (r.ok) console.log('✅ Webhook установлен');
  const w = (await api('getWebhookInfo', {})).result;
  console.log('[webhook] в очереди:', w?.pending_update_count, 'последняя ошибка:', w?.last_error_message || 'нет');
  keepAliveLoop(); heartbeatLoop();
});
start();

// ====== АНТИ-СЛИП (как в chat.js) ======
async function keepAliveLoop() {
  const url = `${EXTERNAL_URL}/health`, wait = ms => new Promise(r => setTimeout(r, ms));
  await wait(10000);
  for (;;) {
    for (let a = 1; a <= 3; a++) {
      try { const r = await fetch(url, { signal: AbortSignal.timeout(10000) }); console.log('🔄 Keep-alive:', r.status); break; }
      catch (e) { console.warn(`⚠️ Keep-alive (${a}/3): ${e.message}`); await wait(5000); }
    }
    await wait(150000);
  }
}
function heartbeatLoop() {
  setInterval(() => {
    const mod = EXTERNAL_URL.startsWith('https') ? https : http;
    const req = mod.get(`${EXTERNAL_URL}/health`, { timeout: 10000 }, res => res.resume());
    req.on('timeout', () => req.destroy());
    req.on('error', e => console.warn('⚠️ Heartbeat:', e.message));
  }, 240000);
}
