// Конкурсы за приглашения: /ref (мастер), /contests (управление), /contest (для пользователей)
const DAY = 864e5, HOUR = 36e5;
const L = {
  ru: { total: (n, a) => `👥 Вы пригласили: ${n}\nИз них подтвердили 18+: ${a}`, head: 'Конкурс', prize: 'Приз', cond: 'Условия', invite: n => `Пригласите друзей по своей ссылке: ${n}`, videos: n => `Из них должны выложить видео 18+: ${n}`, newOnly: 'Считаются только те, кто раньше не открывал бота и подтвердил, что ему есть 18.', left: 'Осталось', winners: 'Призовых мест', link: 'Ваша ссылка', copy: '📋 Скопировать ссылку', share: '📤 Поделиться', progress: '📊 Мой прогресс', stat: (f, n, v, m) => `Друзей: ${f}/${n}` + (m ? `\nВыложили видео: ${v}/${m}` : ''), wait: n => `Ещё не подтвердили 18+: ${n}`, friend: '➕ По вашей ссылке пришёл друг.', video: '🎬 Ваш друг выложил видео.', help: 'Вас пригласили участвовать в конкурсе. Выложите видео 18+ в приложении (кнопка «+»), и оно засчитается вашему другу.', win: '🎉 Вы выполнили условия! Ждите ответ админа.', given: '🎁 Приз отправлен. Поздравляем!', rejected: 'Админ отклонил вашу заявку на приз.', over: 'Конкурс окончен.', paid: 'Приз выдан.', cancelled: 'Конкурс отменён.', full: 'Все призовые места заняты.', reopen: 'Освободилось призовое место, конкурс продолжается!', remind: 'Конкурс скоро закончится.', refInfo: 'Приглашайте друзей: за каждого, кто раньше не открывал бота, вы получите 5 персиков.', closed: 'Конкурс уже окончен.', start: 'Сначала нажмите /start и подтвердите возраст.', d: 'д', h: 'ч', m: 'мин', s: 'сек' },
  en: { total: (n, a) => `👥 You invited: ${n}\nConfirmed 18+: ${a}`, head: 'Contest', prize: 'Prize', cond: 'Rules', invite: n => `Invite friends with your link: ${n}`, videos: n => `How many of them must post an 18+ video: ${n}`, newOnly: 'Only people who never opened the bot and confirmed they are 18+ count.', left: 'Time left', winners: 'Prizes', link: 'Your link', copy: '📋 Copy link', share: '📤 Share', progress: '📊 My progress', stat: (f, n, v, m) => `Friends: ${f}/${n}` + (m ? `\nPosted a video: ${v}/${m}` : ''), wait: n => `Not yet confirmed 18+: ${n}`, friend: '➕ A friend joined with your link.', video: '🎬 Your friend posted a video.', help: 'You were invited to a contest. Post an 18+ video in the app (“+” button) and it will count for your friend.', win: '🎉 You completed the task! Wait for the admin’s reply.', given: '🎁 Your prize has been sent. Congratulations!', rejected: 'The admin rejected your prize request.', over: 'The contest is over.', paid: 'The prize has been awarded.', cancelled: 'The contest was cancelled.', full: 'All prizes are taken.', reopen: 'A prize is available again, the contest goes on!', remind: 'The contest ends soon.', refInfo: 'Invite friends: you get 5 peaches for each one who never opened the bot before.', closed: 'This contest is over.', start: 'Press /start and confirm your age first.', d: 'd', h: 'h', m: 'min', s: 'sec' },
  uk: { total: (n, a) => `👥 Ви запросили: ${n}\nЗ них підтвердили 18+: ${a}`, head: 'Конкурс', prize: 'Приз', cond: 'Умови', invite: n => `Запросіть друзів за своїм посиланням: ${n}`, videos: n => `З них мають викласти відео 18+: ${n}`, newOnly: 'Рахуються лише ті, хто раніше не відкривав бота і підтвердив, що йому є 18.', left: 'Залишилось', winners: 'Призових місць', link: 'Ваше посилання', copy: '📋 Скопіювати посилання', share: '📤 Поділитися', progress: '📊 Мій прогрес', stat: (f, n, v, m) => `Друзів: ${f}/${n}` + (m ? `\nВиклали відео: ${v}/${m}` : ''), wait: n => `Ще не підтвердили 18+: ${n}`, friend: '➕ За вашим посиланням прийшов друг.', video: '🎬 Ваш друг виклав відео.', help: 'Вас запросили до конкурсу. Викладіть відео 18+ у застосунку (кнопка «+»), і воно зарахується вашому другу.', win: '🎉 Ви виконали умови! Чекайте на відповідь адміна.', given: '🎁 Приз надіслано. Вітаємо!', rejected: 'Адмін відхилив вашу заявку на приз.', over: 'Конкурс завершено.', paid: 'Приз видано.', cancelled: 'Конкурс скасовано.', full: 'Усі призові місця зайняті.', reopen: 'Звільнилося призове місце, конкурс триває!', remind: 'Конкурс скоро завершиться.', refInfo: 'Запрошуйте друзів: за кожного, хто раніше не відкривав бота, ви отримаєте 5 персиків.', closed: 'Конкурс уже завершено.', start: 'Спочатку натисніть /start і підтвердьте вік.', d: 'д', h: 'год', m: 'хв', s: 'с' },
  ro: { total: (n, a) => `👥 Ai invitat: ${n}\nAu confirmat 18+: ${a}`, head: 'Concurs', prize: 'Premiu', cond: 'Condiții', invite: n => `Invită prieteni cu linkul tău: ${n}`, videos: n => `Câți dintre ei trebuie să publice un video 18+: ${n}`, newOnly: 'Contează doar cei care nu au mai deschis botul și au confirmat că au 18 ani.', left: 'Timp rămas', winners: 'Locuri premiate', link: 'Linkul tău', copy: '📋 Copiază linkul', share: '📤 Distribuie', progress: '📊 Progresul meu', stat: (f, n, v, m) => `Prieteni: ${f}/${n}` + (m ? `\nAu publicat video: ${v}/${m}` : ''), wait: n => `Încă nu au confirmat 18+: ${n}`, friend: '➕ Un prieten a venit cu linkul tău.', video: '🎬 Prietenul tău a publicat un video.', help: 'Ai fost invitat într-un concurs. Publică un video 18+ în aplicație (butonul „+”) și va fi contorizat pentru prietenul tău.', win: '🎉 Ai îndeplinit condițiile! Așteaptă răspunsul adminului.', given: '🎁 Premiul a fost trimis. Felicitări!', rejected: 'Adminul ți-a respins cererea de premiu.', over: 'Concursul s-a încheiat.', paid: 'Premiul a fost acordat.', cancelled: 'Concursul a fost anulat.', full: 'Toate premiile au fost luate.', reopen: 'S-a eliberat un premiu, concursul continuă!', remind: 'Concursul se încheie în curând.', refInfo: 'Invită prieteni: primești 5 piersici pentru fiecare care nu a mai deschis botul.', closed: 'Concursul s-a încheiat deja.', start: 'Apasă mai întâi /start și confirmă vârsta.', d: 'z', h: 'h', m: 'min', s: 'sec' }
};

// поля мастера: вопрос и кнопки быстрых ответов [подпись, значение]
const FIELDS = {
  title: { name: 'Название', ask: 'Введите название конкурса.' },
  prize: { name: 'Приз', ask: 'Что получит победитель?' },
  need: { name: 'Друзей', ask: 'Сколько друзей нужно пригласить?', quick: [['1', '1'], ['3', '3'], ['5', '5'], ['10', '10']] },
  videos: { name: 'Из них с видео', ask: 'Сколько из них должны выложить видео? 0, если видео не нужно.', quick: [['0', '0'], ['1', '1'], ['2', '2'], ['3', '3']] },
  ms: { name: 'Срок', ask: 'Сколько времени даётся? Можно написать: 90 (секунды), 30м, 12ч, 3д, 1д 12ч.', quick: [['1 час', '1ч'], ['1 день', '1д'], ['3 дня', '3д'], ['7 дней', '7д'], ['Без срока', '0']] },
  winners: { name: 'Призовых мест', ask: 'Сколько победителей? 0, если приз получают все, кто выполнит.', quick: [['1', '1'], ['3', '3'], ['5', '5'], ['Все', '0']] },
  rules: { name: 'Доп. условия', ask: 'Напишите дополнительные условия одним сообщением.', quick: [['Без условий', '-']] }
};
const STEPS = Object.keys(FIELDS);

// «90», «30м», «12 часов», «1д 12ч» → миллисекунды; null, если не разобрать
function duration(text) {
  const s = String(text).trim().toLowerCase();
  if (/^\d{1,7}$/.test(s)) return Number(s) * 1000 <= 365 * DAY ? Number(s) * 1000 : null;
  const re = /(\d{1,7})\s*(сек[а-я]*|с|sec|s|мин[а-я]*|м|min|m|час[а-я]*|ч|h|дн[а-я]*|день|д|d)(?![а-яa-z])/g;
  let ms = 0, rest = s, x;
  while ((x = re.exec(s))) {
    const u = x[2];
    ms += x[1] * (/^(с|s)/.test(u) ? 1e3 : /^(м|m)/.test(u) ? 6e4 : /^(ч|h)/.test(u) ? HOUR : DAY);
    rest = rest.replace(x[0], '');
  }
  return ms && !rest.trim() && ms <= 365 * DAY ? ms : null;
}
const int = (text, min, max) => /^\d{1,6}$/.test(text) && +text >= min && +text <= max ? +text : null;
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const kb = rows => ({ inline_keyboard: rows });
const btn = (text, data) => ({ text, callback_data: data });

module.exports = ({ api, say, getDb, save, flush, ADMIN_ID, audience, botName, videoLink, openButton }) => {
  let wizard = null, pumping = false, ticks = 0;
  const db = () => getDb();
  const lang = uid => L[db().lang[uid]] || L.ru;
  const byId = id => db().contests.find(c => c.id === id);
  const timeUp = c => !!c.ends && Date.now() >= c.ends;
  const active = () => db().contests.filter(c => c.status === 'active' && !timeUp(c));
  // друзья копятся и пока все места заняты: место может освободиться
  const counting = () => db().contests.filter(c => ['active', 'full'].includes(c.status) && !timeUp(c));
  const open = c => c.status !== 'done' && c.status !== 'cancelled';
  const winners = c => Object.entries(c.done).filter(([u, w]) => !w.rejected && !db().banned[u]).length;
  const commit = () => flush();
  const linkOf = async uid => `https://t.me/${await botName()}?start=ref_${uid}`;
  // засчитанные друзья: подтвердили 18+ во время конкурса и не забанены
  const friends = (c, by) => (c.refs[by] || []).filter(f => c.ok[f] && !db().banned[f]);
  // ролик друга, отправленный в рамках конкурса и прошедший обработку
  const videoOf = (c, f) => db().videos.find(v => String(v.owner) === String(f) && v.ready && !v.hidden
    && (v.sent || v.at) >= c.at && (!c.ends || (v.sent || v.at) <= c.ends));
  const withVideo = (c, by) => friends(c, by).filter(f => videoOf(c, f));
  const processing = c => db().videos.filter(v => !v.ready && !v.failed && Object.values(c.refs).some(a => a.includes(String(v.owner)))).length;
  const remember = (c, u) => { c.names[u.id] = { name: [u.first_name, u.last_name].filter(Boolean).join(' ').slice(0, 64), username: u.username || '' }; };
  const who = (c, id) => { const n = c.names[id] || {}; return n.username ? '@' + n.username : n.name || String(id); };

  // отправка с повтором: ограничение частоты или обрыв сети
  async function deliver(send) {
    let r = await send();
    for (let a = 0; !r.ok && (r.error_code === 429 || !r.error_code) && a < 3; a++) {
      await sleep((r.parameters?.retry_after || 1) * 1000 + 500);
      r = await send();
    }
    return r;
  }
  const tell = (uid, text, extra) => deliver(() => say(uid, text, extra));

  const span = (t, ms) => {
    const s = Math.max(0, Math.round(ms / 1000)), parts = [[Math.floor(s / 86400), t.d], [Math.floor(s / 3600) % 24, t.h], [Math.floor(s / 60) % 60, t.m], [s % 60, t.s]];
    return parts.filter(p => p[0]).slice(0, 2).map(p => p.join(' ')).join(' ') || `0 ${t.s}`;
  };
  function text(c, uid, link, left = c.ends && c.ends - Date.now()) {
    const t = lang(uid);
    return [`🏆 ${t.head}: ${c.title}`, `🎁 ${t.prize}: ${c.prize}`, '',
      `${t.cond}:`, `• ${t.invite(c.need)}`, c.videos && `• ${t.videos(c.videos)}`, `• ${t.newOnly}`, c.rules && `• ${c.rules}`,
      left && `⏳ ${t.left}: ${span(t, left)}`, c.winners && `👥 ${t.winners}: ${c.winners}`,
      '', `🔗 ${t.link}:`, link].filter(x => typeof x === 'string').join('\n');
  }
  // все приглашённые за всё время, без забаненных: [открыли бота, из них подтвердили 18+]
  const invitedBy = uid => {
    const all = Object.keys(db().refs).filter(f => db().refs[f] === String(uid) && !db().banned[f]);
    return [all.length, all.filter(f => db().adults[f]).length];
  };
  async function invite(c, uid, extra) {
    const t = lang(uid), link = await linkOf(uid);
    return say(uid, text(c, uid, link) + (extra ? '\n\n' + extra : ''), { reply_markup: kb([
      [{ text: t.copy, copy_text: { text: link } }],
      [{ text: t.share, url: `https://t.me/share/url?url=${encodeURIComponent(link)}` }],
      [btn(t.progress, 'rc:stat:' + c.id)]]) });
  }
  const status = (c, uid) => {
    const t = lang(uid), all = c.refs[uid] || [], waiting = all.filter(f => !c.ok[f]).length;
    return t.stat(friends(c, uid).length, c.need, withVideo(c, uid).length, c.videos) + (waiting ? '\n' + t.wait(waiting) : '');
  };

  // ====== МАССОВЫЕ СООБЩЕНИЯ ======
  // очередь лежит в базе: после перезапуска сервера рассылка продолжается с того же места
  const adults = () => audience().filter(id => db().adults[id]);
  const members = c => Object.keys(c.refs).filter(u => !c.done[u]);
  function queue(c, type, list = adults()) {
    if (type === 'end' || type === 'cancel') c.jobs = [];
    c.jobs.push({ type, left: list, ok: 0, bad: 0 });
    commit();
    pump().catch(e => console.error('contest:', e.message));
  }
  function message(c, type, uid) {
    const t = lang(uid);
    if (type === 'invite' || type === 'again') return invite(c, uid);
    if (type === 'end') return say(uid, `🏁 ${t.over} «${c.title}»${Object.values(c.done).some(w => w.paid) ? `\n🎁 ${t.paid}` : ''}`);
    if (type === 'cancel') return say(uid, `✖️ ${t.cancelled} «${c.title}»`);
    if (type === 'full') return say(uid, `${t.full} «${c.title}»`);
    if (type === 'reopen') return say(uid, `${t.reopen} «${c.title}»\n${status(c, uid)}`);
    return say(uid, `⏳ ${t.remind} «${c.title}»\n${t.left}: ${span(t, c.ends - Date.now())}\n${status(c, uid)}`);
  }
  async function pump() {
    if (pumping) return;
    pumping = true;
    try {
      for (let c; (c = db().contests.find(x => x.jobs.length));) {
        const job = c.jobs[0];
        let n = 0;
        while (job.left.length && c.jobs[0] === job) {
          const uid = job.left[0], invites = job.type === 'invite' || job.type === 'again';
          // приглашения на уже закрытый конкурс не досылаются
          if (invites && (c.status !== 'active' || timeUp(c))) { job.left = []; break; }
          if (!db().banned[uid] && !(job.type === 'invite' && c.sent[uid])) {
            const r = await deliver(() => message(c, job.type, uid));
            r.ok ? job.ok++ : job.bad++;
            if (invites) c.sent[uid] = 1;
            await sleep(50);
          }
          job.left.shift();
          save();
          if (++n % 25 === 0) await commit();
        }
        if (c.jobs[0] !== job) continue; // конкурс отменили или завершили во время рассылки
        c.jobs.shift();
        await commit();
        const label = { invite: 'Приглашения', again: 'Напоминание', end: 'Сообщение об окончании', cancel: 'Сообщение об отмене' }[job.type];
        if (label) await tell(ADMIN_ID, `📣 ${label} «${c.title}»: доставлено ${job.ok}, не доставлено ${job.bad}.`);
      }
    } finally { pumping = false; }
  }

  // ====== ПОБЕДИТЕЛИ ======
  const cardButtons = (c, uid) => [[btn('🎁 Приз выдан', `rc:paid:${c.id}:${uid}`), btn('❌ Отклонить', `rc:ask:rej:${c.id}:${uid}`)]];
  const manageButtons = c => [[btn('📣 Напомнить всем', `rc:ask:again:${c.id}`)], [btn('🏁 Сообщить об окончании', `rc:ask:end:${c.id}`)], [btn('✖️ Отменить конкурс', `rc:ask:cancel:${c.id}`)]];

  // карточка победителя для админа с подсказками о накрутке
  async function card(c, uid) {
    const w = c.done[uid], list = friends(c, uid), seen = new Set();
    let dupes = 0;
    const lines = list.slice(0, 30).map(f => {
      const v = videoOf(c, f);
      let mark = '';
      if (v) {
        const key = `${v.sec}:${v.bytes}`;
        if (seen.has(key) || db().videos.some(x => x !== v && `${x.sec}:${x.bytes}` === key)) { dupes++; mark = ' ⚠️ такой файл уже есть'; }
        seen.add(key);
      }
      return `• <code>${f}</code> ${esc(who(c, f))}${v ? ` — <a href="${esc(videoLink(v))}">видео</a>` : ''}${mark}`;
    });
    const anon = list.filter(f => !c.names[f]?.username).length;
    const times = list.map(f => c.ok[f]).sort((a, b) => a - b);
    const fast = list.length >= 3 && times.at(-1) - times[0] < 120000;
    const warn = [dupes && `⚠️ Повторяющиеся видео: ${dupes}`, anon > list.length / 2 && `⚠️ Без юзернейма: ${anon} из ${list.length}`, fast && '⚠️ Все друзья пришли меньше чем за 2 минуты'].filter(Boolean);
    const n = c.names[uid] || {};
    const r = await tell(ADMIN_ID, [`🏆 Выполнены условия: ${esc(c.title)}`, `🎁 Приз: ${esc(c.prize)}`, '',
      `ID: <code>${uid}</code>`, `Юзернейм: ${n.username ? '@' + n.username : 'нет'}`, `Имя: <a href="tg://user?id=${uid}">${esc(n.name || uid)}</a>`, '',
      `Друзей: ${list.length}, с видео: ${withVideo(c, uid).length}`, ...lines, list.length > 30 ? `…и ещё ${list.length - 30}` : null,
      warn.length ? '\n' + warn.join('\n') : null, '', 'Проверьте, отправьте приз и нажмите кнопку.'].filter(x => x !== null && x !== false).join('\n'),
      { parse_mode: 'HTML', reply_markup: kb(cardButtons(c, uid)) });
    w.card = !!r.ok; w.tries = (w.tries || 0) + 1; save();
  }

  // проверяет, выполнил ли пригласивший условия; сроки уже учтены в friends и videoOf
  async function check(c, uid) {
    if (!['active', 'expired'].includes(c.status) || c.done[uid] || db().banned[uid] || String(uid) === ADMIN_ID) return;
    if (friends(c, uid).length < c.need || withVideo(c, uid).length < c.videos) return;
    if (c.winners && winners(c) >= c.winners) return;
    c.done[uid] = { at: Date.now() };
    const full = c.winners && winners(c) >= c.winners;
    if (full) c.status = 'full';
    await commit();
    await tell(uid, lang(uid).win);
    await card(c, uid);
    if (full) {
      queue(c, 'full', members(c));
      await tell(ADMIN_ID, `Все призовые места в «${c.title}» заняты. Приём закрыт.`, { reply_markup: kb(manageButtons(c)) });
    }
  }
  const checkAll = async c => { for (const uid of Object.keys(c.refs)) await check(c, uid); };
  // место победителя освободилось: отклонение или бан
  async function reopen(c) {
    if (c.status !== 'full' || winners(c) >= c.winners) return;
    c.status = timeUp(c) ? 'expired' : 'active';
    await commit();
    await checkAll(c);
    if (c.status !== 'active') return;
    queue(c, 'reopen', members(c));
    queue(c, 'invite'); // кто не успел получить приглашение до закрытия
  }

  // ====== МАСТЕР /ref ======
  const shown = (k, v) => k === 'ms' ? (v ? span(L.ru, v) : 'без срока') : k === 'winners' ? (v || 'без ограничения') : k === 'rules' ? (v || 'нет') : v;
  function ask(note = '') {
    const k = wizard.field, f = FIELDS[k], w = wizard.id;
    const quick = (f.quick || []).filter(([, v]) => k !== 'videos' || +v <= wizard.data.need).map(([label, v]) => btn(label, `rc:w:${w}:${v}`));
    const rows = [];
    for (let i = 0; i < quick.length; i += 4) rows.push(quick.slice(i, i + 4));
    rows.push([...(wizard.editing || k !== 'title' ? [btn('⬅️ Назад', 'rc:back:' + w)] : []), btn('✖️ Отмена', 'rc:no:' + w)]);
    const step = wizard.editing ? '' : `${STEPS.indexOf(k) + 1}/${STEPS.length}. `;
    return tell(ADMIN_ID, note + step + f.ask, { reply_markup: kb(rows) });
  }
  async function preview() {
    const d = wizard.data, w = wizard.id;
    wizard.field = null; wizard.editing = false;
    await tell(ADMIN_ID, 'Так увидят пользователи:\n\n' + text(d, 'preview', `https://t.me/${await botName()}?start=ref_…`, d.ms));
    return tell(ADMIN_ID, STEPS.map(k => `${FIELDS[k].name}: ${shown(k, d[k])}`).join('\n') + `\n\nОтправить всем? Получателей: ${adults().length}`,
      { reply_markup: kb([[btn('✅ Подтвердить и разослать', 'rc:go:' + w)], [btn('✏️ Изменить', 'rc:edit:' + w), btn('✖️ Отмена', 'rc:no:' + w)]]) });
  }
  async function answerField(value) {
    const k = wizard.field;
    let v;
    if (k === 'title' || k === 'prize') v = value.slice(0, 200) || null;
    else if (k === 'need') v = int(value, 1, 10000);
    else if (k === 'videos') v = int(value, 0, wizard.data.need);
    else if (k === 'ms') v = value === '0' ? 0 : duration(value);
    else if (k === 'winners') v = int(value, 0, 100000);
    else v = value === '-' ? '' : value.slice(0, 800);
    if (v === null) return ask('Не понял ответ.\n');
    wizard.data[k] = v;
    if (k === 'need' && wizard.data.videos > v) wizard.data.videos = v;
    const next = !wizard.editing && STEPS[STEPS.indexOf(k) + 1];
    if (!next) return preview();
    wizard.field = next;
    return ask();
  }
  async function launch() {
    const data = wizard.data; wizard = null;
    const at = Date.now();
    const c = { id: at.toString(36), ...data, at, ends: data.ms ? at + data.ms : 0, status: 'active', refs: {}, ok: {}, vid: {}, done: {}, names: {}, sent: {}, jobs: [] };
    db().contests.push(c);
    // старые завершённые конкурсы не копим
    while (db().contests.length > 30) { const i = db().contests.findIndex(x => !open(x) && !x.jobs.length); if (i < 0) break; db().contests.splice(i, 1); }
    await commit();
    await tell(ADMIN_ID, '🚀 Конкурс запущен. Управление: /contests');
    queue(c, 'invite');
  }

  async function overview() {
    const list = db().contests.filter(c => open(c) || Object.values(c.done).some(w => !w.paid && !w.rejected));
    if (!list.length) return tell(ADMIN_ID, 'Открытых конкурсов нет. Создать: /ref');
    for (const c of list) {
      const all = Object.values(c.refs).flat(), ok = all.filter(f => c.ok[f]);
      const state = { active: timeUp(c) ? 'время вышло' : 'идёт', full: 'все места заняты', expired: 'время вышло', done: 'окончен', cancelled: 'отменён' }[c.status];
      const top = Object.keys(c.refs).filter(u => !c.done[u]).map(u => [u, friends(c, u).length, withVideo(c, u).length])
        .sort((a, b) => b[1] + b[2] - a[1] - a[2]).slice(0, 5);
      const pending = Object.entries(c.done).filter(([u, w]) => !w.paid && !w.rejected && !db().banned[u]);
      await tell(ADMIN_ID, [`🏆 ${c.title}`, `Приз: ${c.prize}`, `Состояние: ${state}`,
        c.ends && c.status === 'active' && !timeUp(c) ? `Осталось: ${span(L.ru, c.ends - Date.now())}` : null,
        `Участников: ${Object.keys(c.refs).length}, пришло новых: ${all.length}, подтвердили 18+: ${ok.length}`,
        `Выполнили: ${winners(c)}${c.winners ? ' из ' + c.winners : ''}, ждут приз: ${pending.length}`,
        processing(c) ? `Видео друзей в обработке: ${processing(c)}` : null,
        c.jobs.length ? `Рассылка идёт, осталось: ${c.jobs.reduce((n, j) => n + j.left.length, 0)}` : null,
        top.length ? '\nБлиже всех:' : null,
        ...top.map(([u, f, v]) => `• ${who(c, u)}: друзей ${f}/${c.need}${c.videos ? `, видео ${v}/${c.videos}` : ''}`)].filter(x => x !== null).join('\n'),
        open(c) ? { reply_markup: kb(manageButtons(c)) } : {});
      for (const [uid] of pending.slice(0, 20)) await card(c, uid);
    }
  }

  // ====== ТАЙМЕР: сроки, напоминания, недоставленные карточки ======
  async function tick() {
    ticks++;
    for (const c of db().contests) {
      if (c.status === 'active' && timeUp(c)) {
        c.status = 'expired';
        await commit();
        const p = processing(c);
        await tell(ADMIN_ID, `⏳ Время вышло: ${c.title}\nВыполнили условия: ${winners(c)}${p ? `\nЕщё обрабатываются видео друзей: ${p}. Дождитесь их перед окончанием.` : ''}`, { reply_markup: kb(manageButtons(c)) });
      } else if (c.status === 'active' && c.ends && !c.reminded && c.ms >= 2 * HOUR && c.ends - Date.now() <= Math.min(HOUR, c.ms / 4)) {
        c.reminded = true;
        queue(c, 'remind', members(c));
      }
      if (ticks % 12 === 0) for (const [uid, w] of Object.entries(c.done)) if (!w.card && !w.paid && !w.rejected && w.tries < 10) await card(c, uid);
    }
    pump().catch(e => console.error('contest:', e.message)); // рассылка не задерживает проверку сроков
  }
  let busy = false;
  setInterval(() => {
    if (!db() || busy) return;
    busy = true;
    tick().catch(e => console.error('contest:', e.message)).finally(() => { busy = false; });
  }, 5000).unref();

  const CONFIRM = { end: 'окончании', cancel: 'отмене', again: 'напоминании', rej: 'отклонении' };

  return {
    // любое сообщение админа в личке; true — сообщение обработано конкурсом
    async message(m, cmd) {
      if (cmd === '/ref') {
        wizard = { id: Date.now().toString(36), field: 'title', data: {} };
        await ask('Новый конкурс. Отмена: /cancel\n');
        return true;
      }
      if (cmd === '/contests') { wizard = null; await overview(); return true; }
      if (!wizard) return false;
      if (cmd?.startsWith('/')) { wizard = null; return false; } // другая команда закрывает мастер
      if (!wizard.field) { if (!m.text) return false; await tell(m.chat.id, 'Нажмите кнопку под предпросмотром или /cancel.'); return true; }
      if (!m.text) { await ask('Нужен ответ текстом.\n'); return true; }
      await answerField(m.text.trim());
      return true;
    },
    // пользователь: /contest
    async show(uid) {
      if (!db().adults[uid]) return tell(uid, lang(uid).start);
      const list = active();
      if (!list.length) { // без конкурса — обычная реферальная ссылка
        const t = lang(uid), link = await linkOf(uid);
        return tell(uid, `${t.refInfo}\n\n${t.total(...invitedBy(uid))}\n\n🔗 ${t.link}:\n${link}`, { reply_markup: kb([
          [{ text: t.copy, copy_text: { text: link } }],
          [{ text: t.share, url: `https://t.me/share/url?url=${encodeURIComponent(link)}` }]]) });
      }
      const count = lang(uid).total(...invitedBy(uid));
      for (const c of list) { await deliver(() => invite(c, uid, count)); c.sent[uid] = 1; }
      save();
    },
    // новый пользователь пришёл по ссылке
    async joined(by, friend) {
      const list = counting();
      for (const c of list) {
        const refs = c.refs[by] ||= [];
        if (!refs.includes(String(friend.id))) refs.push(String(friend.id));
        remember(c, friend);
      }
      if (list.length) await commit();
    },
    // подтвердил 18+: засчитываем как друга и показываем конкурс тем, кто его не получал
    async adult(user) {
      const id = String(user.id);
      for (const c of counting()) {
        const by = Object.keys(c.refs).find(u => c.refs[u].includes(id));
        if (by && !c.ok[id]) {
          c.ok[id] = Date.now();
          remember(c, user);
          await commit();
          if (!c.done[by] && String(by) !== ADMIN_ID && friends(c, by).length <= c.need) await tell(by, `${lang(by).friend}\n${status(c, by)}`);
          if (c.videos) await tell(id, `${lang(id).help}\n🏆 ${c.title}`, openButton(id));
          await check(c, by);
        }
        if (!c.sent[id] && id !== ADMIN_ID && c.status === 'active') { c.sent[id] = 1; await deliver(() => invite(c, id)); save(); }
      }
    },
    // юзернейм и имя участников держим свежими
    seen(u) {
      for (const c of db().contests) if (open(c) && (c.refs[u.id] || c.ok[u.id])) { remember(c, u); save(); }
    },
    // ролик опубликован или снова открыт: возможно, кто-то выполнил условие
    async published(owner) {
      const id = String(owner);
      for (const c of db().contests) {
        if (!['active', 'expired'].includes(c.status)) continue;
        for (const [by, list] of Object.entries(c.refs)) {
          if (!list.includes(id) || !c.ok[id] || !videoOf(c, id)) continue;
          if (c.videos && !c.vid[id] && !c.done[by]) {
            c.vid[id] = 1; save();
            if (String(by) !== ADMIN_ID && withVideo(c, by).length <= c.videos) await tell(by, `${lang(by).video}\n${status(c, by)}`);
          }
          await check(c, by);
        }
      }
    },
    // админ: /top — кто сколько пригласил
    async top(chat) {
      const ids = [...new Set(Object.values(db().refs))].filter(u => u !== ADMIN_ID && !db().banned[u]);
      const rows = ids.map(u => [u, ...invitedBy(u)]).filter(r => r[1]).sort((a, b) => b[1] - a[1] || b[2] - a[2]);
      const lines = [];
      for (const [i, [u, n, a]] of rows.slice(0, 20).entries()) {
        const r = (await api('getChat', { chat_id: u })).result || {};
        const name = r.username ? '@' + r.username : r.first_name || 'без имени';
        lines.push(`${i + 1}. ${name} (ID ${u}): ${n}, из них 18+: ${a}`);
      }
      return tell(chat, [`👥 Пользователей в боте: ${audience().length}`, `Пришли по ссылкам: ${rows.reduce((s, r) => s + r[1], 0)}`,
        '', ...(lines.length ? lines : ['Пока никто никого не пригласил.'])].join('\n'));
    },
    async banned() { for (const c of db().contests) await reopen(c); },
    async callback(q) {
      const [, act, a, b, d] = q.data.split(':');
      const answer = (t, alert) => api('answerCallbackQuery', { callback_query_id: q.id, ...(t && { text: t.slice(0, 200) }), ...(alert && { show_alert: true }) });
      const edit = rows => q.message && api('editMessageReplyMarkup', { chat_id: q.message.chat.id, message_id: q.message.message_id, reply_markup: kb(rows) });
      const mark = label => edit([[btn(label, 'done:')]]);
      if (act === 'stat') {
        const c = byId(a), me = q.from.id, t = lang(me);
        if (!c || !open(c)) return answer(t.closed, true);
        remember(c, q.from);
        await answer(c.done[me] ? (c.done[me].paid ? t.given : c.done[me].rejected ? t.rejected : t.win)
          : status(c, me) + (c.ends ? `\n${t.left}: ${span(t, c.ends - Date.now())}` : ''), true);
        return check(c, String(me));
      }
      if (String(q.from.id) !== ADMIN_ID) return answer('Нет доступа');

      // кнопки мастера
      if (['w', 'back', 'edit', 'f', 'go', 'no'].includes(act)) {
        if (!wizard || wizard.id !== a) return answer('Кнопка устарела, начните с /ref');
        await answer();
        if (act === 'w') { if (!wizard.field) return; await edit([]); return answerField(b); }
        await edit([]);
        if (act === 'no') { wizard = null; return tell(ADMIN_ID, 'Конкурс не создан.'); }
        if (act === 'go') { if (wizard.field) return; return launch(); }
        if (act === 'back') {
          if (wizard.editing) return preview();
          wizard.field = STEPS[Math.max(0, STEPS.indexOf(wizard.field) - 1)];
          return ask();
        }
        if (act === 'edit') return tell(ADMIN_ID, 'Что изменить?', { reply_markup: kb([...STEPS.map(k => [btn(FIELDS[k].name, `rc:f:${wizard.id}:${k}`)])]) });
        wizard.field = b; wizard.editing = true;
        return ask();
      }

      // подтверждение опасных действий: rc:ask:<действие>:<конкурс>:<победитель>
      if (act === 'ask' || act === 'keep') {
        const c = byId(b);
        if (!c) return answer('Конкурс не найден');
        if (act === 'keep') { await answer(); return edit(a === 'rej' ? cardButtons(c, d) : manageButtons(c)); }
        const unpaid = Object.values(c.done).filter(w => !w.paid && !w.rejected).length, p = processing(c);
        await answer(a === 'end' && (unpaid || p) ? `Внимание. Без приза: ${unpaid}. Видео в обработке: ${p}.` : `Подтвердите сообщение об ${CONFIRM[a]}`, a === 'end' && !!(unpaid || p));
        const tail = `${b}${d ? ':' + d : ''}`;
        return edit([[btn({ end: '✅ Да, объявить конец', cancel: '✅ Да, отменить конкурс', again: '✅ Да, разослать', rej: '✅ Да, отклонить' }[a], `rc:${a}:${tail}`), btn('↩️ Нет', `rc:keep:${a}:${tail}`)]]);
      }

      const c = byId(a);
      if (!c) return answer('Конкурс не найден');
      if (act === 'end' || act === 'cancel') {
        if (!open(c)) return answer('Конкурс уже закрыт');
        c.status = act === 'end' ? 'done' : 'cancelled';
        await answer('Рассылаю…');
        await mark(act === 'end' ? '🏁 Конкурс окончен' : '✖️ Конкурс отменён');
        return queue(c, act);
      }
      if (act === 'again') {
        if (c.status !== 'active' || timeUp(c)) return answer('Приём уже закрыт');
        if (c.jobs.length) return answer('Предыдущая рассылка ещё идёт', true);
        await answer('Рассылаю…');
        await edit(manageButtons(c));
        return queue(c, 'again');
      }
      const w = c.done[b];
      if (!w || w.paid || w.rejected) return answer('Уже обработано');
      if (act === 'paid') {
        w.paid = Date.now();
        await commit();
        await answer('Отмечено');
        await tell(b, lang(b).given);
        return edit(open(c) ? [[btn('🏁 Сообщить об окончании', `rc:ask:end:${c.id}`)]] : [[btn('✅ Приз выдан', 'done:')]]);
      }
      if (act === 'rej') {
        w.rejected = Date.now();
        await commit();
        await answer('Отклонено');
        await mark('❌ Отклонено');
        await tell(b, lang(b).rejected);
        return reopen(c);
      }
    }
  };
};
