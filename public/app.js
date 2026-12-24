const $ = id => document.getElementById(id);
const W = window.Telegram?.WebApp ?? { initData: '', ready() {}, expand() {}, close() {}, isVersionAtLeast: () => false };
const demo = !W.initData; // открыто вне Telegram: только показ экранов
W.ready(); W.expand();
if (W.isVersionAtLeast('8.0')) W.requestFullscreen();
if (W.isVersionAtLeast('7.7')) W.disableVerticalSwipes();

// ====== ЯЗЫК (выбирается в боте) ======
const L = {
  ru: {
    age: 'Вам уже есть 18?', only: 'Дальше материалы только для взрослых.', agree: 'Входя, вы подтверждаете свой возраст и принимаете', terms: 'условия использования', yes: 'Да, мне есть 18', no: 'Нет, выйти', closed: 'Доступ закрыт. Сайт только для взрослых.',
    report: 'Пожаловаться', reasonPh: 'Опишите, что нарушено в этом ролике', sendRep: 'Отправить модератору', cancel: 'Отмена', needReason: 'Опишите причину жалобы', reported: 'Жалоба отправлена модератору',
    tosTitle: 'Условия использования', tosIntro: 'RedPeach открыт только для взрослых. Пользуясь сервисом, вы соблюдаете правила ниже. Незнание правил не отменяет блокировку.', ok: 'Понятно',
    r1t: 'Только 18+', r1: 'Вам исполнилось 18 лет, и законы вашей страны разрешают смотреть такие материалы. Не передавайте доступ несовершеннолетним и не показывайте им содержимое сервиса.',
    r2t: 'Защита несовершеннолетних', r2: 'Любые сексуальные материалы с лицами младше 18 лет (CSAM) строго запрещены. Аккаунт блокируется навсегда, сведения передаются в правоохранительные органы.',
    r3t: 'Только по согласию', r3: 'Каждый в кадре совершеннолетний и согласен на съёмку и публикацию. Скрытая съёмка, слитые и чужие записи, дипфейки и принуждение запрещены.',
    r4t: 'Шокирующий контент', r4: 'Gore, кровь, увечья, убийства, жестокость к людям и животным запрещены. За публикацию аккаунт блокируется навсегда.',
    r5t: 'Модерация', r5: 'Материалы публикуются сразу, нарушения разбирает модератор. При блокировке доступ закрывается, а все ваши материалы удаляются.',
    r6t: 'Жалобы', r6: 'Заметили нарушение? Нажмите значок флажка и опишите причину. Ролик сразу скрывается из ленты до проверки модератором.',
    r7t: 'Ваши данные', r7: 'Мы храним Telegram ID, отметку о подтверждении возраста, ваши загрузки, лайки и комментарии. Другим пользователям ваше имя и ID не показываются, в комментариях вы «Гость».',
    add: 'Добавить', pick: 'Выбрать видео из галереи', title: 'Название', desc: 'Описание', tags: 'Теги через запятую', hint: 'Видео до 3 минут.', consent: 'Всем в кадре есть 18, они согласны на съёмку и публикацию', publish: 'Опубликовать',
    uploading: 'Загружаю…', uploaded: 'Загружено. Ролик появится после обработки.', tooLong: 'Видео длиннее 3 минут', empty: 'Роликов пока нет.',
    comments: 'Комментарии', comPh: 'Комментарий', noComments: 'Пока нет комментариев.', del: 'удалить', ban: 'бан', guest: 'Гость',
    like: 'Лайк', delete: 'Удалить', banBtn: 'Бан', askDel: 'Удалить?', askBan: 'Забанить автора и удалить все его ролики?', askBanCom: 'Забанить автора комментария?',
    net: 'Ошибка сети', demo: 'В браузере это только показ. Откройте через бота.'
  },
  en: {
    age: 'Are you 18 or older?', only: 'Adult content ahead.', agree: 'By entering you confirm your age and accept the', terms: 'terms of use', yes: 'Yes, I am 18+', no: 'No, leave', closed: 'Access denied. Adults only.',
    report: 'Report', reasonPh: 'Describe what this video violates', sendRep: 'Send to moderator', cancel: 'Cancel', needReason: 'Describe the reason', reported: 'Report sent to the moderator',
    tosTitle: 'Terms of use', tosIntro: 'RedPeach is for adults only. By using the service you follow the rules below. Not knowing them does not prevent a ban.', ok: 'Got it',
    r1t: '18+ only', r1: 'You are at least 18 and the laws of your country allow you to watch such content. Do not give minors access or show them anything from the service.',
    r2t: 'Protection of minors', r2: 'Any sexual material involving people under 18 (CSAM) is strictly forbidden. The account is banned permanently and the data is passed to law enforcement.',
    r3t: 'Consent only', r3: 'Everyone on camera is an adult and agreed to filming and publication. Hidden cameras, leaked or stolen recordings, deepfakes and coercion are forbidden.',
    r4t: 'Shocking content', r4: 'Gore, blood, mutilation, killings and cruelty to people or animals are forbidden. Publishing it means a permanent ban.',
    r5t: 'Moderation', r5: 'Uploads are published right away and a moderator handles violations. A ban closes your access and removes all your content.',
    r6t: 'Reports', r6: 'Seen a violation? Tap the flag icon and describe it. The video is hidden at once until a moderator checks it.',
    r7t: 'Your data', r7: 'We store your Telegram ID, the age confirmation, your uploads, likes and comments. Other users never see your name or ID; in comments you are a “Guest”.',
    add: 'Add', pick: 'Choose a video from the gallery', title: 'Title', desc: 'Description', tags: 'Tags, comma separated', hint: 'Videos up to 3 minutes.', consent: 'Everyone on camera is 18+ and agreed to filming and publication', publish: 'Publish',
    uploading: 'Uploading…', uploaded: 'Uploaded. The video will appear after processing.', tooLong: 'The video is longer than 3 minutes', empty: 'No videos yet.',
    comments: 'Comments', comPh: 'Comment', noComments: 'No comments yet.', del: 'delete', ban: 'ban', guest: 'Guest',
    like: 'Like', delete: 'Delete', banBtn: 'Ban', askDel: 'Delete?', askBan: 'Ban the author and remove all their videos?', askBanCom: 'Ban the comment author?',
    net: 'Network error', demo: 'This is a preview in the browser. Open it through the bot.'
  },
  uk: {
    age: 'Вам уже є 18?', only: 'Далі матеріали лише для дорослих.', agree: 'Входячи, ви підтверджуєте свій вік і приймаєте', terms: 'умови користування', yes: 'Так, мені є 18', no: 'Ні, вийти', closed: 'Доступ закрито. Сайт лише для дорослих.',
    report: 'Поскаржитися', reasonPh: 'Опишіть, що порушено в цьому ролику', sendRep: 'Надіслати модератору', cancel: 'Скасувати', needReason: 'Опишіть причину скарги', reported: 'Скаргу надіслано модератору',
    tosTitle: 'Умови користування', tosIntro: 'RedPeach відкритий лише для дорослих. Користуючись сервісом, ви дотримуєтеся правил нижче. Незнання правил не скасовує блокування.', ok: 'Зрозуміло',
    r1t: 'Лише 18+', r1: 'Вам виповнилося 18 років, і закони вашої країни дозволяють дивитися такі матеріали. Не передавайте доступ неповнолітнім і не показуйте їм вміст сервісу.',
    r2t: 'Захист неповнолітніх', r2: 'Будь-які сексуальні матеріали з особами молодше 18 років (CSAM) суворо заборонені. Акаунт блокується назавжди, відомості передаються правоохоронним органам.',
    r3t: 'Лише за згодою', r3: 'Кожен у кадрі повнолітній і згоден на зйомку та публікацію. Прихована зйомка, злиті та чужі записи, дипфейки й примус заборонені.',
    r4t: 'Шокуючий контент', r4: 'Gore, кров, каліцтва, вбивства, жорстокість до людей і тварин заборонені. За публікацію акаунт блокується назавжди.',
    r5t: 'Модерація', r5: 'Матеріали публікуються одразу, порушення розбирає модератор. Під час блокування доступ закривається, а всі ваші матеріали видаляються.',
    r6t: 'Скарги', r6: 'Помітили порушення? Натисніть значок прапорця й опишіть причину. Ролик одразу ховається зі стрічки до перевірки модератором.',
    r7t: 'Ваші дані', r7: 'Ми зберігаємо Telegram ID, позначку про підтвердження віку, ваші завантаження, лайки та коментарі. Іншим користувачам ваше імʼя та ID не показуються, у коментарях ви «Гість».',
    add: 'Додати', pick: 'Вибрати відео з галереї', title: 'Назва', desc: 'Опис', tags: 'Теги через кому', hint: 'Відео до 3 хвилин.', consent: 'Усім у кадрі є 18, вони згодні на зйомку та публікацію', publish: 'Опублікувати',
    uploading: 'Завантажую…', uploaded: 'Завантажено. Ролик зʼявиться після обробки.', tooLong: 'Відео довше за 3 хвилини', empty: 'Роликів поки немає.',
    comments: 'Коментарі', comPh: 'Коментар', noComments: 'Поки немає коментарів.', del: 'видалити', ban: 'бан', guest: 'Гість',
    like: 'Лайк', delete: 'Видалити', banBtn: 'Бан', askDel: 'Видалити?', askBan: 'Забанити автора й видалити всі його ролики?', askBanCom: 'Забанити автора коментаря?',
    net: 'Помилка мережі', demo: 'У браузері це лише перегляд. Відкрийте через бота.'
  },
  ro: {
    age: 'Ai cel puțin 18 ani?', only: 'Urmează conținut doar pentru adulți.', agree: 'Intrând, îți confirmi vârsta și accepți', terms: 'termenii de utilizare', yes: 'Da, am 18 ani', no: 'Nu, ieși', closed: 'Acces refuzat. Doar pentru adulți.',
    report: 'Raportează', reasonPh: 'Descrie ce încalcă acest videoclip', sendRep: 'Trimite moderatorului', cancel: 'Anulează', needReason: 'Descrie motivul', reported: 'Raportul a fost trimis moderatorului',
    tosTitle: 'Termeni de utilizare', tosIntro: 'RedPeach este doar pentru adulți. Folosind serviciul, respecți regulile de mai jos. Necunoașterea lor nu te scutește de blocare.', ok: 'Am înțeles',
    r1t: 'Doar 18+', r1: 'Ai împlinit 18 ani și legile țării tale permit vizionarea acestui conținut. Nu oferi acces minorilor și nu le arăta conținutul serviciului.',
    r2t: 'Protecția minorilor', r2: 'Orice material sexual cu persoane sub 18 ani (CSAM) este strict interzis. Contul este blocat definitiv, iar datele sunt transmise autorităților.',
    r3t: 'Doar cu consimțământ', r3: 'Toți cei din cadru sunt adulți și au acceptat filmarea și publicarea. Filmarea ascunsă, înregistrările scurse sau străine, deepfake-urile și constrângerea sunt interzise.',
    r4t: 'Conținut șocant', r4: 'Gore, sânge, mutilări, omoruri și cruzimea față de oameni sau animale sunt interzise. Publicarea duce la blocare definitivă.',
    r5t: 'Moderare', r5: 'Materialele se publică imediat, iar încălcările sunt tratate de moderator. Blocarea îți închide accesul și șterge tot conținutul tău.',
    r6t: 'Rapoarte', r6: 'Ai observat o încălcare? Apasă pictograma cu steguleț și descrie motivul. Videoclipul este ascuns imediat până la verificare.',
    r7t: 'Datele tale', r7: 'Păstrăm Telegram ID, confirmarea vârstei, încărcările, aprecierile și comentariile tale. Ceilalți utilizatori nu îți văd numele sau ID-ul; în comentarii ești „Oaspete”.',
    add: 'Adaugă', pick: 'Alege un videoclip din galerie', title: 'Titlu', desc: 'Descriere', tags: 'Etichete separate prin virgulă', hint: 'Videoclipuri de până la 3 minute.', consent: 'Toți din cadru au 18+ și au acceptat filmarea și publicarea', publish: 'Publică',
    uploading: 'Se încarcă…', uploaded: 'Încărcat. Videoclipul apare după procesare.', tooLong: 'Videoclipul depășește 3 minute', empty: 'Încă nu există videoclipuri.',
    comments: 'Comentarii', comPh: 'Comentariu', noComments: 'Încă nu există comentarii.', del: 'șterge', ban: 'ban', guest: 'Oaspete',
    like: 'Apreciază', delete: 'Șterge', banBtn: 'Ban', askDel: 'Ștergi?', askBan: 'Blochezi autorul și ștergi toate videoclipurile lui?', askBanCom: 'Blochezi autorul comentariului?',
    net: 'Eroare de rețea', demo: 'În browser este doar previzualizare. Deschide prin bot.'
  }
};
// ошибки сервера приходят по-русски
const ERR = {
  'Откройте через бота: /start и подтвердите 18+': ['Open through the bot: /start and confirm 18+', 'Відкрийте через бота: /start і підтвердьте 18+', 'Deschide prin bot: /start și confirmă 18+'],
  'Нужны название и видео': ['A title and a video are required', 'Потрібні назва та відео', 'Sunt necesare titlul și videoclipul'],
  'Подтвердите возраст и согласие участников': ['Confirm age and consent', 'Підтвердьте вік і згоду учасників', 'Confirmă vârsta și consimțământul'],
  'Файл слишком большой': ['The file is too large', 'Файл завеликий', 'Fișierul este prea mare'],
  'На сервере нет места': ['The server is out of space', 'На сервері немає місця', 'Nu mai este spațiu pe server'],
  'Загрузка не найдена, начните заново': ['Upload not found, start again', 'Завантаження не знайдено, почніть знову', 'Încărcarea nu există, ia-o de la capăt'],
  'Загрузка отменена': ['Upload cancelled', 'Завантаження скасовано', 'Încărcare anulată'],
  'Ролик недоступен': ['Video unavailable', 'Ролик недоступний', 'Videoclip indisponibil'],
  'Пустой комментарий': ['Empty comment', 'Порожній коментар', 'Comentariu gol'],
  'Не так быстро': ['Not so fast', 'Не так швидко', 'Nu atât de repede'],
  'Нет доступа': ['No access', 'Немає доступу', 'Acces interzis'],
  'Опишите причину жалобы': ['Describe the reason', 'Опишіть причину скарги', 'Descrie motivul'],
  'Ошибка сервера': ['Server error', 'Помилка сервера', 'Eroare de server']
};
let lang = 'ru';
const t = k => L[lang][k] ?? L.ru[k];
const tr = m => ERR[m]?.[['en', 'uk', 'ro'].indexOf(lang)] ?? m;
function setLang(code) {
  code = String(code || '').slice(0, 2);
  if (!L[code]) return false;
  lang = code; document.documentElement.lang = code;
  document.querySelectorAll('[data-i]').forEach(e => { if (e.id !== 'fname' || !$('file').files[0]) e.textContent = t(e.dataset.i); });
  document.querySelectorAll('[data-ph]').forEach(e => { e.placeholder = t(e.dataset.ph); });
  return true;
}

// диалоги Telegram надёжнее браузерных alert/confirm внутри мини-аппа
const note = m => W.isVersionAtLeast('6.2') ? W.showAlert(m) : alert(m);
const ask = m => new Promise(ok => W.isVersionAtLeast('6.2') ? W.showConfirm(m, ok) : ok(confirm(m)));
let admin = false, offset = 0, more = false, loading = false, stale = true, repCard, comId, current;
async function api(url, opt = {}) {
  if (demo) { if (opt.method) throw new Error(t('demo')); return { items: [] }; }
  const r = await fetch(url, { ...opt, headers: { 'x-init-data': W.initData } });
  const j = await r.json().catch(() => ({}));
  if (j.banned) return block();
  if (!r.ok) throw Object.assign(new Error(j.error ? tr(j.error) : t('net')), { status: r.status });
  return j;
}
const post = (url, body) => api(url, { method: 'POST', body: body && JSON.stringify(body) });
const el = (tag, parent, text = '', cls = '') => { const e = document.createElement(tag); e.textContent = text; e.className = cls; parent?.append(e); return e; };
const icon = name => `<svg class="ic" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const fail = e => { $('msg').textContent = e.message; };
const seen = new Set();
const viewed = v => { if (!seen.has(v.id)) { seen.add(v.id); post(`api/v/${v.id}/view`).catch(() => {}); } };

// сначала lang из кнопки бота, иначе язык Telegram; затем сверяемся с сервером
setLang(new URLSearchParams(location.search).get('lang')) || setLang(W.initDataUnsafe?.user?.language_code) || setLang('ru');

// ====== БАН ======
// чёрный экран с красным крестом; промис не завершается, чтобы дальше ничего не выполнялось
function block() {
  document.querySelectorAll('dialog[open]').forEach(d => d.close());
  document.querySelectorAll('video').forEach(v => { v.pause(); v.removeAttribute('src'); v.load(); });
  for (const e of document.body.children) e.hidden = true;
  if (!$('banned')) {
    document.body.insertAdjacentHTML('beforeend', '<div id="banned"><svg viewBox="0 0 24 24" aria-label="×"><path d="M4 4l16 16M20 4L4 20"/></svg></div>');
    if (W.isVersionAtLeast('6.1')) { W.setHeaderColor('#000000'); W.setBackgroundColor('#000000'); }
  }
  return new Promise(() => {});
}
// заставка стартует только после проверки, чтобы забаненный не увидел ничего, кроме креста
function intro() {
  $('splash').hidden = false;
  setTimeout(() => { $('gate').hidden = false; $('splash').classList.add('out'); setTimeout(() => $('splash').remove(), 400); }, 2600);
}
if (demo) intro();
else api('api/me').then(d => { setLang(d.lang); intro(); }, intro);

// ====== ЛЕНТА SHORTS ======
function button(parent, name, label, on, cls = '') {
  const b = el('button', parent, '', cls); b.type = 'button'; b.innerHTML = icon(name); b.setAttribute('aria-label', label);
  b.onclick = () => on(b); return b;
}
function removeCard(c) {
  watch.unobserve(c); c.remove(); offset = Math.max(0, offset - 1);
  if (current === c) current = null;
  if (!$('shorts').children.length) load();
}
function actions(c, box) {
  const v = c.v;
  let busy = false;
  const like = button(box, 'heart', t('like'), async () => {
    if (busy) return; busy = true;
    const was = { liked: v.liked, likes: v.likes };
    v.liked = !v.liked; v.likes += v.liked ? 1 : -1; paint(); // сердце краснеет сразу, не дожидаясь сервера
    try { Object.assign(v, await post(`api/v/${v.id}/like`)); } catch (e) { Object.assign(v, was); note(e.message); }
    busy = false; paint();
  }, 'like');
  const count = el('span', like);
  const paint = () => { count.textContent = v.likes; like.setAttribute('aria-pressed', v.liked); };
  paint();
  button(box, 'chat', t('comments'), () => openComments(v));
  button(box, 'flag', t('report'), () => { repCard = c; $('reason').value = ''; $('repMsg').textContent = ''; $('rep').showModal(); });
  const act = a => async () => {
    if (!await ask(t(a === 'ban' ? 'askBan' : 'askDel'))) return;
    try { await post(`api/v/${v.id}/${a}`); a === 'ban' ? load() : removeCard(c); } catch (e) { note(e.message); }
  };
  if (admin || v.mine) button(box, 'trash', t('delete'), act('delete'));
  if (admin && !v.mine) button(box, 'ban', t('banBtn'), act('ban'));
}

let muted = false;
function play(video) {
  video.muted = muted;
  video.play().catch(e => { if (e.name === 'NotAllowedError') { video.muted = true; video.play().catch(() => {}); } });
}
// подключены текущий ролик, предыдущий и два следующих
function focusCard(target) {
  current = target;
  const all = [...$('shorts').children], i = all.indexOf(target);
  all.forEach((c, j) => {
    const video = c.querySelector('video'), d = j - i;
    if (d >= -1 && d <= 2) {
      video.preload = d >= 0 && d <= 1 ? 'auto' : 'metadata';
      if (!video.getAttribute('src')) video.src = video.dataset.src;
      if (d) video.pause();
    } else if (video.getAttribute('src')) { video.pause(); video.removeAttribute('src'); video.load(); }
  });
  play(target.querySelector('video'));
  viewed(target.v);
  if (i >= all.length - 4 && more) load(true);
}
const watch = new IntersectionObserver(list => {
  for (const { target, isIntersecting } of list) if (isIntersecting && !$('shorts').hidden) focusCard(target);
}, { root: $('shorts'), threshold: .7 });

function card(v) {
  const c = el('div', $('shorts'), '', 'short'), m = el('video', c); c.v = v;
  Object.assign(m, { loop: true, playsInline: true, preload: 'none', poster: v.thumb }); m.dataset.src = v.src;
  const state = el('div', c, '', 'state'); state.hidden = true;
  const bar = el('div', c, '', 'bar');
  m.onwaiting = () => c.classList.add('wait');
  m.onplaying = m.onpause = m.oncanplay = () => c.classList.remove('wait');
  m.onplay = () => { state.hidden = true; };
  m.ontimeupdate = () => { bar.style.transform = `scaleX(${m.currentTime / m.duration || 0})`; };
  m.onclick = () => {
    if (m.muted) { muted = m.muted = false; m.play().catch(() => {}); return; } // первое касание включает звук
    if (m.paused) return play(m);
    m.pause(); state.innerHTML = '<svg viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z" fill="#fff"/></svg>'; state.hidden = false;
  };
  actions(c, el('div', c, '', 'side'));
  el('p', c, v.title); watch.observe(c);
}
let seq = 0;
async function load(next = false) {
  if (next && loading) return;
  const my = ++seq; loading = true;
  if (!next) { offset = 0; more = false; current = null; watch.disconnect(); $('shorts').replaceChildren(); $('msg').textContent = ''; }
  try {
    const d = await api(`api/feed?offset=${offset}`);
    if (my !== seq) return;
    admin = !!d.admin; offset += d.items.length; more = d.more; stale = false; d.items.forEach(card);
    if (!offset) $('msg').textContent = t('empty');
  } catch (e) { if (my === seq) fail(e); } finally { if (my === seq) loading = false; }
}
function show(name) {
  for (const [id, n] of [['tShorts', 'shorts'], ['tAdd', 'add']]) n === name ? $(id).setAttribute('aria-current', 'page') : $(id).removeAttribute('aria-current');
  $('form').hidden = name !== 'add'; $('shorts').hidden = name !== 'shorts'; $('msg').textContent = '';
  if (name === 'add') return $('shorts').querySelectorAll('video').forEach(v => v.pause());
  if (stale || !current) load(); else focusCard(current); // возвращаемся на тот же ролик
}
$('tShorts').onclick = () => show('shorts'); $('tAdd').onclick = () => show('add');
document.addEventListener('visibilitychange', () => {
  const video = current?.querySelector('video');
  if (!video || $('shorts').hidden) return;
  document.hidden ? video.pause() : play(video);
});

// ====== КОММЕНТАРИИ ======
// клавиатура не должна перекрывать поле ввода
const vv = window.visualViewport;
function fit() {
  if (!vv) return;
  const s = document.documentElement.style;
  s.setProperty('--vh', vv.height + 'px'); s.setProperty('--kb', Math.max(0, innerHeight - vv.height - vv.offsetTop) + 'px');
}
vv?.addEventListener('resize', fit); vv?.addEventListener('scroll', fit); fit();

async function openComments(v) {
  if (comId !== v.id) $('comText').value = '';
  comId = v.id; grow(); $('comList').replaceChildren(); el('p', $('comList'), '…'); $('com').showModal();
  try { const d = await api(`api/v/${v.id}/comments`); if (comId === v.id) drawComments(d.items); }
  catch (e) { if (comId === v.id) { $('comList').replaceChildren(); el('p', $('comList'), e.message); } }
}
function drawComments(items) {
  const list = $('comList'), id = comId; list.replaceChildren();
  if (!items.length) el('p', list, t('noComments'));
  for (const c of items) {
    const box = el('div', list, '', 'c'), head = el('small', box, c.name.replace(/^Гость/, t('guest'))); el('p', box, c.text);
    if (c.can) { const b = el('button', head, t('del')); b.type = 'button'; b.onclick = async () => { try { const d = await post(`api/v/${id}/comments/${c.id}`); if (comId === id) drawComments(d.items); } catch (e) { note(e.message); } }; }
    if (c.uid && admin) { const b = el('button', head, t('ban')); b.type = 'button'; b.onclick = async () => { if (await ask(t('askBanCom'))) { try { await post(`api/ban/${c.uid}`); $('com').close(); load(); } catch (e) { note(e.message); } } }; }
  }
}
const grow = () => { const a = $('comText'); a.style.height = 'auto'; if (a.value) a.style.height = a.scrollHeight + 'px'; $('comSend').disabled = !a.value.trim(); };
$('comText').oninput = grow;
$('comText').onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('comForm').requestSubmit(); } };
$('comSend').onpointerdown = e => e.preventDefault(); // клавиатура не закрывается после отправки
let sending = false;
$('comForm').onsubmit = async e => {
  e.preventDefault(); const text = $('comText').value.trim(), id = comId; if (!text || sending) return;
  sending = true; $('comSend').disabled = true;
  try {
    const d = await post(`api/v/${id}/comments`, { text });
    if (comId === id) { $('comText').value = ''; drawComments(d.items); $('comList').scrollTop = $('comList').scrollHeight; }
  } catch (err) { note(err.message); }
  sending = false; grow();
};
$('comClose').onclick = () => $('com').close();
$('com').onclick = e => { if (e.target === $('com')) $('com').close(); }; // касание мимо окна закрывает

// ====== ЗАГРУЗКА ======
$('file').onchange = () => { $('fname').textContent = $('file').files[0]?.name || t('pick'); };
const duration = file => new Promise(ok => {
  const v = document.createElement('video'), url = URL.createObjectURL(file), done = d => { URL.revokeObjectURL(url); ok(d); };
  v.preload = 'metadata'; v.onloadedmetadata = () => done(v.duration); v.onerror = () => done(0); v.src = url;
});
// XHR, чтобы прогресс шёл плавно, а не скачками по 4 МБ
const putPart = (url, blob, onProgress) => new Promise((ok, no) => {
  const x = new XMLHttpRequest(); x.open('PUT', url); x.setRequestHeader('x-init-data', W.initData); x.timeout = 120000;
  x.upload.onprogress = e => onProgress(e.loaded);
  x.onload = () => {
    if (x.status === 200) return ok();
    let m, j; try { j = JSON.parse(x.responseText); m = j.error; } catch {}
    if (j?.banned) return block();
    no(Object.assign(new Error(m ? tr(m) : t('net')), { status: x.status }));
  };
  x.onerror = x.ontimeout = () => no(new Error(t('net')));
  x.send(blob);
});
async function sendFile(id, file, chunk) {
  const sent = [], total = Math.ceil(file.size / chunk);
  let next = 0, dead = false;
  const progress = () => {
    const p = sent.reduce((a, b) => a + (b || 0), 0) / file.size;
    $('prog').value = p; $('msg').textContent = `${t('uploading')} ${Math.floor(p * 100)}%`;
  };
  const worker = async () => {
    while (next < total && !dead) {
      const n = next++, part = file.slice(n * chunk, (n + 1) * chunk);
      for (let tries = 0; ;) {
        try { await putPart(`api/upload/${id}?offset=${n * chunk}`, part, loaded => { sent[n] = loaded; progress(); }); sent[n] = part.size; progress(); break; }
        catch (err) {
          sent[n] = 0;
          if (++tries > 5 || [400, 401, 403, 404, 413].includes(err.status)) { dead = true; throw err; }
          await new Promise(r => setTimeout(r, 1000 * tries));
        }
      }
    }
  };
  await Promise.all([worker(), worker(), worker()]); // три части одновременно
}
$('form').onsubmit = async e => {
  e.preventDefault();
  const form = e.target, file = $('file').files[0], b = form.querySelector('.hot');
  if (!file) return;
  b.disabled = true; $('prog').hidden = false; $('prog').value = 0; $('msg').textContent = t('uploading');
  try {
    if (await duration(file) > 3 * 60 + 1) throw new Error(t('tooLong'));
    const f = form.elements;
    const { id, chunk } = await post('api/upload', { title: f.title.value, desc: f.desc.value, tags: f.tags.value, consent: f.consent.checked, size: file.size, mime: file.type });
    await sendFile(id, file, chunk);
    await post(`api/upload/${id}/done`);
    form.reset(); $('file').onchange(); stale = true; $('msg').textContent = t('uploaded');
  } catch (err) { fail(err); }
  b.disabled = false; $('prog').hidden = true;
};

$('cancelRep').onclick = () => $('rep').close();
$('sendRep').onclick = async () => {
  const reason = $('reason').value.trim(), c = repCard;
  if (!reason) { $('repMsg').textContent = t('needReason'); return; }
  $('sendRep').disabled = true;
  try {
    await post(`api/v/${c.v.id}/report`, { reason }); $('rep').close(); removeCard(c);
    $('msg').textContent = t('reported'); setTimeout(() => { if ($('msg').textContent === t('reported')) $('msg').textContent = ''; }, 2500);
  } catch (e) { $('repMsg').textContent = e.message; }
  $('sendRep').disabled = false;
};
$('openTos').onclick = e => { e.preventDefault(); $('tos').showModal(); $('tos').scrollTop = 0; };
$('closeTos').onclick = () => $('tos').close();
$('enter').onclick = () => { $('gate').hidden = true; $('app').hidden = false; load(); };
$('leave').onclick = () => { if (demo) $('gate').textContent = t('closed'); else W.close(); };
