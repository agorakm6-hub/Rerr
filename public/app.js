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
    ok: 'Понятно',
    add: 'Добавить', pick: 'Выбрать видео из галереи', title: 'Название', desc: 'Описание', tags: 'Теги через запятую', hint: 'Видео до 3 минут.', consent: 'Всем в кадре есть 18, они согласны на съёмку и публикацию', publish: 'Опубликовать',
    uploading: 'Загружаю…', uploaded: 'Загружено. Ролик появится после обработки.', tooLong: 'Видео длиннее 3 минут', empty: 'Роликов пока нет.',
    comments: 'Комментарии', comPh: 'Комментарий', noComments: 'Пока нет комментариев.', del: 'удалить', ban: 'бан', guest: 'Гость',
    like: 'Лайк', delete: 'Удалить', banBtn: 'Бан', askDel: 'Удалить?', askBan: 'Забанить автора и удалить все его ролики?', askBanCom: 'Забанить автора комментария?',
    net: 'Ошибка сети', demo: 'В браузере это только показ. Откройте через бота.'
  },
  en: {
    age: 'Are you 18 or older?', only: 'Adult content ahead.', agree: 'By entering you confirm your age and accept the', terms: 'terms of use', yes: 'Yes, I am 18+', no: 'No, leave', closed: 'Access denied. Adults only.',
    report: 'Report', reasonPh: 'Describe what this video violates', sendRep: 'Send to moderator', cancel: 'Cancel', needReason: 'Describe the reason', reported: 'Report sent to the moderator',
    ok: 'Got it',
    add: 'Add', pick: 'Choose a video from the gallery', title: 'Title', desc: 'Description', tags: 'Tags, comma separated', hint: 'Videos up to 3 minutes.', consent: 'Everyone on camera is 18+ and agreed to filming and publication', publish: 'Publish',
    uploading: 'Uploading…', uploaded: 'Uploaded. The video will appear after processing.', tooLong: 'The video is longer than 3 minutes', empty: 'No videos yet.',
    comments: 'Comments', comPh: 'Comment', noComments: 'No comments yet.', del: 'delete', ban: 'ban', guest: 'Guest',
    like: 'Like', delete: 'Delete', banBtn: 'Ban', askDel: 'Delete?', askBan: 'Ban the author and remove all their videos?', askBanCom: 'Ban the comment author?',
    net: 'Network error', demo: 'This is a preview in the browser. Open it through the bot.'
  },
  uk: {
    age: 'Вам уже є 18?', only: 'Далі матеріали лише для дорослих.', agree: 'Входячи, ви підтверджуєте свій вік і приймаєте', terms: 'умови користування', yes: 'Так, мені є 18', no: 'Ні, вийти', closed: 'Доступ закрито. Сайт лише для дорослих.',
    report: 'Поскаржитися', reasonPh: 'Опишіть, що порушено в цьому ролику', sendRep: 'Надіслати модератору', cancel: 'Скасувати', needReason: 'Опишіть причину скарги', reported: 'Скаргу надіслано модератору',
    ok: 'Зрозуміло',
    add: 'Додати', pick: 'Вибрати відео з галереї', title: 'Назва', desc: 'Опис', tags: 'Теги через кому', hint: 'Відео до 3 хвилин.', consent: 'Усім у кадрі є 18, вони згодні на зйомку та публікацію', publish: 'Опублікувати',
    uploading: 'Завантажую…', uploaded: 'Завантажено. Ролик зʼявиться після обробки.', tooLong: 'Відео довше за 3 хвилини', empty: 'Роликів поки немає.',
    comments: 'Коментарі', comPh: 'Коментар', noComments: 'Поки немає коментарів.', del: 'видалити', ban: 'бан', guest: 'Гість',
    like: 'Лайк', delete: 'Видалити', banBtn: 'Бан', askDel: 'Видалити?', askBan: 'Забанити автора й видалити всі його ролики?', askBanCom: 'Забанити автора коментаря?',
    net: 'Помилка мережі', demo: 'У браузері це лише перегляд. Відкрийте через бота.'
  },
  ro: {
    age: 'Ai cel puțin 18 ani?', only: 'Urmează conținut doar pentru adulți.', agree: 'Intrând, îți confirmi vârsta și accepți', terms: 'termenii de utilizare', yes: 'Da, am 18 ani', no: 'Nu, ieși', closed: 'Acces refuzat. Doar pentru adulți.',
    report: 'Raportează', reasonPh: 'Descrie ce încalcă acest videoclip', sendRep: 'Trimite moderatorului', cancel: 'Anulează', needReason: 'Descrie motivul', reported: 'Raportul a fost trimis moderatorului',
    ok: 'Am înțeles',
    add: 'Adaugă', pick: 'Alege un videoclip din galerie', title: 'Titlu', desc: 'Descriere', tags: 'Etichete separate prin virgulă', hint: 'Videoclipuri de până la 3 minute.', consent: 'Toți din cadru au 18+ și au acceptat filmarea și publicarea', publish: 'Publică',
    uploading: 'Se încarcă…', uploaded: 'Încărcat. Videoclipul apare după procesare.', tooLong: 'Videoclipul depășește 3 minute', empty: 'Încă nu există videoclipuri.',
    comments: 'Comentarii', comPh: 'Comentariu', noComments: 'Încă nu există comentarii.', del: 'șterge', ban: 'ban', guest: 'Oaspete',
    like: 'Apreciază', delete: 'Șterge', banBtn: 'Ban', askDel: 'Ștergi?', askBan: 'Blochezi autorul și ștergi toate videoclipurile lui?', askBanCom: 'Blochezi autorul comentariului?',
    net: 'Eroare de rețea', demo: 'În browser este doar previzualizare. Deschide prin bot.'
  }
};
const EXTRA = {
  ru: { fav: 'Избранное', save: 'Сохранить', favEmpty: 'Здесь пока пусто. Нажмите на закладку у ролика.', left: 'Сегодня можно загрузить ещё: {left} из {n}.', limit: 'Лимит: {n} видео в сутки. Попробуйте позже.' },
  en: { fav: 'Favorites', save: 'Save', favEmpty: 'Nothing here yet. Tap the bookmark on a video.', left: 'Uploads left today: {left} of {n}.', limit: 'Limit: {n} videos per day. Try again later.' },
  uk: { fav: 'Обране', save: 'Зберегти', favEmpty: 'Тут поки порожньо. Натисніть на закладку біля ролика.', left: 'Сьогодні можна завантажити ще: {left} з {n}.', limit: 'Ліміт: {n} відео на добу. Спробуйте пізніше.' },
  ro: { fav: 'Favorite', save: 'Salvează', favEmpty: 'Încă nu e nimic aici. Apasă pe semnul de carte al unui videoclip.', left: 'Mai poți încărca azi: {left} din {n}.', limit: 'Limită: {n} videoclipuri pe zi. Încearcă mai târziu.' }
};
const AD = {
  ru: { adTag: 'Реклама', adTitle: 'Здесь может быть ваша реклама', adText: 'Ваше видео или баннер увидят зрители RedPeach прямо в ленте.', adAsk: 'По вопросам рекламы:', adBtn: 'Обсудить рекламу', adMore: 'Подробнее', adHello: 'Здравствуйте! Хочу разместить рекламу в RedPeach. Расскажите, пожалуйста, об условиях и цене.', seek: 'Перемотка' },
  en: { adTag: 'Ad', adTitle: 'Your ad could be here', adText: 'RedPeach viewers will see your video or banner right in the feed.', adAsk: 'For advertising:', adBtn: 'Discuss advertising', adMore: 'Learn more', adHello: 'Hello! I would like to advertise in RedPeach. Could you tell me the terms and price?', seek: 'Seek' },
  uk: { adTag: 'Реклама', adTitle: 'Тут може бути ваша реклама', adText: 'Ваше відео або банер побачать глядачі RedPeach прямо у стрічці.', adAsk: 'З питань реклами:', adBtn: 'Обговорити рекламу', adMore: 'Детальніше', adHello: 'Вітаю! Хочу розмістити рекламу в RedPeach. Розкажіть, будь ласка, про умови та ціну.', seek: 'Перемотування' },
  ro: { adTag: 'Publicitate', adTitle: 'Aici poate fi reclama ta', adText: 'Spectatorii RedPeach vor vedea videoclipul sau bannerul tău direct în flux.', adAsk: 'Pentru publicitate:', adBtn: 'Discută despre reclamă', adMore: 'Detalii', adHello: 'Bună! Vreau să îmi fac reclamă în RedPeach. Îmi puteți spune condițiile și prețul?', seek: 'Derulare' }
};
const PEACH = {
  ru: { donate: 'Донат', balance: 'Ваши персики', toAuthor: 'Отправить автору ролика', send: 'Отправить', onVideo: 'На этом ролике: {n}', sent: 'Отправлено!', topup: 'Получить персики', stars: 'Telegram Stars', refs: 'Реферальная система', rate: '1 персик = 1 звезда. Персики нельзя вывести или обменять обратно.', refText: 'За каждого друга, который впервые откроет бота по вашей ссылке, вы получите {n} персиков.', invited: 'Приглашено: {n}', copy: 'Скопировать ссылку', copied: 'Скопировано', share: 'Поделиться', shareText: 'Заходи в RedPeach', other: 'Своя сумма', low: 'Не хватает персиков. Пополните ниже.', paidOk: 'Баланс пополнен' },
  en: { donate: 'Donate', balance: 'Your peaches', toAuthor: 'Send to the video author', send: 'Send', onVideo: 'On this video: {n}', sent: 'Sent!', topup: 'Get peaches', stars: 'Telegram Stars', refs: 'Referral program', rate: '1 peach = 1 star. Peaches cannot be withdrawn or exchanged back.', refText: 'You get {n} peaches for every friend who opens the bot for the first time via your link.', invited: 'Invited: {n}', copy: 'Copy link', copied: 'Copied', share: 'Share', shareText: 'Join RedPeach', other: 'Other amount', low: 'Not enough peaches. Top up below.', paidOk: 'Balance topped up' },
  uk: { donate: 'Донат', balance: 'Ваші персики', toAuthor: 'Надіслати автору ролика', send: 'Надіслати', onVideo: 'На цьому ролику: {n}', sent: 'Надіслано!', topup: 'Отримати персики', stars: 'Telegram Stars', refs: 'Реферальна система', rate: '1 персик = 1 зірка. Персики не можна вивести чи обміняти назад.', refText: 'За кожного друга, який уперше відкриє бота за вашим посиланням, ви отримаєте {n} персиків.', invited: 'Запрошено: {n}', copy: 'Скопіювати посилання', copied: 'Скопійовано', share: 'Поділитися', shareText: 'Заходь у RedPeach', other: 'Своя сума', low: 'Не вистачає персиків. Поповніть нижче.', paidOk: 'Баланс поповнено' },
  ro: { donate: 'Donație', balance: 'Piersicile tale', toAuthor: 'Trimite autorului', send: 'Trimite', onVideo: 'La acest videoclip: {n}', sent: 'Trimis!', topup: 'Obține piersici', stars: 'Telegram Stars', refs: 'Program de recomandări', rate: '1 piersică = 1 stea. Piersicile nu pot fi retrase sau schimbate înapoi.', refText: 'Primești {n} piersici pentru fiecare prieten care deschide botul prima dată prin linkul tău.', invited: 'Invitați: {n}', copy: 'Copiază linkul', copied: 'Copiat', share: 'Distribuie', shareText: 'Intră în RedPeach', other: 'Altă sumă', low: 'Nu ai destule piersici. Încarcă mai jos.', paidOk: 'Cont încărcat' }
};
const GIFT = {
  ru: { gift: '{name} отправил персиков: {n}', total: 'Всего персиков на ролике: {n}', broken: 'Видео не открылось', retry: 'Повторить' },
  en: { gift: '{name} sent peaches: {n}', total: 'Peaches on this video: {n}', broken: 'The video did not open', retry: 'Retry' },
  uk: { gift: '{name} надіслав персиків: {n}', total: 'Усього персиків на ролику: {n}', broken: 'Відео не відкрилося', retry: 'Повторити' },
  ro: { gift: '{name} a trimis piersici: {n}', total: 'Piersici la acest videoclip: {n}', broken: 'Videoclipul nu s-a deschis', retry: 'Reîncearcă' }
};
const UP = {
  ru: { mine: 'Мои загрузки', processing: 'Обрабатывается…', ready: 'Опубликовано', hidden: 'На проверке', failed: 'Не опубликовано', long: 'длиннее 3 минут', bad: 'файл не похож на видео', err: 'ошибка обработки', saving: 'Сохраняю на сервере…', accepted: 'Принято. Статус виден ниже, бот напишет, когда ролик выйдет.', tooBig: 'Файл больше {n} МБ', resume: 'Повторить загрузку', other: 'Выбрать другое видео' },
  en: { mine: 'My uploads', processing: 'Processing…', ready: 'Published', hidden: 'Under review', failed: 'Not published', long: 'longer than 3 minutes', bad: 'not a video file', err: 'processing error', saving: 'Saving on the server…', accepted: 'Received. See the status below; the bot will message you.', tooBig: 'The file is over {n} MB', resume: 'Retry upload', other: 'Choose another video' },
  uk: { mine: 'Мої завантаження', processing: 'Обробляється…', ready: 'Опубліковано', hidden: 'На перевірці', failed: 'Не опубліковано', long: 'довше за 3 хвилини', bad: 'файл не схожий на відео', err: 'помилка обробки', saving: 'Зберігаю на сервері…', accepted: 'Прийнято. Статус видно нижче, бот напише.', tooBig: 'Файл більший за {n} МБ', resume: 'Повторити завантаження', other: 'Вибрати інше відео' },
  ro: { mine: 'Încărcările mele', processing: 'Se procesează…', ready: 'Publicat', hidden: 'În verificare', failed: 'Nepublicat', long: 'peste 3 minute', bad: 'fișierul nu este video', err: 'eroare de procesare', saving: 'Se salvează pe server…', accepted: 'Primit. Vezi starea mai jos; botul îți va scrie.', tooBig: 'Fișierul depășește {n} MB', resume: 'Reîncearcă încărcarea', other: 'Alege alt videoclip' }
};
for (const k in L) Object.assign(L[k], TERMS[k], EXTRA[k], AD[k], PEACH[k], GIFT[k], UP[k]);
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
  'Неверная сумма': ['Invalid amount', 'Неправильна сума', 'Sumă incorectă'],
  'Не хватает персиков': ['Not enough peaches', 'Не вистачає персиків', 'Nu ai destule piersici'],
  'Нельзя отправить самому себе': ['You cannot send to yourself', 'Не можна надіслати собі', 'Nu îți poți trimite ție'],
  'Не удалось создать счёт': ['Could not create the invoice', 'Не вдалося створити рахунок', 'Factura nu a putut fi creată'],
  'Сервер запускается, подождите минуту': ['The server is starting, wait a minute', 'Сервер запускається, зачекайте хвилину', 'Serverul pornește, așteaptă un minut'],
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
let admin = false, more = false, loading = false, stale = true, repCard, comId, current;
async function api(url, opt = {}) {
  if (demo) { if (opt.method) throw new Error(t('demo')); return { items: [] }; }
  const r = await fetch(url, { ...opt, headers: { 'x-init-data': W.initData } });
  const j = await r.json().catch(() => ({}));
  if (j.banned) return block();
  if (j.error === 'limit') throw new Error(t('limit').replace('{n}', j.limit));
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
  watch.unobserve(c); c.remove();
  if (current === c) current = null;
  if (![...$('shorts').children].some(x => x.v)) source === 'saved' ? show('saved') : load();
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
  c.like = () => { if (!v.liked) like.click(); }; // двойной тап только ставит лайк
  button(box, 'chat', t('comments'), () => openComments(v));
  const mark = button(box, 'save', t('save'), async () => {
    if (mark.busy) return; mark.busy = true;
    const was = v.saved; v.saved = !was; mark.setAttribute('aria-pressed', v.saved);
    try { v.saved = (await post(`api/v/${v.id}/save`)).saved; } catch (e) { v.saved = was; note(e.message); }
    mark.busy = false; mark.setAttribute('aria-pressed', v.saved);
  }, 'mark');
  mark.setAttribute('aria-pressed', v.saved);
  button(box, 'flag', t('report'), () => { repCard = c; $('reason').value = ''; $('repMsg').textContent = ''; $('rep').showModal(); });
  const act = a => async () => {
    if (!await ask(t(a === 'ban' ? 'askBan' : 'askDel'))) return;
    try { await post(`api/v/${v.id}/${a}`); a === 'ban' ? show(source === 'saved' ? 'saved' : 'shorts', true) : removeCard(c); } catch (e) { note(e.message); }
  };
  if (admin || v.mine) button(box, 'trash', t('delete'), act('delete'));
  if (admin && !v.mine) button(box, 'ban', t('banBtn'), act('ban'));
}

let muted = false;
function play(video) {
  video.muted = muted;
  video.play().catch(e => { if (e.name === 'NotAllowedError') { video.muted = true; video.play().catch(() => {}); } });
}
// сколько человек реально посмотрел: по этому сервер строит ленту
function report(c) {
  const m = c?.querySelector('video');
  if (!c?.v || !m || !m.duration || c.watched < 0.2) return;
  const part = c.watched / m.duration; c.watched = 0;
  api(`api/v/${c.v.id}/watch`, { method: 'POST', body: JSON.stringify({ part }), keepalive: true }).catch(() => {});
}
// подключены текущий ролик, предыдущий и два следующих
function focusCard(target) {
  if (current !== target) report(current);
  current = target;
  const all = [...$('shorts').children], i = all.indexOf(target);
  all.forEach((c, j) => {
    const video = c.querySelector('video'), d = j - i;
    if (!video) return; // картинка или заглушка
    if (d >= -1 && d <= 2) {
      video.preload = d >= 0 && d <= 1 ? 'auto' : 'metadata';
      if (!video.getAttribute('src')) video.src = video.dataset.src;
      if (d) video.pause();
    } else if (video.getAttribute('src')) { video.pause(); video.removeAttribute('src'); video.load(); }
  });
  const video = target.querySelector('video');
  if (video) { play(video); check(target, video); }
  if (target.v) viewed(target.v);
  else if (target.ad && !target.counted) { target.counted = true; post(`api/ad/${target.ad.id}/view`).catch(() => {}); }
  if (i >= all.length - 4 && more) load(true);
}
const watch = new IntersectionObserver(list => {
  for (const { target, isIntersecting } of list) if (isIntersecting && !$('shorts').hidden) focusCard(target);
}, { root: $('shorts'), threshold: .7 });

// перемотка: тонкая полоска, при касании нижней части ролика растёт и двигается пальцем
const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function seekBar(c, m) {
  const zone = el('div', c, '', 'seek'), time = el('small', zone), track = el('div', zone, '', 'track'), fill = el('i', track);
  zone.setAttribute('aria-label', t('seek'));
  const paint = x => { fill.style.width = `${x * 100}%`; };
  let startX = null, drag = false;
  const seek = e => {
    if (!m.duration) return;
    const r = track.getBoundingClientRect(), x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    m.currentTime = x * m.duration; paint(x); time.textContent = `${clock(m.currentTime)} / ${clock(m.duration)}`;
  };
  const end = () => { startX = null; drag = c.scrubbing = false; zone.classList.remove('on'); };
  zone.onpointerdown = e => { startX = e.clientX; c.scrubbing = true; zone.classList.add('on'); zone.setPointerCapture(e.pointerId); if (m.duration) time.textContent = `${clock(m.currentTime)} / ${clock(m.duration)}`; };
  zone.onpointermove = e => { if (startX === null) return; if (Math.abs(e.clientX - startX) > 4) drag = true; if (drag) seek(e); };
  zone.onpointerup = e => { if (startX !== null) seek(e); end(); };
  zone.onpointercancel = end; // вертикальный свайп листает ленту, а не перематывает
  return paint;
}
// ====== ЕСЛИ ВИДЕО НЕ ПОКАЗЫВАЕТСЯ ======
function broken(c, m, reason) {
  if (!m.getAttribute('src') || c.querySelector('.broken')) return;
  const why = `${reason} e${m.error?.code || 0} n${m.networkState} r${m.readyState} ${m.videoWidth}x${m.videoHeight}`;
  const box = el('div', c, '', 'broken'); el('p', box, t('broken')); el('small', box, why);
  const b = el('button', box, t('retry')); b.type = 'button';
  b.onclick = () => { box.remove(); m.src = m.dataset.src; m.load(); play(m); };
  if (c.v) post(`api/v/${c.v.id}/broken`, { why }).catch(() => {});
}
function check(c, m) { // через 10 секунд на ролике должна быть картинка
  clearTimeout(c.timer);
  c.timer = setTimeout(() => {
    if (current !== c || document.hidden || $('shorts').hidden) return;
    if (m.readyState < 2) broken(c, m, 'load');
    else if (!m.videoWidth) broken(c, m, 'picture');
  }, 10000);
}
// ====== РЕКЛАМА ======
const OWNER = 'kurihama';
let ads = [], adEvery = 12, sinceAd = 0, adNext = 0;
function openLink(url) {
  if (/^https:\/\/t\.me\//.test(url) && W.openTelegramLink) W.openTelegramLink(url);
  else if (W.openLink) W.openLink(url);
  else window.open(url, '_blank', 'noopener');
}
function adCard() {
  const ad = ads.length ? ads[adNext++ % ads.length] : null;
  const c = el('div', $('shorts'), '', 'short ad'); c.ad = ad;
  el('span', c, t('adTag'), 'tag');
  if (!ad) { // рекламодателей пока нет
    const box = el('div', c, '', 'house'), write = () => openLink(`https://t.me/${OWNER}?text=${encodeURIComponent(t('adHello'))}`);
    el('h2', box, t('adTitle')); el('p', box, t('adText'));
    const line = el('p', box, t('adAsk') + ' '), nick = el('a', line, '@' + OWNER);
    nick.href = `https://t.me/${OWNER}`; nick.onclick = e => { e.preventDefault(); write(); };
    const b = el('button', box, t('adBtn'), 'hot'); b.type = 'button'; b.onclick = write;
  } else {
    const m = el(ad.kind === 'photo' ? 'img' : 'video', c);
    if (ad.kind === 'photo') m.src = ad.src;
    else {
      Object.assign(m, { loop: true, playsInline: true, preload: 'none', poster: ad.thumb }); m.dataset.src = ad.src;
      m.onclick = () => { if (m.muted) { muted = m.muted = false; m.play().catch(() => {}); } else m.paused ? play(m) : m.pause(); };
    }
    const info = el('div', c, '', 'adInfo');
    if (ad.text) el('p', info, ad.text);
    if (ad.url) { const b = el('button', info, t('adMore'), 'hot'); b.type = 'button'; b.onclick = () => openLink(ad.url); }
  }
  watch.observe(c);
}
function card(v) {
  if (source === 'feed') { if (sinceAd >= adEvery) { adCard(); sinceAd = 0; } sinceAd++; }
  const c = el('div', $('shorts'), '', 'short'), m = el('video', c); c.v = v;
  Object.assign(m, { loop: true, playsInline: true, preload: 'none', poster: v.thumb }); m.dataset.src = v.src;
  const state = el('div', c, '', 'state'); state.hidden = true;
  const paint = seekBar(c, m);
  m.onwaiting = () => c.classList.add('wait');
  m.onerror = () => broken(c, m, 'error');
  m.onloadeddata = () => c.querySelector('.broken')?.remove();
  m.onplaying = m.onpause = m.oncanplay = () => c.classList.remove('wait');
  m.onplay = () => { state.hidden = true; };
  c.watched = 0;
  let prev = 0;
  m.ontimeupdate = () => {
    const step = m.currentTime - prev; prev = m.currentTime;
    if (step > 0 && step < 1 && !c.scrubbing) c.watched += step; // перемотку, прыжки и повтор по кругу не считаем
    if (!c.scrubbing) paint(m.currentTime / m.duration || 0);
  };
  let tap;
  const single = () => {
    if (current !== c || $('shorts').hidden) return;
    if (m.muted) { muted = m.muted = false; m.play().catch(() => {}); return; } // первое касание включает звук
    if (m.paused) return play(m);
    m.pause(); state.innerHTML = '<svg viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z" fill="#fff"/></svg>'; state.hidden = false;
  };
  // одно касание — звук или пауза, два быстрых — лайк
  m.onclick = () => {
    if (!tap) { tap = setTimeout(() => { tap = 0; single(); }, 260); return; }
    clearTimeout(tap); tap = 0; c.like();
    c.querySelector('.burst')?.remove();
    const burst = el('div', c, '', 'burst'); burst.innerHTML = icon('heart'); burst.onanimationend = () => burst.remove();
  };
  actions(c, el('div', c, '', 'side'));
  el('p', c, v.title); watch.observe(c);
}
let seq = 0, source = 'feed'; // что сейчас в плеере: общая лента или избранное
function clear() { report(current); sinceAd = 0; more = false; current = null; watch.disconnect(); $('shorts').replaceChildren(); $('msg').textContent = ''; }
async function load(next = false) {
  if (next && loading) return;
  const my = ++seq; loading = true;
  if (!next) { clear(); source = 'feed'; }
  try {
    const d = demo ? { items: [] } : await post('api/feed', { exclude: [...$('shorts').children].filter(c => c.v).map(c => c.v.id) });
    if (my !== seq) return;
    admin = !!d.admin; more = d.more; stale = false; ads = d.ads || []; adEvery = d.every || 12; d.items.forEach(card);
    if (!$('shorts').children.length) $('msg').textContent = t('empty');
  } catch (e) { if (my === seq) fail(e); } finally { if (my === seq) loading = false; }
}
// вкладки: shorts, add, saved
function show(name, reload = false) {
  for (const [id, n] of [['tShorts', 'shorts'], ['tAdd', 'add'], ['tFav', 'saved']]) n === name ? $(id).setAttribute('aria-current', 'page') : $(id).removeAttribute('aria-current');
  report(current);
  $('shorts').querySelectorAll('video').forEach(v => v.pause());
  $('form').hidden = name !== 'add'; $('shorts').hidden = name !== 'shorts'; $('saved').hidden = name !== 'saved'; $('msg').textContent = '';
  if (name === 'shorts') { if (reload || source !== 'feed' || stale || !current) load(); else focusCard(current); } // возвращаемся на тот же ролик
  else if (name === 'saved') loadSaved();
  else showLeft();
}
async function loadSaved() {
  const my = ++seq; loading = false; clear(); source = 'saved'; $('saved').replaceChildren();
  try {
    const d = demo ? { items: [] } : await post('api/feed', { saved: true });
    if (my !== seq || $('saved').hidden) return;
    admin = !!d.admin;
    d.items.forEach((v, i) => {
      const b = el('button', $('saved')), img = el('img', b);
      b.type = 'button'; b.setAttribute('aria-label', v.title); img.loading = 'lazy'; img.alt = ''; img.src = v.thumb;
      b.onclick = () => { // открываем плеер с избранным на выбранном ролике
        d.items.forEach(card); $('saved').hidden = true; $('shorts').hidden = false;
        $('shorts').scrollTop = i * $('shorts').clientHeight;
      };
    });
    if (!d.items.length) $('msg').textContent = t('favEmpty');
  } catch (e) { if (my === seq) fail(e); }
}
let maxMb = 200, mineTimer, waiting = new Set();
async function showLeft() {
  try {
    const d = await api('api/me');
    if (d.maxMb) maxMb = d.maxMb;
    if (d.limit) document.querySelector('[data-i="hint"]').textContent = `${t('hint')} ${t('left').replace('{left}', d.left).replace('{n}', d.limit)}`;
  } catch {}
  showMine();
}
// статусы своих роликов; пока что-то обрабатывается, обновляем каждые 5 секунд
async function showMine() {
  clearTimeout(mineTimer);
  if ($('form').hidden || demo) return;
  try {
    const { items } = await api('api/mine'), list = $('mine');
    list.replaceChildren();
    if (items.length) el('h3', list, t('mine'));
    for (const v of items) {
      const row = el('div', list, '', 'row-up ' + v.status);
      if (v.thumb) el('img', row).src = v.thumb; else el('i', row);
      const text = el('div', row); el('b', text, v.title);
      el('small', text, v.status === 'failed' ? `${t('failed')}: ${t(v.reason)}` : t(v.status));
      if (v.status === 'ready' && waiting.delete(v.id)) stale = true; // лента обновится при открытии
      if (v.status === 'processing') waiting.add(v.id);
    }
    if (items.some(v => v.status === 'processing')) mineTimer = setTimeout(showMine, 5000);
  } catch { mineTimer = setTimeout(showMine, 10000); }
}
$('tShorts').onclick = () => show('shorts'); $('tAdd').onclick = () => show('add'); $('tFav').onclick = () => show('saved');
document.addEventListener('visibilitychange', () => {
  const video = current?.querySelector('video');
  if (!video || $('shorts').hidden) return; // у картинки видео нет
  if (document.hidden) { video.pause(); report(current); } else play(video);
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
  donVideo = v; comTab(false);
  if (comId !== v.id) $('comText').value = '';
  comId = v.id; grow(); $('comList').replaceChildren(); el('p', $('comList'), '…'); $('com').showModal();
  try { const d = await api(`api/v/${v.id}/comments`); if (comId === v.id) drawComments(d.items, d.total); }
  catch (e) { if (comId === v.id) { $('comList').replaceChildren(); el('p', $('comList'), e.message); } }
}
function drawComments(items, total = 0) {
  const list = $('comList'), id = comId; list.replaceChildren();
  if (total) el('p', list, fill('total', total), 'total');
  if (!items.length) el('p', list, t('noComments'));
  for (const c of items) {
    const name = c.name.replace(/^Гость/, t('guest')), box = el('div', list, '', c.peach ? 'c gift' : 'c'), head = el('small', box, c.peach ? '' : name);
    if (c.peach) {
      el('p', box, t('gift').replace('{name}', name).replace('{n}', c.peach));
      const row = el('div', box, '', 'peaches');
      for (let i = 0; i < Math.min(c.peach, 8); i++) row.append(peach(`${c.id}:${i}`));
      if (c.peach > 8) el('b', row, `+${c.peach - 8}`);
    } else el('p', box, c.text);
    if (c.can) { const b = el('button', head, t('del')); b.type = 'button'; b.onclick = async () => { try { const d = await post(`api/v/${id}/comments/${c.id}`); if (comId === id) drawComments(d.items, d.total); } catch (e) { note(e.message); } }; }
    if (c.uid && admin) { const b = el('button', head, t('ban')); b.type = 'button'; b.onclick = async () => { if (await ask(t('askBanCom'))) { try { await post(`api/ban/${c.uid}`); $('com').close(); show(source === 'saved' ? 'saved' : 'shorts', true); } catch (e) { note(e.message); } } }; }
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
    if (comId === id) { $('comText').value = ''; drawComments(d.items, d.total); $('comList').scrollTop = $('comList').scrollHeight; }
  } catch (err) { note(err.message); }
  sending = false; grow();
};
$('comClose').onclick = () => $('com').close();
$('com').onclick = e => { if (e.target === $('com')) $('com').close(); }; // касание мимо окна закрывает

// ====== УНИКАЛЬНЫЕ ПЕРСИКИ ======
// цвет, узор и движение считаются из номера подарка, поэтому у всех зрителей персик выглядит одинаково
const BODY = 'M50 25C36 13 9 22 9 50c0 25 25 40 41 46 16-6 41-21 41-46 0-28-27-37-41-25z';
const MOVES = ['jiggle', 'bounce', 'twerk', 'slap', 'pulse', 'sway', 'flip', 'squish'];
let peachNo = 0;
function random(seed) {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
}
const MOTIFS = [
  c => `<circle cx="6" cy="6" r="3.4" fill="${c}"/>`,
  c => `<path d="M6 10C1 7 1 2 4 2c1 0 2 1 2 2 0-1 1-2 2-2 3 0 3 5-2 8z" fill="${c}"/>`,
  c => `<path d="M6 1l1.500 3.500L11 5 8.500 7.500 9 11 6 9 3 11l.5-3.500L1 5l3.500-.5z" fill="${c}"/>`,
  c => `<path d="M0 3h12M0 9h12" stroke="${c}" stroke-width="2.500"/>`,
  c => `<path d="M0 8l3-4 3 4 3-4 3 4" fill="none" stroke="${c}" stroke-width="2"/>`,
  c => `<circle cx="6" cy="6" r="4" fill="none" stroke="${c}" stroke-width="1.800"/>`,
  c => `<path d="M6 1l5 5-5 5-5-5z" fill="${c}"/>`,
  c => `<path d="M0 6q3-5 6 0t6 0" fill="none" stroke="${c}" stroke-width="2"/>`
];
function peach(seed) {
  const r = random(seed), id = 'pc' + ++peachNo, hue = Math.floor(r() * 360), size = 9 + Math.floor(r() * 9), turn = Math.floor(r() * 180);
  const motif = MOTIFS[Math.floor(r() * MOTIFS.length)], ink = `hsl(${(hue + 40 + Math.floor(r() * 200)) % 360} 95% 82%)`;
  const move = MOVES[Math.floor(r() * MOVES.length)], box = document.createElement('i');
  box.className = 'peach ' + move;
  box.style.cssText = `animation-duration:${(0.7 + r()).toFixed(2)}s;animation-delay:-${r().toFixed(2)}s`;
  box.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true"><defs>
    <radialGradient id="${id}g" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="hsl(${hue} 95% 76%)"/><stop offset="1" stop-color="hsl(${(hue + 330) % 360} 80% 46%)"/></radialGradient>
    <pattern id="${id}p" width="${size}" height="${size}" patternUnits="userSpaceOnUse" patternTransform="rotate(${turn})"><g transform="scale(${size / 12})">${motif(ink)}</g></pattern></defs>
    <path d="${BODY}" fill="url(#${id}g)"/><path d="${BODY}" fill="url(#${id}p)" opacity=".75"/>
    <path d="M50 26C62 40 66 68 50 95" fill="none" stroke="#0005" stroke-width="3" stroke-linecap="round"/>
    <path d="M49 23C40 8 25 8 19 14c8 11 20 13 30 9zm2 0C60 8 75 8 81 14c-8 11-20 13-30 9z" fill="#2f9e44"/></svg>`;
  return box;
}

// ====== ПЕРСИКИ ======
let donVideo, wallet, amount = 5, donSeq = 0;
const fill = (key, n) => t(key).replace('{n}', n);
function comTab(donate) {
  $('tabCom').setAttribute('aria-selected', !donate); $('tabDon').setAttribute('aria-selected', donate);
  $('comPane').hidden = donate; $('donPane').hidden = !donate;
  if (donate) openDonate();
}
$('tabCom').onclick = () => comTab(false); $('tabDon').onclick = () => comTab(true);
function paintWallet() {
  $('bal').textContent = wallet ? wallet.balance : '…';
  $('onVideo').textContent = fill('onVideo', donVideo.peaches || 0);
  $('give').hidden = donVideo.mine;
  for (const b of $('chips').children) b.setAttribute('aria-pressed', Number(b.textContent) === amount);
  $('sendPeach').disabled = !wallet || !(amount >= 1);
  $('sendN').textContent = amount >= 1 ? amount : '';
}
async function loadWallet() { wallet = await api('api/wallet'); paintWallet(); return wallet; }
async function openDonate() {
  donSeq++; $('donMsg').textContent = ''; $('buyBox').hidden = true; $('refBox').hidden = true; $('custom').value = ''; paintWallet();
  if (demo) return;
  try {
    await loadWallet();
    $('refText').textContent = fill('refText', wallet.bonus); $('invited').textContent = fill('invited', wallet.invited); $('refLink').textContent = wallet.link;
  } catch (e) { $('donMsg').textContent = e.message; }
}
for (const n of [1, 5, 10, 50]) { const b = el('button', $('chips'), n); b.type = 'button'; b.onclick = () => { amount = n; $('custom').value = ''; paintWallet(); }; }
$('custom').oninput = () => { amount = Math.floor(Number($('custom').value)) || 0; paintWallet(); };
$('sendPeach').onclick = async () => {
  const v = donVideo, n = amount;
  if (wallet.balance < n) { $('donMsg').textContent = t('low'); $('buyBox').hidden = false; return; }
  $('sendPeach').disabled = true;
  try {
    const d = await post(`api/v/${v.id}/donate`, { amount: n });
    v.peaches = d.peaches; wallet.balance = d.balance; $('donMsg').textContent = t('sent'); W.HapticFeedback?.notificationOccurred('success');
    paintWallet(); showGift(v, n);
  } catch (e) { $('donMsg').textContent = e.message; }
  paintWallet();
};
$('openStars').onclick = () => { $('buyBox').hidden = !$('buyBox').hidden; $('refBox').hidden = true; };
$('openRefs').onclick = () => { $('refBox').hidden = !$('refBox').hidden; $('buyBox').hidden = true; };
for (const n of [10, 50, 100, 500]) {
  const b = el('button', $('packs')); b.type = 'button'; b.innerHTML = `${n} <img src="peach.svg" alt="">`; el('small', b, `${n} ★`);
  b.onclick = () => buy(n);
}
$('buyOwn').onclick = () => buy(Math.floor(Number($('ownBuy').value)));
async function buy(n) {
  if (!(n >= 1)) return;
  try {
    const { url } = await post('api/buy', { amount: n });
    const before = wallet?.balance ?? 0, my = donSeq;
    W.openInvoice(url, async status => {
      if (status !== 'paid') return;
      // зачисление приходит боту чуть позже, поэтому ждём
      for (let i = 0; i < 10 && my === donSeq; i++) {
        await new Promise(r => setTimeout(r, 1000));
        try { if ((await loadWallet()).balance > before) { $('donMsg').textContent = t('paidOk'); break; } } catch {}
      }
    });
  } catch (e) { $('donMsg').textContent = e.message; }
}
$('copyRef').onclick = async () => {
  try { await navigator.clipboard.writeText(wallet.link); $('donMsg').textContent = t('copied'); }
  catch { getSelection().selectAllChildren($('refLink')); }
};
$('shareRef').onclick = () => { if (wallet?.link) openLink(`https://t.me/share/url?url=${encodeURIComponent(wallet.link)}&text=${encodeURIComponent(t('shareText'))}`); };

// после отправки: фейерверк из персиков и запись в комментариях
async function showGift(v, n) {
  comTab(false);
  try {
    const d = await api(`api/v/${v.id}/comments`);
    if (comId !== v.id) return;
    drawComments(d.items, d.total); $('comList').scrollTop = $('comList').scrollHeight;
    const mine = d.items.filter(c => c.peach).at(-1), fx = el('div', $('com'), '', 'fx');
    for (let i = 0; i < Math.min(n, 12); i++) {
      const s = el('span', fx); s.style.cssText = `left:${(i * 37 + 8) % 80}%;top:${18 + (i * 23) % 55}%;animation-delay:${i * 0.09}s`;
      s.append(peach(`${mine?.id}:${i}`));
    }
    setTimeout(() => fx.remove(), 2600);
  } catch (e) { note(e.message); }
}

// ====== ЗАГРУЗКА ======
let previewUrl, pending = null; // pending: начатая загрузка, которую можно продолжить
const submit = () => $('form').querySelector('.hot');
function resetPick() {
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = null; pending = null;
  $('preview').hidden = true; $('preview').removeAttribute('src'); $('finfo').textContent = '';
  $('fname').textContent = t('pick'); submit().textContent = t('publish');
}
$('file').onchange = () => {
  const file = $('file').files[0];
  resetPick(); $('msg').textContent = '';
  if (!file) return;
  const size = `${(file.size / 1048576).toFixed(1)} MB`;
  previewUrl = URL.createObjectURL(file);
  const p = $('preview'); p.hidden = false; p.src = previewUrl + '#t=0.1';
  p.onloadedmetadata = () => { $('finfo').textContent = `${size} · ${clock(p.duration || 0)}`; if (p.duration > 181) $('msg').textContent = t('tooLong'); };
  $('finfo').textContent = size; $('fname').textContent = t('other');
  if (file.size > maxMb * 1048576) $('msg').textContent = t('tooBig').replace('{n}', maxMb);
};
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
async function sendFile({ id, file, chunk, sent }) { // sent переживает повтор: готовые части не шлём заново
  const total = Math.ceil(file.size / chunk);
  let next = 0, dead = false;
  const progress = () => {
    const p = sent.reduce((a, b) => a + (b || 0), 0) / file.size;
    $('prog').value = p; $('msg').textContent = `${t('uploading')} ${Math.floor(p * 100)}%`;
  };
  const worker = async () => {
    while (next < total && !dead) {
      const n = next++, part = file.slice(n * chunk, (n + 1) * chunk);
      if (sent[n] === part.size) continue;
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
  const form = e.target, file = $('file').files[0], b = submit();
  if (!file) return;
  if (file.size > maxMb * 1048576) return fail(new Error(t('tooBig').replace('{n}', maxMb)));
  b.disabled = true; $('file').disabled = true; $('prog').hidden = false; $('prog').value = 0; $('msg').textContent = t('uploading');
  try {
    if (!pending) {
      if (await duration(file) > 3 * 60 + 1) throw new Error(t('tooLong'));
      const f = form.elements;
      const { id, chunk } = await post('api/upload', { title: f.title.value, desc: f.desc.value, tags: f.tags.value, consent: f.consent.checked, size: file.size, mime: file.type || 'video/mp4' });
      pending = { id, chunk, file, sent: [] };
    }
    await sendFile(pending);
    $('msg').textContent = t('saving');
    await post(`api/upload/${pending.id}/done`);
    form.reset(); resetPick(); stale = true; $('msg').textContent = t('accepted');
  } catch (err) {
    if (err.status === 404) pending = null; // сервер забыл загрузку: начнём заново
    if (pending) b.textContent = t('resume');
    fail(err);
  }
  b.disabled = false; $('file').disabled = false; $('prog').hidden = true; showLeft();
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
