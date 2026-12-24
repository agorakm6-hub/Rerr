// RedPeach: бот (webhook) + API мини-аппа
const http = require('http'), https = require('https'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { spawn } = require('child_process');
const zlib = require('zlib');
try { process.loadEnvFile(path.join(__dirname, '.env')); } catch {}
const BOT_TOKEN = process.env.BOT_TOKEN || '';
const PORT = process.env.PORT || 10000;
const EXTERNAL_URL = (process.env.RENDER_EXTERNAL_URL || process.env.WEBHOOK_URL || '').replace(/\/$/, '');
if (!BOT_TOKEN || !EXTERNAL_URL) { console.error('❌ Нужны BOT_TOKEN и RENDER_EXTERNAL_URL (или WEBHOOK_URL)'); process.exit(1); }
const WEBHOOK_PATH = `/bot${BOT_TOKEN}`;
const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET || crypto.randomBytes(24).toString('hex');
const ADMIN_ID = process.env.ADMIN_ID || '6811074441';
const FFMPEG = process.env.FFMPEG_PATH || require('ffmpeg-static');
const MAX_FILE = Number(process.env.MAX_FILE_MB || 500) * 1048576, CHUNK = 4 * 1048576, MAX_SEC = 3 * 60;

const store = require('./store');
const { MEDIA, TMP } = store;
let db, timer;
const flush = () => { clearTimeout(timer); timer = null; return store.persist(db).catch(e => { console.error('save:', e.message); save(5000); }); };
const save = (ms = 500) => { timer ||= setTimeout(flush, ms); };
process.on('SIGTERM', () => flush().finally(() => process.exit(0)));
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
const filesOf = v => [...new Set([v.file, v.thumb].filter(Boolean))];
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
  for (const v of db.videos) v.comments = v.comments.filter(c => String(c.uid) !== String(uid));
  for (const [id, u] of uploads) if (String(u.owner) === String(uid)) dropUpload(id);
  save(); return true;
}

const modButtons = v => ({ inline_keyboard: [
  [{ text: '🗑 Удалить ролик', callback_data: 'del:' + v.id }, { text: '⛔ Бан автора', callback_data: 'ban:' + v.id }],
  [{ text: '✅ Оставить', callback_data: 'keep:' + v.id }]] });
// жалоба приходит вместе с самим файлом; Bot API принимает от бота до 50 МБ
async function sendReport(v, by, reason) {
  const link = fileUrl(v.file, 7 * 864e5, true);
  const caption = `🚩 Жалоба: ${v.title}\nАвтор: ${v.owner}\nОт: ${by}\nПричина: ${reason}\nПолный файл (7 дней): ${link}`.slice(0, 1024);
  let file = path.join(MEDIA, v.file), clip, copy;
  if (store.remote) {
    copy = path.join(TMP, 'r-' + v.file);
    file = await fetch(link).then(async r => { if (!r.ok) throw new Error(r.status); await require('stream/promises').pipeline(r.body, fs.createWriteStream(copy)); return copy; })
      .catch(e => { console.error('report file:', e.message); return null; });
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

async function onUpdate(u) {
  const m = u.message, q = u.callback_query;
  const from = (m || q)?.from;
  if (!from || db.banned[from.id]) return; // забаненным бот не отвечает вообще
  if ((q || m.chat.type === 'private') && !db.users[from.id]) { db.users[from.id] = 1; save(); }
  if (m?.chat.type === 'private') {
    const [cmd, arg] = (m.text || '').split(/\s+/);
    if (isAdmin(m.from.id) && /^\d+$/.test(arg || '')) {
      if (cmd === '/ban') return say(m.chat.id, ban(arg) ? `Забанен ${arg}, его ролики удалены` : 'Админа забанить нельзя');
      if (cmd === '/unban') { delete db.banned[arg]; save(); return say(m.chat.id, 'Разбанен ' + arg); }
    }
    if (isAdmin(m.from.id)) {
      if (cmd === '/send') {
        if (mailing) return say(m.chat.id, 'Предыдущая рассылка ещё идёт.');
        draft = {};
        return say(m.chat.id, 'Пришлите сообщение для рассылки: текст, фото или видео. Отмена: /cancel');
      }
      if (cmd === '/cancel') { draft = null; return say(m.chat.id, 'Рассылка отменена.'); }
      if (draft && !draft.id && !cmd.startsWith('/')) {
        draft.id = m.message_id;
        return say(m.chat.id, `Отправить это сообщение? Получателей: ${audience().length}`, { reply_parameters: { message_id: m.message_id },
          reply_markup: { inline_keyboard: [[{ text: '✅ Отправить', callback_data: 'bc:yes:' + m.message_id }, { text: '✖️ Отмена', callback_data: 'bc:no:' + m.message_id }]] } });
      }
    }
    if (cmd !== '/start') return;
    return say(m.chat.id, 'Выберите язык · Choose a language · Оберіть мову · Alege limba', { reply_markup: { inline_keyboard: [
      [{ text: '🇷🇺 Русский', callback_data: 'lang:ru' }], [{ text: '🇬🇧 English', callback_data: 'lang:en' }], [{ text: '🇺🇦 Українська', callback_data: 'lang:uk' }], [{ text: '🇷🇴 Română', callback_data: 'lang:ro' }]] } });
  }
  if (!q?.data) return;
  const [kind, value, ref] = q.data.split(':'), answer = text => api('answerCallbackQuery', { callback_query_id: q.id, text });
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
    else if (kind === 'keep') { delete v.report; v.hidden = false; save(); }
    else if (!ban(v.owner)) removeVideo(v);
    const done = { del: '🗑 Удалено', ban: '⛔ Автор забанен, ролики удалены', keep: '✅ Оставлено' }[kind];
    await answer(done);
    return q.message && api('editMessageReplyMarkup', { chat_id: q.message.chat.id, message_id: q.message.message_id, reply_markup: { inline_keyboard: [[{ text: done, callback_data: 'done:' }]] } });
  }
  await answer();
  if (!q.message) return;
  const chat = q.message.chat.id, drop = () => api('deleteMessage', { chat_id: chat, message_id: q.message.message_id });
  if (kind === 'lang' && T[value]) {
    db.lang[q.from.id] = value; save();
    await drop();
    await sendEmoji(chat, EMOJI.ask, ' ' + T[value].ask, { reply_markup: { inline_keyboard: [[{ text: T[value].yes, callback_data: 'age:yes' }], [{ text: T[value].no, callback_data: 'age:no' }]] } });
  } else if (kind === 'age') {
    const t = T[db.lang[q.from.id]] || T.ru;
    await drop();
    if (value !== 'yes') { delete db.adults[q.from.id]; save(); return say(chat, t.bye); }
    db.adults[q.from.id] = Date.now(); save();
    await sendEmoji(chat, EMOJI.done);
    await say(chat, t.enter, { reply_markup: { inline_keyboard: [[{ text: t.open, web_app: { url: `${EXTERNAL_URL}/?lang=${db.lang[q.from.id] || 'ru'}` } }]] } });
  }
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
async function processUpload(u) {
  const v = find(u.id); if (!v) return;
  const src = path.join(TMP, u.id), out = f => path.join(TMP, 'out-' + f);
  try {
    const info = await probe(src);
    if (!info.video) throw new Error('Файл не похож на фото или видео');
    if (v.kind === 'photo') {
      v.file = v.id + '.jpg';
      await run(['-y', '-i', src, '-frames:v', '1', '-vf', "scale='min(1600,iw)':-2", '-map_metadata', '-1', out(v.file)]);
      v.thumb = v.file;
    } else {
      if (!info.sec || info.sec > MAX_SEC + 1) throw new Error('Видео длиннее 3 минут');
      v.sec = Math.round(info.sec); v.short = true;
      v.file = v.id + '.mp4';
      // h264/aac только перепаковываем (быстро), остальное перекодируем
      const heavy = fs.statSync(src).size * 8 / info.sec > Number(process.env.TRANSCODE_OVER_MBPS || 6) * 1e6; // тяжёлое сжимаем, чтобы экономить место
      const copy = !heavy && info.video[1] === 'h264' && /yuv420p/.test(info.video[0]) && (!info.audio || info.audio[1] === 'aac');
      await run(['-y', '-i', src, '-map', '0:v:0', '-map', '0:a:0?', ...(copy ? ['-c', 'copy']
        : ['-c:v', 'libx264', '-preset', 'superfast', '-crf', '24', '-pix_fmt', 'yuv420p', '-vf', "scale='if(gt(iw,ih),min(1280,iw),-2)':'if(gt(iw,ih),-2,min(1280,ih))'", '-c:a', 'aac', '-threads', '2']),
        '-map_metadata', '-1', '-movflags', '+faststart', out(v.file)]);
      v.thumb = v.id + '.jpg';
      await run(['-y', '-ss', String(Math.min(1, info.sec / 2)), '-i', out(v.file), '-frames:v', '1', '-vf', 'scale=480:-2', out(v.thumb)]);
    }
    for (const f of filesOf(v)) await store.put(f, out(f));
    if (!find(v.id)) return dropFiles(v); // удалили, пока обрабатывался
    v.ready = true; save();
    if (process.env.NOTIFY_UPLOADS !== '0' && !isAdmin(v.owner))
      say(ADMIN_ID, `🆕 ${v.title}\nАвтор: ${v.owner}\n${fileUrl(v.file, 864e5, true)}`, { reply_markup: modButtons(v) });
  } catch (e) {
    console.error('process:', e.message);
    removeVideo(v);
    const t = T[db.lang[u.owner]] || T.ru;
    if (!db.banned[u.owner]) say(u.owner, `${t.failed} «${v.title}»: ${e.message.startsWith('Видео') ? t.long : e.message.startsWith('Файл') ? t.bad : t.err}`);
  } finally { for (const f of [src, ...filesOf(v).map(out)]) fs.rmSync(f, { force: true }); }
}
let queue = Promise.resolve(); // по одному, чтобы не забить память
const enqueue = u => { queue = queue.then(() => processUpload(u)).catch(e => console.error(e)); };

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
// в B2 файл отдаётся напрямую по подписанной ссылке, локально через /media
const fileUrl = (file, ms, absolute) => store.remote ? store.link(file, Math.min(Math.round((ms || 432e5) / 1000), 604800)) : (absolute ? EXTERNAL_URL + '/' : '') + signed(file, ms);
const json = async req => JSON.parse((await readBody(req, 16000)).toString() || '{}');
const TYPES = { '.mp4': 'video/mp4', '.jpg': 'image/jpeg', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };
function media(req, res, url) {
  const file = path.basename(url.pathname), e = url.searchParams.get('e'), full = path.join(MEDIA, file);
  if (url.searchParams.get('s') !== sign(file, e) || Date.now() > Number(e) || !fs.existsSync(full)) return send(res, 403, {});
  const size = fs.statSync(full).size, m = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
  let from = 0, to = size - 1;
  if (m && (m[1] || m[2])) { if (m[1]) { from = +m[1]; if (m[2]) to = Math.min(+m[2], to); } else from = Math.max(size - +m[2], 0); }
  if (from > to) { res.writeHead(416, { 'content-range': `bytes */${size}` }); return res.end(); }
  res.writeHead(m ? 206 : 200, { 'content-type': TYPES[path.extname(file)], 'accept-ranges': 'bytes', 'content-length': to - from + 1,
    'cache-control': 'private, max-age=3600', ...(m && { 'content-range': `bytes ${from}-${to}/${size}` }) });
  fs.createReadStream(full, { start: from, end: to }).on('error', () => res.destroy()).pipe(res);
}

const uploads = new Map(); // id -> { owner, size, got, at, busy }
function dropUpload(id) { uploads.delete(id); fs.rmSync(path.join(TMP, id), { force: true }); }
setInterval(() => { for (const [id, u] of uploads) if (Date.now() - u.at > 6 * 3600e3) dropUpload(id); }, 600000).unref();

const nick = uid => 'Гость ' + (hmac(BOT_TOKEN, 'nick' + uid).readUInt32BE() % 9000 + 1000);
const view = (v, uid) => ({ id: v.id, kind: v.kind, title: v.title, desc: v.desc, tags: v.tags, sec: v.sec, short: v.short, views: v.views,
  likes: v.likes.length, liked: v.likes.includes(uid), comments: v.comments.length, mine: v.owner === uid,
  src: fileUrl(v.file), thumb: fileUrl(v.thumb) });

async function handleApi(req, res, url) {
  const user = auth(req.headers['x-init-data']);
  if (user && db.banned[user.id]) return send(res, 403, { banned: true });
  if (!user || !db.adults[user.id]) return send(res, 401, { error: 'Откройте через бота: /start и подтвердите 18+' });
  const uid = user.id, admin = isAdmin(uid), post = req.method === 'POST';
  const [, , root, id, action, sub] = url.pathname.split('/');

  if (root === 'me') return send(res, 200, { lang: db.lang[uid] || null });
  if (root === 'feed') {
    const off = Number(url.searchParams.get('offset')) || 0;
    const list = db.videos.filter(v => v.ready && !v.hidden && v.kind === 'video').reverse();
    return send(res, 200, { admin, items: list.slice(off, off + 20).map(v => view(v, uid)), more: list.length > off + 20 });
  }
  if (root === 'upload' && post && !id) {
    const b = await json(req), size = Number(b.size), title = String(b.title || '').trim().slice(0, 100);
    const kind = String(b.mime).startsWith('video/') ? 'video' : null;
    if (!kind || !title || !(size > 0)) return send(res, 400, { error: 'Нужны название и видео' });
    if (!b.consent) return send(res, 400, { error: 'Подтвердите возраст и согласие участников' });
    if (size > MAX_FILE) return send(res, 413, { error: 'Файл слишком большой' });
    if ([...uploads.values()].filter(u => u.owner === uid).length >= 3) for (const [k, u] of uploads) if (u.owner === uid && !u.busy) dropUpload(k);
    const disk = fs.statfsSync(TMP);
    if (disk.bavail * disk.bsize < size * 2 + 200e6) return send(res, 507, { error: 'На сервере нет места' });
    const vid = crypto.randomUUID();
    fs.writeFileSync(path.join(TMP, vid), '');
    uploads.set(vid, { id: vid, owner: uid, size, got: 0, parts: new Set(), busy: 0, at: Date.now(), meta: { kind, title, desc: String(b.desc || '').slice(0, 1000), tags: String(b.tags || '').slice(0, 100) } });
    return send(res, 200, { id: vid, chunk: CHUNK });
  }
  if (root === 'upload') {
    const u = uploads.get(id);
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
      uploads.delete(id);
      db.videos.push({ id, owner: uid, ...u.meta, ready: false, hidden: false, views: 0, likes: [], comments: [], at: Date.now() });
      save(); enqueue(u);
      return send(res, 200, {});
    }
  }
  if (root === 'ban' && post && admin) return send(res, ban(id) ? 200 : 400, {});

  const v = root === 'v' && find(id);
  if (!v || !v.ready || (v.hidden && !admin)) return send(res, 404, { error: 'Ролик недоступен' });
  if (action === 'comments') {
    if (post && sub) {
      const i = v.comments.findIndex(c => c.id === sub);
      if (i < 0 || (!admin && v.comments[i].uid !== uid)) return send(res, 403, { error: 'Нет доступа' });
      v.comments.splice(i, 1); save();
    } else if (post) {
      const text = String((await json(req)).text || '').trim().slice(0, 500);
      if (!text) return send(res, 400, { error: 'Пустой комментарий' });
      if (v.comments.some(c => c.uid === uid && Date.now() - c.at < 3000)) return send(res, 429, { error: 'Не так быстро' });
      v.comments.push({ id: crypto.randomUUID().slice(0, 8), uid, text, at: Date.now() }); save();
    }
    return send(res, 200, { items: v.comments.map(c => ({ id: c.id, name: nick(c.uid), text: c.text, can: admin || c.uid === uid, uid: admin ? c.uid : undefined })) });
  }
  if (!post) return send(res, 404, {});
  if (action === 'like') { const i = v.likes.indexOf(uid); i < 0 ? v.likes.push(uid) : v.likes.splice(i, 1); save(); return send(res, 200, { liked: i < 0, likes: v.likes.length }); }
  if (action === 'view') { v.views++; save(); return send(res, 200, {}); }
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
  if (req.method === 'POST' && req.url === WEBHOOK_PATH) {
    if (req.headers['x-telegram-bot-api-secret-token'] !== WEBHOOK_SECRET) { send(res, 401, { ok: false }); return req.destroy(); }
    return readBody(req, 2 * 1048576).then(b => { send(res, 200, { ok: true }); return onUpdate(JSON.parse(b)); }).catch(fail);
  }
  if (url.pathname === '/health') return send(res, 200, { status: 'ok', uptime: process.uptime() });
  if (url.pathname.startsWith('/api/')) return handleApi(req, res, url).catch(fail);
  if (url.pathname.startsWith('/media/')) return media(req, res, url);
  const name = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
  if (!['index.html', 'app.js'].includes(name)) return send(res, 404, {});
  const gzip = /\bgzip\b/.test(req.headers['accept-encoding'] || '');
  res.writeHead(200, { 'content-type': TYPES[path.extname(name)], 'cache-control': 'no-cache', ...(gzip && { 'content-encoding': 'gzip' }) });
  const file = fs.createReadStream(path.join(__dirname, 'public', name));
  (gzip ? file.pipe(zlib.createGzip()) : file).pipe(res);
});
server.requestTimeout = 0;
const start = async () => {
  db = await store.load();
  for (const v of db.videos.filter(v => !v.ready)) removeVideo(v); // обработка прервана перезапуском
  server.listen(PORT, async () => {
  console.log(`✅ Сервер на порту ${PORT}`);
  await loadEmoji();
  const r = await api('setWebhook', { url: EXTERNAL_URL + WEBHOOK_PATH, secret_token: WEBHOOK_SECRET, allowed_updates: ['message', 'callback_query'] });
  if (r.ok) console.log('✅ Webhook установлен');
  keepAliveLoop(); heartbeatLoop();
  });
};
start().catch(e => { console.error('❌ Старт:', e.message); process.exit(1); });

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
