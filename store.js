// База данных в приватных каналах Telegram (через аккаунт, gramjs). Без TG_SESSION всё лежит на диске (локальный запуск).
// Каналы: по одному на таблицу (JSON.gz, хранятся 5 последних версий) и один для файлов (#f имя).
const fs = require('fs'), path = require('path'), crypto = require('crypto'), zlib = require('zlib');
const E = process.env;
const DATA = path.resolve(__dirname, E.DATA_DIR || 'data'), MEDIA = path.join(DATA, 'media'), TMP = path.join(DATA, 'tmp');
for (const d of [MEDIA, TMP]) fs.mkdirSync(d, { recursive: true });
const DB = path.join(DATA, 'db.json');
const remoteOn = !!E.TG_SESSION;
if (E.RENDER && !remoteOn) throw new Error('Заполни TG_API_ID, TG_API_HASH, TG_SESSION в настройках Render');

const PREFIX = E.TG_DB_NAME || 'RedPeachBd', KEEP = 5, CACHE_MAX = Number(E.CACHE_MB || 1000) * 1048576;
const TABLES = { users: ['adults', 'lang', 'users', 'prof', 'subs'], bans: ['banned'], bank: ['bal', 'pays', 'contests'], refs: ['refs'], videos: ['videos'], stats: ['hist', 'ups'], ads: ['ads'] };
const empty = () => ({ adults: {}, banned: {}, lang: {}, users: {}, ups: {}, hist: {}, ads: [], bal: {}, pays: {}, refs: {}, contests: [], prof: {}, subs: {}, videos: [] });

let client, Api, bigInt;
const channels = {}, files = new Map(), versions = {}, saved = {}, msgs = new Map();

async function connect() {
  const tg = require('telegram'), { StringSession } = require('telegram/sessions');
  Api = tg.Api; bigInt = require('big-integer');
  client = new tg.TelegramClient(new StringSession(E.TG_SESSION), Number(E.TG_API_ID), E.TG_API_HASH, { connectionRetries: 10, floodSleepThreshold: 300 });
  console.log('[db] подключаюсь к Telegram');
  await client.connect();
  console.log('[db] подключён, проверяю сессию');
  if (!await client.checkAuthorization()) throw new Error('TG_SESSION не действует, получите новую: node login.js');
  // ищем свои каналы и только потом создаём недостающие
  const wanted = new Map(['files', ...Object.keys(TABLES)].map(k => [`${PREFIX} · ${k}`, k]));
  console.log('[db] ищу каналы');
  for await (const d of client.iterDialogs({})) {
    const key = wanted.get(d.entity?.title);
    if (key && d.entity.creator && !d.entity.left) channels[key] ||= d.entity;
  }
  for (const [title, key] of wanted) if (!channels[key]) {
    const r = await client.invoke(new Api.channels.CreateChannel({ title, about: 'Служебный канал базы. Не удалять и не переименовывать.', broadcast: true }));
    channels[key] = r.chats[0];
    console.log('Создан канал', title);
  }
  console.log('[db] каналы найдены:', Object.keys(channels).join(', '));
  // оглавление файлов восстанавливается из самого канала
  for await (const m of client.iterMessages(channels.files, {})) {
    const name = /^#f (\S+)$/.exec(m.message || '')?.[1];
    if (name && m.media?.document && !files.has(name)) files.set(name, { id: m.id, size: Number(String(m.media.document.size)) });
  }
}
const send = (key, file, caption) => client.sendFile(channels[key], { file, caption, forceDocument: true, workers: 4 });

// ---- таблицы ----
async function readTable(key) {
  const found = [];
  for await (const m of client.iterMessages(channels[key], { limit: 20 })) if (m.message === '#db ' + key && m.media) found.push(m);
  versions[key] = found.map(m => m.id);
  for (const m of found) {
    const tmp = path.join(TMP, `db-${key}.gz`);
    try {
      await client.downloadMedia(m, { outputFile: tmp });
      return JSON.parse(zlib.gunzipSync(fs.readFileSync(tmp)));
    } catch (e) { console.error('Битая версия таблицы', key, e.message); }
    finally { fs.rmSync(tmp, { force: true }); }
  }
  if (found.length) throw new Error('Не читается таблица ' + key); // пустой базой поверх настоящей не стартуем
  return null;
}
async function writeTable(key, json) {
  const tmp = path.join(TMP, key + '.json.gz');
  fs.writeFileSync(tmp, zlib.gzipSync(json));
  try {
    const m = await send(key, tmp, '#db ' + key);
    versions[key] = [m.id, ...(versions[key] || [])];
    const old = versions[key].splice(KEEP);
    if (old.length) await client.deleteMessages(channels[key], old, { revoke: true }).catch(e => console.error('cleanup:', e.message));
  } finally { fs.rmSync(tmp, { force: true }); }
}
const pick = (db, key) => JSON.stringify(Object.fromEntries(TABLES[key].map(k => [k, db[k]])));

// разовый перенос записей из Turso, пока каналы пустые
async function fromTurso() {
  const url = (E.TURSO_DATABASE_URL || '').replace(/^libsql:/, 'https:').replace(/\/$/, '');
  if (!url) return null;
  const r = await fetch(url + '/v2/pipeline', { method: 'POST', headers: { authorization: 'Bearer ' + E.TURSO_AUTH_TOKEN, 'content-type': 'application/json' },
    body: JSON.stringify({ requests: [{ type: 'execute', stmt: { sql: 'SELECT k, v FROM kv' } }, { type: 'close' }] }) });
  if (!r.ok) throw new Error('Turso ' + r.status);
  const res = (await r.json()).results[0];
  if (res.type === 'error') throw new Error('Turso: ' + res.error.message);
  const db = empty();
  for (const [k, v] of res.response.result.rows) {
    if (k.value.startsWith('v:')) db.videos.push(JSON.parse(v.value));
    else if (k.value.startsWith('h:')) db.hist[k.value.slice(2)] = JSON.parse(v.value);
    else db[k.value] = JSON.parse(v.value);
  }
  db.videos.sort((a, b) => a.at - b.at);
  return db;
}
async function load() {
  if (!remoteOn) return { ...empty(), ...(fs.existsSync(DB) ? JSON.parse(fs.readFileSync(DB)) : {}) };
  await connect();
  const db = empty();
  let any = false;
  for (const key of Object.keys(TABLES)) {
    console.log('[db] читаю таблицу', key);
    const data = await readTable(key);
    if (data) { any = true; Object.assign(db, data); saved[key] = pick(db, key); }
  }
  if (!any) {
    const old = await fromTurso();
    if (old) { await persist(old); console.log('Записи из Turso перенесены в каналы'); return old; }
  }
  // рефералы переехали из канала bank в свой: переносим сразу, пока bank не перезаписан без них
  if (any && !saved.refs) { await writeTable('refs', pick(db, 'refs')); saved.refs = pick(db, 'refs'); }
  return db;
}
let chain = Promise.resolve();
function persist(db) {
  const result = chain.then(async () => {
    if (!remoteOn) { fs.writeFileSync(DB + '.tmp', JSON.stringify(db)); return fs.renameSync(DB + '.tmp', DB); }
    for (const key of Object.keys(TABLES)) {
      const json = pick(db, key);
      if (saved[key] === json) continue;
      await writeTable(key, json);
      saved[key] = json;
    }
  });
  chain = result.catch(() => {});
  return result;
}

// ---- файлы ----
const local = name => path.join(MEDIA, name);
function prune(keep) {
  const list = fs.readdirSync(MEDIA).map(f => ({ f, s: fs.statSync(local(f)) })).sort((a, b) => a.s.mtimeMs - b.s.mtimeMs);
  let total = list.reduce((n, x) => n + x.s.size, 0);
  for (const x of list) if (total > CACHE_MAX && x.f !== keep) { fs.rmSync(local(x.f), { force: true }); total -= x.s.size; }
}
async function put(name, file) {
  if (!name.startsWith('raw-')) { fs.copyFileSync(file, local(name)); }
  if (!remoteOn) { if (name.startsWith('raw-')) fs.copyFileSync(file, local(name)); return; }
  // Telegram берёт имя файла из пути, поэтому отправляем копию под нужным именем
  const dir = fs.mkdtempSync(path.join(TMP, 'up-')), tmp = path.join(dir, name);
  try {
    fs.copyFileSync(file, tmp);
    const m = await send('files', tmp, '#f ' + name);
    files.set(name, { id: m.id, size: fs.statSync(tmp).size });
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  prune(name);
}
async function message(name) {
  const hit = msgs.get(name);
  if (hit && Date.now() - hit.at < 20 * 60e3) return hit.m;
  const entry = files.get(name);
  if (!entry) return null;
  const [m] = await client.getMessages(channels.files, { ids: [entry.id] });
  if (!m?.media) return null;
  msgs.set(name, { m, at: Date.now() });
  return m;
}
async function get(name, dest) {
  if (fs.existsSync(local(name))) return fs.promises.copyFile(local(name), dest);
  const m = remoteOn && await message(name);
  if (!m) throw new Error('нет файла ' + name);
  await client.downloadMedia(m, { outputFile: dest });
}
let filling = Promise.resolve();
const queued = new Set();
function cache(name) {
  if (queued.has(name) || files.get(name).size > CACHE_MAX) return;
  queued.add(name);
  filling = filling.then(async () => {
    const tmp = path.join(TMP, 'c-' + name);
    try { await get(name, tmp); fs.renameSync(tmp, local(name)); prune(name); }
    catch (e) { console.error('cache:', name, e.message); }
    finally { fs.rmSync(tmp, { force: true }); queued.delete(name); }
  });
}
// чтение куска файла прямо из канала: для плеера, пока файла нет в кэше
async function open(name) {
  const m = remoteOn && await message(name);
  if (!m) return null;
  cache(name);
  return { size: files.get(name).size, async *read(from, to) {
    const STEP = 512 * 1024;
    let pos = from - from % STEP;
    for await (const chunk of client.iterDownload({ file: m.media, offset: bigInt(pos), requestSize: STEP })) {
      const a = Math.max(from - pos, 0), b = Math.min(to + 1 - pos, chunk.length);
      if (b > a) yield chunk.subarray(a, b);
      pos += chunk.length;
      if (pos > to) break;
    }
  } };
}
async function del(name) {
  fs.rmSync(local(name), { force: true });
  const entry = files.get(name);
  if (!entry) return;
  await client.deleteMessages(channels.files, [entry.id], { revoke: true });
  files.delete(name); msgs.delete(name);
}

// ---- перенос файлов из старого Backblaze B2 (/migrate) ----
const OLD = E.B2_ENDPOINT && E.B2_BUCKET && E.B2_KEY_ID && E.B2_APP_KEY && { url: new URL(/^https?:/.test(E.B2_ENDPOINT) ? E.B2_ENDPOINT : 'https://' + E.B2_ENDPOINT),
  region: E.B2_REGION || /s3\.([^.]+)\./.exec(E.B2_ENDPOINT)?.[1] || 'us-east-1' };
const hmac = (k, v) => crypto.createHmac('sha256', k).update(v).digest();
const enc = s => encodeURIComponent(s).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());
function oldLink(name) {
  const amz = new Date().toISOString().replace(/[-:]|\.\d{3}/g, ''), day = amz.slice(0, 8), scope = `${day}/${OLD.region}/s3/aws4_request`;
  const uri = `/${E.B2_BUCKET}/${enc(name)}`;
  const query = Object.entries({ 'X-Amz-Algorithm': 'AWS4-HMAC-SHA256', 'X-Amz-Credential': `${E.B2_KEY_ID}/${scope}`, 'X-Amz-Date': amz,
    'X-Amz-Expires': '3600', 'X-Amz-SignedHeaders': 'host' }).map(([k, v]) => `${k}=${enc(v)}`).join('&');
  const canonical = ['GET', uri, query, `host:${OLD.url.host}\n`, 'host', 'UNSIGNED-PAYLOAD'].join('\n');
  const text = ['AWS4-HMAC-SHA256', amz, scope, crypto.createHash('sha256').update(canonical).digest('hex')].join('\n');
  const key = ['s3', 'aws4_request'].reduce(hmac, hmac(hmac('AWS4' + E.B2_APP_KEY, day), OLD.region));
  return `${OLD.url.origin}${uri}?${query}&X-Amz-Signature=${hmac(key, text).toString('hex')}`;
}
async function migrate(name) {
  if (files.has(name)) return files.get(name).size;
  const tmp = path.join(TMP, 'm-' + name);
  try {
    const r = await fetch(oldLink(name));
    if (!r.ok) throw new Error('B2 ' + r.status);
    await require('stream/promises').pipeline(r.body, fs.createWriteStream(tmp));
    await put(name, tmp);
    return files.get(name).size;
  } finally { fs.rmSync(tmp, { force: true }); }
}
const close = async () => { await client?.disconnect(); };

module.exports = { DATA, MEDIA, TMP, canMigrate: !!(remoteOn && OLD), load, persist, put, get, del, open, migrate, close };
