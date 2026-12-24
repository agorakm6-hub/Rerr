const $ = id => document.getElementById(id);
const W = window.Telegram?.WebApp ?? { initData: '', ready() {}, expand() {}, close() {}, isVersionAtLeast: () => false };
const demo = !W.initData; // открыто вне Telegram: только показ экранов
W.ready(); W.expand();
if (W.isVersionAtLeast('8.0')) W.requestFullscreen();
if (W.isVersionAtLeast('7.7')) W.disableVerticalSwipes();
setTimeout(() => { $('gate').hidden = false; $('splash').classList.add('out'); setTimeout(() => $('splash').remove(), 400); }, 2600);

// диалоги Telegram надёжнее браузерных alert/confirm внутри мини-аппа
const note = m => W.isVersionAtLeast('6.2') ? W.showAlert(m) : alert(m);
const ask = m => new Promise(ok => W.isVersionAtLeast('6.2') ? W.showConfirm(m, ok) : ok(confirm(m)));
let admin = false, tab = 'feed', offset = 0, seq = 0, repId, comId;
async function api(url, opt = {}) {
  if (demo) { if (opt.method) throw new Error('В браузере это только показ. Откройте через бота.'); return { items: [] }; }
  const r = await fetch(url, { ...opt, headers: { 'x-init-data': W.initData } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || 'Ошибка сети'), { status: r.status, got: j.got });
  return j;
}
const post = (url, body) => api(url, { method: 'POST', body: body && JSON.stringify(body) });
const el = (tag, parent, text = '', cls = '') => { const e = document.createElement(tag); e.textContent = text; e.className = cls; parent?.append(e); return e; };
const fail = e => { $('msg').textContent = e.message; };
const time = s => s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : '';
const seen = new Set();
const viewed = v => { if (!seen.has(v.id)) { seen.add(v.id); post(`api/v/${v.id}/view`).catch(() => {}); } };

function button(parent, icon, label, on) {
  const b = el('button', parent); b.type = 'button';
  b.innerHTML = `<svg class="ic" aria-hidden="true"><use href="#i-${icon}"/></svg>`;
  const t = el('span', b, label); b.onclick = () => on(b, t); return b;
}
function actions(v, box, gone) {
  const like = button(box, 'check', `${v.likes}`, async (b, t) => {
    try { const r = await post(`api/v/${v.id}/like`); v.liked = r.liked; v.likes = r.likes; t.textContent = r.likes; b.setAttribute('aria-pressed', r.liked); } catch (e) { note(e.message); }
  });
  like.setAttribute('aria-pressed', v.liked); like.setAttribute('aria-label', 'Лайк');
  like.querySelector('svg').innerHTML = '<path d="M12 21C5 16 3 12.5 3 9a4.8 4.8 0 019-2.4A4.8 4.8 0 0121 9c0 3.5-2 7-9 12z" fill="currentColor"/>';
  like.querySelector('svg').setAttribute('viewBox', '0 0 24 24');
  const chat = button(box, 'eye', `${v.comments}`, () => openComments(v));
  chat.setAttribute('aria-label', 'Комментарии');
  chat.querySelector('svg').setAttribute('viewBox', '0 0 24 24');
  chat.querySelector('svg').innerHTML = '<path d="M4 4h16a1 1 0 011 1v11a1 1 0 01-1 1H10l-5 4v-4H4a1 1 0 01-1-1V5a1 1 0 011-1z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>';
  button(box, 'flag', 'Жалоба', () => { repId = v.id; $('reason').value = ''; $('repMsg').textContent = ''; $('rep').showModal(); });
  const act = a => async () => { if (!await ask(a === 'ban' ? 'Забанить автора и удалить все его ролики?' : 'Удалить?')) return; try { await post(`api/v/${v.id}/${a}`); gone(); } catch (e) { note(e.message); } };
  if (admin || v.mine) button(box, 'trash', 'Удалить', act('delete'));
  if (admin && !v.mine) button(box, 'ban', 'Бан', act('ban'));
}

function play(v) {
  const s = $('stage'); s.replaceChildren();
  const m = el(v.kind === 'photo' ? 'img' : 'video', s);
  m.src = v.src;
  if (v.kind === 'video') { Object.assign(m, { controls: true, autoplay: true, playsInline: true, poster: v.thumb }); m.onplay = () => viewed(v); } else viewed(v);
  el('h3', s, v.title); el('small', s, `${v.views} просмотров  ${v.tags}`); el('p', s, v.desc);
  actions(v, el('div', s, '', 'row'), () => { $('player').close(); load(); });
  $('player').showModal();
}
$('player').onclose = () => $('stage').replaceChildren();
$('close').onclick = () => $('player').close();

// в Shorts файл подключён только у текущего ролика и соседних
const watch = new IntersectionObserver(list => {
  for (const { target, isIntersecting } of list) {
    if (!isIntersecting) continue;
    const all = [...$('shorts').children], i = all.indexOf(target);
    all.forEach((card, j) => {
      const video = card.querySelector('video');
      if (Math.abs(i - j) <= 1) { if (!video.src) video.src = video.dataset.src; if (i !== j) video.pause(); }
      else if (video.src) { video.pause(); video.removeAttribute('src'); video.load(); }
    });
    const video = target.querySelector('video');
    video.play().catch(() => { video.muted = true; video.play().catch(() => {}); });
    viewed(target.v);
    if (i >= all.length - 3 && $('shorts').dataset.more) load(true);
  }
}, { root: $('shorts'), threshold: .7 });

function card(v) {
  if (tab === 'shorts') {
    const c = el('div', $('shorts'), '', 'short'), m = el('video', c); c.v = v;
    Object.assign(m, { loop: true, playsInline: true, preload: 'auto', poster: v.thumb }); m.dataset.src = v.src;
    m.onclick = () => { m.muted = false; m.paused ? m.play() : m.pause(); };
    actions(v, el('div', c, '', 'side'), () => load());
    el('p', c, v.title); watch.observe(c); return;
  }
  const c = el('button', $('list'), '', 'card'), img = el('img', c);
  img.loading = 'lazy'; img.decoding = 'async'; img.alt = ''; img.src = v.thumb;
  el('b', c, v.title); el('span', c, v.kind === 'photo' ? 'Фото' : time(v.sec), 'len');
  el('small', c, `${v.views} просмотров, ${v.likes} лайков`);
  c.onclick = () => play(v);
}
let loading = false;
async function load(next = false) {
  if (next && loading) return;
  const my = ++seq; loading = true;
  if (!next) { offset = 0; watch.disconnect(); $('list').replaceChildren(); $('shorts').replaceChildren(); $('msg').textContent = ''; }
  try {
    const d = await api(`api/feed?offset=${offset}&q=${encodeURIComponent($('q').value)}${tab === 'shorts' ? '&shorts=1' : ''}`);
    if (my !== seq) return;
    admin = !!d.admin; offset += d.items.length; d.items.forEach(card);
    $('more').hidden = tab !== 'feed' || !d.more; $('shorts').dataset.more = d.more ? '1' : '';
    if (!offset) { $('msg').textContent = 'Роликов пока нет.'; }
  } catch (e) { fail(e); } finally { if (my === seq) loading = false; }
}
function show(name) {
  tab = name; seq++; loading = false;
  for (const [id, n] of [['tFeed', 'feed'], ['tShorts', 'shorts'], ['tAdd', 'add']]) n === name ? $(id).setAttribute('aria-current', 'page') : $(id).removeAttribute('aria-current');
  $('form').hidden = name !== 'add'; $('list').hidden = name !== 'feed'; $('shorts').hidden = name !== 'shorts'; $('q').hidden = name !== 'feed'; $('more').hidden = true;
  $('msg').textContent = ''; $('shorts').querySelectorAll('video').forEach(v => v.pause());
  if (name !== 'add') load();
}
$('tFeed').onclick = () => show('feed'); $('tShorts').onclick = () => show('shorts'); $('tAdd').onclick = () => show('add');
$('more').onclick = () => load(true);
let typing; $('q').oninput = () => { clearTimeout(typing); typing = setTimeout(load, 300); };

async function openComments(v) {
  comId = v.id; $('comList').replaceChildren(); $('com').showModal();
  try { drawComments((await api(`api/v/${v.id}/comments`)).items); } catch (e) { el('p', $('comList'), e.message); }
}
function drawComments(items) {
  $('comList').replaceChildren();
  if (!items.length) el('p', $('comList'), 'Пока нет комментариев.');
  for (const c of items) {
    const box = el('div', $('comList'), '', 'c'), head = el('small', box, c.name); el('p', box, c.text);
    if (c.can) { const b = el('button', head, 'удалить'); b.onclick = async () => drawComments((await post(`api/v/${comId}/comments/${c.id}`)).items); }
    if (c.uid && admin) { const b = el('button', head, 'бан'); b.onclick = async () => { if (await ask('Забанить автора комментария?')) { await post(`api/ban/${c.uid}`); $('com').close(); $('player').close(); load(); } }; }
  }
}
$('comForm').onsubmit = async e => {
  e.preventDefault(); const text = $('comText').value.trim(); if (!text) return;
  try { drawComments((await post(`api/v/${comId}/comments`, { text })).items); $('comText').value = ''; } catch (err) { note(err.message); }
};
$('comClose').onclick = () => $('com').close();

$('file').onchange = () => { $('fname').textContent = $('file').files[0]?.name || 'Выбрать фото или видео из галереи'; };
const duration = file => new Promise(ok => {
  const v = document.createElement('video'), url = URL.createObjectURL(file), done = d => { URL.revokeObjectURL(url); ok(d); };
  v.preload = 'metadata'; v.onloadedmetadata = () => done(v.duration); v.onerror = () => done(0); v.src = url;
});
$('form').onsubmit = async e => {
  e.preventDefault();
  const form = e.target, file = $('file').files[0], b = form.querySelector('.hot');
  if (!file) return;
  b.disabled = true; $('prog').hidden = false; $('prog').value = 0; $('msg').textContent = 'Загружаю…';
  try {
    if (file.type.startsWith('video/') && await duration(file) > 3 * 60 + 1) throw new Error('Видео длиннее 3 минут');
    const f = form.elements;
    const { id, chunk } = await post('api/upload', { title: f.title.value, desc: f.desc.value, tags: f.tags.value, consent: f.consent.checked, size: file.size, mime: file.type });
    for (let got = 0, tries = 0; got < file.size;) {
      try { got = (await api(`api/upload/${id}?offset=${got}`, { method: 'PUT', body: file.slice(got, got + chunk) })).got; tries = 0; $('prog').value = got / file.size; }
      catch (err) {
        if (err.got !== undefined) got = err.got;
        if (++tries > 5 || [400, 401, 403, 404, 413].includes(err.status)) throw err;
        await new Promise(r => setTimeout(r, 1000 * tries));
      }
    }
    await post(`api/upload/${id}/done`);
    form.reset(); $('file').onchange(); $('msg').textContent = 'Загружено. Ролик появится в ленте после обработки.';
  } catch (err) { fail(err); }
  b.disabled = false; $('prog').hidden = true;
};

$('cancelRep').onclick = () => $('rep').close();
$('sendRep').onclick = async () => {
  const reason = $('reason').value.trim();
  if (!reason) { $('repMsg').textContent = 'Опишите причину жалобы'; return; }
  $('sendRep').disabled = true;
  try { await post(`api/v/${repId}/report`, { reason }); $('rep').close(); $('player').close(); await load(); $('msg').textContent = 'Жалоба отправлена модератору'; }
  catch (e) { $('repMsg').textContent = e.message; }
  $('sendRep').disabled = false;
};
$('openTos').onclick = e => { e.preventDefault(); $('tos').showModal(); $('tos').scrollTop = 0; };
$('closeTos').onclick = () => $('tos').close();
$('enter').onclick = () => { $('gate').hidden = true; $('app').hidden = false; load(); };
$('leave').onclick = () => { if (demo) $('gate').textContent = 'Доступ закрыт. Сайт только для взрослых.'; else W.close(); };
