// Хранилище: записи в Turso, файлы в Backblaze B2 (S3 API). Без переменных всё лежит на диске (для локального запуска).
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const E = process.env;
const DATA = path.resolve(__dirname, E.DATA_DIR || 'data'), MEDIA = path.join(DATA, 'media'), TMP = path.join(DATA, 'tmp');
for (const d of [MEDIA, TMP]) fs.mkdirSync(d, { recursive: true });

const TURSO = (E.TURSO_DATABASE_URL || '').replace(/^libsql:/, 'https:').replace(/\/$/, '');
const S3 = E.B2_ENDPOINT && { url: new URL(/^https?:/.test(E.B2_ENDPOINT) ? E.B2_ENDPOINT : 'https://' + E.B2_ENDPOINT),
  bucket: E.B2_BUCKET, key: E.B2_KEY_ID, secret: E.B2_APP_KEY, region: E.B2_REGION || /s3\.([^.]+)\./.exec(E.B2_ENDPOINT)?.[1] || 'us-east-1' };
// на Render диск стирается, поэтому без внешнего хранилища не стартуем
if (E.RENDER && (!TURSO || !S3)) throw new Error('Заполни TURSO_* и B2_* в настройках Render');
if (S3 && !(S3.bucket && S3.key && S3.secret)) throw new Error('Нужны B2_BUCKET, B2_KEY_ID, B2_APP_KEY');

// ---- Turso ----
async function sql(statements) {
  const arg = v => ({ type: 'text', value: v });
  const r = await fetch(TURSO + '/v2/pipeline', { method: 'POST', signal: AbortSignal.timeout(20000),
    headers: { authorization: 'Bearer ' + E.TURSO_AUTH_TOKEN, 'content-type': 'application/json' },
    body: JSON.stringify({ requests: [...statements.map(([q, ...a]) => ({ type: 'execute', stmt: { sql: q, args: a.map(arg) } })), { type: 'close' }] }) });
  if (!r.ok) throw new Error('Turso ' + r.status);
  const out = (await r.json()).results;
  const bad = out.find(x => x.type === 'error');
  if (bad) throw new Error('Turso: ' + bad.error.message);
  return out;
}
const DB = path.join(DATA, 'db.json'), saved = new Map();
const empty = () => ({ adults: {}, banned: {}, lang: {}, users: {}, ups: {}, hist: {}, ads: [], bal: {}, pays: {}, refs: {}, videos: [] });
const rows = db => new Map([...['adults', 'banned', 'lang', 'users', 'ups', 'ads', 'bal', 'pays', 'refs'].map(k => [k, JSON.stringify(db[k])]), ...db.videos.map(v => ['v:' + v.id, JSON.stringify(v)]),
  ...Object.entries(db.hist).map(([uid, h]) => ['h:' + uid, JSON.stringify(h)])]); // история просмотров: строка на человека
async function load() {
  if (!TURSO) return { ...empty(), ...(fs.existsSync(DB) ? JSON.parse(fs.readFileSync(DB)) : {}) };
  const [, res] = await sql([['CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL)'], ['SELECT k, v FROM kv']]);
  const db = empty();
  for (const [k, v] of res.response.result.rows) {
    saved.set(k.value, v.value);
    if (k.value.startsWith('v:')) db.videos.push(JSON.parse(v.value));
    else if (k.value.startsWith('h:')) db.hist[k.value.slice(2)] = JSON.parse(v.value);
    else db[k.value] = JSON.parse(v.value);
  }
  db.videos.sort((a, b) => a.at - b.at);
  return db;
}
// пишем только изменившиеся строки
let chain = Promise.resolve();
function persist(db) {
  chain = chain.then(async () => {
    if (!TURSO) { fs.writeFileSync(DB + '.tmp', JSON.stringify(db)); return fs.renameSync(DB + '.tmp', DB); }
    const now = rows(db), changes = [];
    for (const [k, v] of now) if (saved.get(k) !== v) changes.push(['INSERT INTO kv (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v', k, v]);
    for (const k of saved.keys()) if (!now.has(k)) changes.push(['DELETE FROM kv WHERE k = ?', k]);
    if (!changes.length) return;
    await sql(changes);
    saved.clear(); for (const [k, v] of now) saved.set(k, v);
  });
  const result = chain;
  chain = chain.catch(() => {});
  return result;
}

// ---- B2 (подпись AWS SigV4) ----
const hmac = (k, v) => crypto.createHmac('sha256', k).update(v).digest();
const enc = s => encodeURIComponent(s).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());
function presign(method, name, seconds, date = new Date()) {
  const amz = date.toISOString().replace(/[-:]|\.\d{3}/g, ''), day = amz.slice(0, 8), scope = `${day}/${S3.region}/s3/aws4_request`;
  const uri = `/${S3.bucket}/${enc(name)}`;
  const query = Object.entries({ 'X-Amz-Algorithm': 'AWS4-HMAC-SHA256', 'X-Amz-Credential': `${S3.key}/${scope}`, 'X-Amz-Date': amz,
    'X-Amz-Expires': String(seconds), 'X-Amz-SignedHeaders': 'host' }).map(([k, v]) => `${k}=${enc(v)}`).join('&');
  const canonical = [method, uri, query, `host:${S3.url.host}\n`, 'host', 'UNSIGNED-PAYLOAD'].join('\n');
  const text = ['AWS4-HMAC-SHA256', amz, scope, crypto.createHash('sha256').update(canonical).digest('hex')].join('\n');
  const key = ['s3', 'aws4_request'].reduce(hmac, hmac(hmac('AWS4' + S3.secret, day), S3.region));
  return `${S3.url.origin}${uri}?${query}&X-Amz-Signature=${hmac(key, text).toString('hex')}`;
}
const TYPE = { '.mp4': 'video/mp4', '.jpg': 'image/jpeg' };
async function put(name, file) {
  if (!S3) return fs.promises.copyFile(file, path.join(MEDIA, name));
  for (let a = 1; ; a++) {
    const r = await fetch(presign('PUT', name, 3600), { method: 'PUT', duplex: 'half', body: fs.createReadStream(file),
      headers: { 'content-type': TYPE[path.extname(name)], 'content-length': String(fs.statSync(file).size) } }).catch(e => ({ ok: false, status: e.message }));
    if (r.ok) return;
    if (a === 3) throw new Error('B2 upload ' + r.status);
    await new Promise(s => setTimeout(s, 2000 * a));
  }
}
async function del(name) {
  if (!S3) return fs.promises.rm(path.join(MEDIA, name), { force: true });
  const r = await fetch(presign('DELETE', name, 600), { method: 'DELETE' });
  if (!r.ok && r.status !== 404) console.error('B2 delete', r.status, name);
}
// ссылка на файл; срок округляется по часам, чтобы браузер брал файл из кэша
const link = (name, seconds) => presign('GET', name, seconds, seconds > 43200 ? new Date() : new Date(Math.floor(Date.now() / 216e5) * 216e5));

module.exports = { DATA, MEDIA, TMP, remote: !!S3, load, persist, put, del, link, presign };
