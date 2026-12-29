// popup.js: everything you see when you click the duck.
import * as core from './core.js';
import { REGULARS, MIN, CUP_MS } from './core.js';
import { duck, animal, ANIMALS, cup, PEARLS } from './art.js';
import { LINES, any, say, hop, wobble, shake, pop, move, rain, sound, setSound, watchMouse } from './fun.js';

let db, view = 'cafe', draft = '', editing = null, day = null, renaming = null, oops = '', extraPearls = [], lastGuest = '';
const $view = document.getElementById('view'), $nav = document.getElementById('nav');

// ---------- small helpers ----------
const send = (type, data = {}) => chrome.runtime.sendMessage({ type, ...data });
// el('p', { class: 'small' }, 'Hello') makes <p class="small">Hello</p>. Text is always added as text, never as HTML.
function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (k === 'art') n.innerHTML = v;            // only used with our own drawings
    else if (k === 'value') n.value = v;
    else if (v === true) n.setAttribute(k, '');
    else if (v !== false && v != null) n.setAttribute(k, v);
  }
  n.append(...kids.flat().filter((x) => x != null && x !== false));
  return n;
}
const button = (text, onclick, cls = 'btn', more = {}) => el('button', { type: 'button', class: cls, onclick, ...more }, text);
const clock = (ms) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
// 0:07, 12:30, 1:05:09
const stopwatch = (ms) => { const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };
const mins = (ms) => { const m = Math.round(ms / MIN); return m < 1 ? 'under 1 min' : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60 ? (m % 60) + ' min' : ''}`.trim(); };
const count = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
const dayName = (key) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }); };
const timeOf = (ms) => new Date(ms).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
const regular = (id) => REGULARS.find((r) => r.id === id) || REGULARS[0];
const ending = (e) => mins(e.ms) + (core.drinksOf(e) ? `, ${count(core.drinksOf(e), 'drink')}` : '') + (e.end === 'break' ? ', break ran out' : '');
const names = (ids) => { const n = [...new Set(ids)].map((i) => regular(i).name.replace('The', 'the')); return n.length < 2 ? n[0] : `${n.slice(0, -1).join(', ')} and ${n.at(-1)}`; };
const cap = (t) => t[0].toUpperCase() + t.slice(1);

// ---------- frame ----------
const go = (v) => { if (view === 'game') endShift(); view = v; editing = renaming = null; oops = ''; draw(); $view.scrollTop = 0; arrive(); };
// Things slide into place when you change page.
function arrive() {
  if (view === 'receipt') return move($view.querySelector('.paper'), [{ clipPath: 'inset(0 0 100% 0)', transform: 'translateY(-14px)' }, { clipPath: 'inset(0)', transform: 'none' }], 900, { easing: 'steps(14)' });
  $view.querySelectorAll('.entry, .crowd > *').forEach((n, i) => i < 8 && pop(n, i * 45));
}
function draw() {
  const tabs = [['cafe', 'Café'], ['journal', 'Journal'], ['regulars', 'Regulars'], ['game', 'Game'], ['settings', 'Settings']];
  const here = view === 'receipt' ? 'journal' : view;
  document.body.dataset.mood = view === 'cafe' ? db.s.mode : view;
  setSound(db.set.sound);
  $nav.replaceChildren(...tabs.map(([id, name]) => button(name, () => go(id), '', { 'aria-current': here === id && 'page' })));
  $view.replaceChildren({ cafe, journal, receipt, regulars, game, settings }[view]());
}

// ---------- café ----------
// People you've met but haven't unboxed yet stay a secret.
const secret = () => new Set((db.s.met || []).slice(db.s.opened || 0));
const known = (id) => !!db.regulars[id] && !secret().has(id);

// The window shows the real time of day.
function sky() {
  const h = new Date().getHours();
  if (h >= 5 && h < 9) return { wall: '#F5D9C8', air: '#FCEBD9', water: '#9FC4D3', sun: '<circle cx="160" cy="84" r="13" fill="#F0A35E"/>' };
  if (h >= 9 && h < 17) return { wall: '#CFE3EE', air: '#F3F9FC', water: '#8DBBD3', sun: '<circle cx="160" cy="70" r="12" fill="#F6CF4B"/>' };
  if (h >= 17 && h < 20) return { wall: '#F0C9BC', air: '#F7B58A', water: '#8C86B8', sun: '<circle cx="190" cy="108" r="18" fill="#E9812F"/>' };
  return { wall: '#B4C0DB', air: '#39426B', water: '#5A6A9C', sun: '<circle cx="164" cy="74" r="13" fill="#F6E7A8"/><circle cx="169" cy="70" r="11" fill="#39426B"/><g fill="#fff"><circle class="star" cx="196" cy="62" r="1.8"/><circle class="star" cx="218" cy="80" r="1.8"/><circle class="star" cx="206" cy="94" r="1.4"/><circle class="star" cx="150" cy="100" r="1.4"/></g>' };
}
const pearl = ([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#2F3A26"/>`;

function cafe() {
  const s = db.s, drinks = s.cups?.length || 0, served = s.mode === 'done' && drinks > 0;
  const boxes = s.mode === 'done' && secret().size > 0;
  const here = s.mode === 'brew' || s.mode === 'break' || (served && !boxes);
  const who = s.who || 'miso', met = known(who), r = regular(who), day = sky();
  const p = s.mode === 'brew' || s.mode === 'break' ? (core.elapsedMs(s, Date.now()) % CUP_MS) / CUP_MS : served ? 1 : 0;
  const mood = s.mode === 'break' ? 'nap' : served ? 'happy' : 'awake';
  const key = core.dayKey(Date.now()), today = db.log.filter((e) => e.day === key).reduce((a, e) => a + e.ms, 0) + (s.mode === 'brew' || s.mode === 'break' ? s.ms : 0);
  const plant = 0.75 + Math.min(1, today / (180 * MIN)) * 0.75;      // grows as you work, full size at three hours
  const coins = Math.min(13, db.tips / 4);
  const scene = el('div', { class: 'scene', style: `background:${day.wall}`, art: `<svg width="380" height="250" viewBox="0 24 380 250" aria-hidden="true">
    <defs><clipPath id="pane"><circle cx="190" cy="98" r="60"/></clipPath></defs>
    <g clip-path="url(#pane)"><rect x="130" y="38" width="120" height="120" fill="${day.air}"/>${day.sun}<rect x="130" y="112" width="120" height="50" fill="${day.water}"/>
      <g class="swim"><path d="M0 0c3 9 22 9 25-1h-8c-1-6-15-7-17 1z" fill="#F6CF4B"/><circle cx="20" cy="-7" r="6" fill="#F6CF4B"/><path d="M25-9l6 2-6 2z" fill="#E9812F"/><circle cx="21" cy="-8" r="1.2" fill="#2F3A26"/></g>
      <g id="ripples" fill="none" stroke="#fff" stroke-width="1"></g><ellipse class="pad" cx="216" cy="142" rx="14" ry="4.5" fill="#8FAE57"/></g><circle cx="190" cy="98" r="60" fill="none" stroke="#2F3A26" stroke-width="5"/>
    <path d="M22 80h86M290 80h68" stroke="#2F3A26" stroke-width="5" stroke-linecap="round"/>
    <g stroke="#2F3A26" stroke-width="2.5"><rect x="30" y="42" width="14" height="36" rx="2" fill="#8FAE57"/><rect x="68" y="46" width="13" height="32" rx="2" fill="#fff"/><path d="M83 77l9-31 11 3-8 28z" fill="#F6CF4B"/><g id="book"><rect x="46" y="36" width="20" height="42" rx="2" fill="#6C4FA3"/><path d="M51 45h5M51 51h5" stroke="#fff" stroke-linecap="round"/><path d="M58 36v14l3-3 3 3V36z" fill="#E9812F" stroke="none"/></g></g>
    <g id="plant" class="part"><g transform="translate(340 60) scale(${plant})"><path d="M0 2c-13-3-16-15-13-22C-3-18 2-10 0 2zc-1-13 6-22 17-22C18-8 11 0 0 2zc-5-12-3-22 2-28 6 8 5 20-2 28z" fill="#4F6B37"/></g><path d="M330 77l-3-17h26l-3 17z" fill="#fff" stroke="#2F3A26" stroke-width="2.5" stroke-linejoin="round"/></g>
    <rect x="298" y="${77 - coins}" width="16" height="${coins}" fill="#F6CF4B"/><path d="M298 59h16v18h-16z" fill="none" stroke="#2F3A26" stroke-width="2.5" stroke-linejoin="round"/>
    <g transform="translate(48 112)"><g id="duck" class="part"><g class="duck">${duck(mood)}</g></g></g>
    ${here ? `<g transform="translate(248 132)"><g id="guest" class="part${met ? '' : ' shade'}">${ANIMALS[who].art}</g></g>` : ''}
    <rect y="230" width="380" height="50" fill="#2F3A26"/><rect y="226" width="380" height="11" fill="#4F6B37"/>
    <g transform="translate(166 160) scale(.84)"><g id="cup" class="part">${cup('brew', `<rect id="fill" y="${82 - 58 * p}" width="60" height="70" fill="${s.mode === 'break' ? '#B9A5D6' : '#8FAE57'}"/>${PEARLS}<g id="pearls">${extraPearls.map(pearl).join('')}</g>`)}</g></g></svg>` });
  const part = (id) => scene.querySelector('#' + id);
  const tap = (name, [x, y, w, h], fn) => el('button', { type: 'button', class: 'tap', 'aria-label': name, style: `left:${x}px;top:${y}px;width:${w}px;height:${h}px`, onclick: fn });
  let pokes = 0;
  const parts = [
    tap(`Pet ${db.set.name}`, [66, 92, 84, 110], () => { hop(part('duck')); sound('quack'); say(scene, any(++pokes % 4 === 0 ? LINES.poked : LINES[s.mode]), 20, 78); }),
    tap('Tap the pond', [132, 14, 116, 112], (e) => {
      const b = scene.getBoundingClientRect(), x = e.clientX ? Math.max(145, Math.min(235, e.clientX - b.x)) : 190, y = e.clientY ? Math.max(118, Math.min(145, e.clientY - b.y + 24)) : 128;
      const o = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse');
      for (const [k, v] of Object.entries({ cx: x, cy: y, rx: 4, ry: 1.5 })) o.setAttribute(k, v);
      o.style.cssText = 'transform-box:fill-box;transform-origin:center'; part('ripples').append(o); sound('plop');
      move(o, [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(6)', opacity: 0 }], 900, { easing: 'ease-out', fill: 'forwards' });
      setTimeout(() => o.remove(), 900);
    }),
    tap('Drop a pearl in the cup', [164, 142, 56, 62], () => {
      sound('plop'); wobble(part('cup'));
      if (extraPearls.length >= 14) { extraPearls = []; part('pearls').replaceChildren(); return say(scene, 'Too much boba!', 140, 96); }
      const n = extraPearls.length, row = Math.floor(n / 4), at = [18 + (n % 4) * 7.5 + (row % 2) * 2.5, 61 - row * 7];
      extraPearls.push(at); part('pearls').insertAdjacentHTML('beforeend', pearl(at));
      move(part('pearls').lastElementChild, [{ transform: 'translateY(-46px)' }, { transform: 'none' }], 420, { easing: 'cubic-bezier(.5,0,.6,1.4)' });
    }),
    tap('Water the plant', [318, 0, 48, 58], () => { wobble(part('plant')); say(scene, today >= 180 * MIN ? 'Fully grown.' : 'It grows as you work.', 206, 60); }),
    here && tap(met ? `Talk to ${r.name}` : 'Talk to the stranger', [252, 96, 92, 106], () => { hop(part('guest')); if (who === 'goose' && met) sound('quack'); say(scene, any(LINES[met ? who : 'mystery']), 206, 70); }),
    el('div', { class: 'counter' }, ...(here ? [el('span', {}, met ? `For ${r.name.replace('The', 'the')}` : 'For someone new'), el('span', {}, met ? r.order : '???')] : [el('span', {}, `${core.servedOn(db, key)} served today`), el('span', {}, count(db.tips, 'tip'))])),
    el('button', { type: 'button', class: 'shelf', onclick: () => go('journal'), onpointerenter: () => move(part('book'), [{ transform: 'none' }, { transform: 'translateY(-7px)' }, { transform: 'none' }], 420) }, el('span', {}, 'Journal')),
  ];
  scene.append(...parts.filter(Boolean));
  const guest = here ? who + drinks : '';
  if (guest && guest !== lastGuest && s.mode === 'brew') move(part('guest'), ['150px', '80px,-12px', '40px', '16px,-9px', '0px'].map((t) => ({ transform: `translate(${t})` })), 850, { easing: 'ease-out' });
  lastGuest = guest;
  return el('div', {}, scene, el('div', { class: 'panel' }, ...panel(s)));
}

// The clock, with digits that roll over.
function dial(text) { const c = el('div', { class: 'clock', id: 'clock', role: 'timer' }); roll(c, text); return c; }
function roll(c, text) {
  const old = [...c.children];
  if (old.length !== text.length) return c.replaceChildren(...[...text].map((x) => el('span', {}, x)));
  [...text].forEach((x, i) => { if (old[i].textContent !== x) { old[i].textContent = x; move(old[i], [{ transform: 'translateY(-45%)', opacity: 0 }, { transform: 'none', opacity: 1 }], 260); } });
}
const box = (w) => `<svg width="${w}" height="${w}" viewBox="0 0 100 100" aria-hidden="true"><path d="M12 38h76v52q0 6-6 6H18q-6 0-6-6z" fill="#B9A5D6" stroke="#2F3A26" stroke-width="5" stroke-linejoin="round"/><g class="lid"><rect x="6" y="20" width="88" height="22" rx="4" fill="#6C4FA3" stroke="#2F3A26" stroke-width="5"/></g><text x="50" y="83" text-anchor="middle" font-family="Bricolage" font-weight="700" font-size="38" fill="#2F3A26">?</text></svg>`;
const face = (id, w = 40) => (known(id)
  ? el('span', { class: 'mini', title: regular(id).name, style: `background:${ANIMALS[id].bg};width:${w}px;height:${w}px`, art: animal(id, w * 0.84) })
  : el('span', { class: 'mini boxed', title: 'A box to open when you finish', style: `width:${w}px;height:${w}px`, art: box(w * 0.9) }));

function panel(s) {
  if (s.mode === 'brew') return [
    dial(stopwatch(core.elapsedMs(s, Date.now()))),
    el('p', { class: 'clip task' }, s.task),
    el('p', {}, s.cups.length ? `${count(s.cups.length, 'drink')} served, another one brewing.` : `${db.set.name} is making your first drink.`),
    s.cups.length ? el('div', { class: 'line-up' }, s.cups.slice(-7).map((id) => face(id))) : el('p', {}, 'Distracting sites are closed.'),
    el('div', { class: 'row push' }, button('Finish', () => send('finish'), 'btn dark'), button('Take a break', () => send('break'))),
  ];
  if (s.mode === 'break') return [
    dial(clock(s.breakEnd - Date.now())),
    el('p', {}, 'left on your break. Everything’s open. If this hits zero, your session gets logged and can’t be resumed.'),
    el('p', { class: 'small clip' }, `Paused at ${stopwatch(s.ms)}: ${s.task}`),
    el('div', { class: 'row push' }, button('Back to work', () => send('resume'), 'btn dark'), button('Finish here', () => send('finish'))),
  ];
  if (s.mode === 'done') {
    const n = s.cups.length, left = [...secret()];
    if (left.length) return unbox(left);
    const title = s.end === 'break' ? 'Your break ran out.' : s.met.length > 1 ? `You met ${s.met.length} new regulars!` : s.met.length ? `${cap(names(s.met))} is now a regular!` : new Set(s.cups).size > 2 ? 'Everyone loved it.' : n ? `${cap(names(s.cups))} loved it.` : 'Nice work.';
    const e = db.log.find((x) => x.id === s.id);
    const note = el('textarea', { id: 'note', rows: 2, maxlength: 500, placeholder: 'Where did you leave off?', value: e?.note || '', onchange: (ev) => send('edit', { id: s.id, note: ev.target.value }) });
    const save = () => (e ? send('edit', { id: s.id, note: note.value }) : null);
    return [
      el('h1', { class: 'big' }, title),
      el('p', { class: 'clip' }, `${mins(s.ms)} on “${s.task}”${n ? `, ${count(n, 'drink')} served` : ''}.`),
      e && el('label', { for: 'note', style: 'font-weight:500' }, 'Caption for your journal'), e && note,
      el('div', { class: 'row push' }, button('New session', async () => { await save(); send('next'); }, 'btn dark'), db.shifts > 0 && button('Play a shift', async () => { await save(); go('game'); })),
    ].filter(Boolean);
  }
  const input = el('input', { type: 'text', id: 'task', maxlength: 120, placeholder: 'Linked lists lesson', value: draft, oninput: (e) => { draft = e.target.value; }, onkeydown: (e) => { if (e.key === 'Enter') begin(); } });
  const begin = () => { send('start', { task: draft }); draft = ''; extraPearls = []; };
  const again = [...new Set([...db.log].reverse().map((e) => e.task))].slice(0, 2);
  return [
    dial('0:00'),
    el('h1', {}, el('label', { for: 'task' }, 'What are you working on?')), input,
    again.length ? el('div', { class: 'chips' }, again.map((t) => button(t, () => { draft = t; input.value = t; hop(input); input.focus(); }, 'chip', { title: `Use “${t}”` }))) : el('p', {}, 'The clock counts up until you finish.'),
    button('Start', begin, 'btn dark push'),
  ];
}

// New customers come as blind boxes.
function unbox(left) {
  const id = left[0];
  const open = async (ev) => {
    const b = ev.currentTarget; if (b.dataset.busy) return; b.dataset.busy = 1;
    sound('plop'); await wobble(b)?.finished; await wobble(b)?.finished; sound('ding'); rain();
    b.replaceChildren(el('span', { class: 'mini', style: `background:${ANIMALS[id].bg};width:136px;height:136px`, art: animal(id, 116) }));
    pop(b.firstChild); document.getElementById('who').textContent = `It’s ${regular(id).name.replace('The', 'the')}!`;
    document.getElementById('more').replaceChildren(button(left.length > 1 ? 'Open the next one' : 'Keep going', () => send('unbox'), 'btn dark'));
  };
  return [el('h1', { class: 'big', id: 'who' }, left.length > 1 ? `${left.length} boxes are waiting` : 'Someone left a box'), el('button', { type: 'button', class: 'box', 'aria-label': 'Open the box', onclick: open, art: box(136) }), el('div', { class: 'push', id: 'more' }, el('p', {}, 'Tap it to see who came by.'))];
}

// ---------- journal ----------
function journal() {
  const days = [...new Set(db.log.map((e) => e.day))].sort().reverse();
  if (!days.length) return el('div', { class: 'page' }, el('h1', {}, 'Journal'), el('p', {}, 'Every session you finish gets written down here, with its name, your caption and a receipt for the day.'), button('Start your first session', () => go('cafe'), 'btn dark'));
  return el('div', { class: 'page' }, el('h1', {}, 'Journal'), ...days.slice(0, 60).flatMap((key) => {
    const list = db.log.filter((e) => e.day === key).sort((a, b) => b.at - a.at);
    return [
      el('div', { class: 'day' }, el('div', {}, el('h2', {}, dayName(key)), el('span', { class: 'small' }, `${mins(list.reduce((a, e) => a + e.ms, 0))}, ${count(list.length, 'session')}`)), button('Receipt', () => { day = key; go('receipt'); })),
      ...list.map(entryRow),
    ];
  }));
}
function entryRow(e) {
  const pic = el('div', {}, face(e.who, 52));
  if (editing === e.id) {
    const t = el('input', { type: 'text', id: 'et', maxlength: 120, value: e.task }), n = el('textarea', { id: 'en', rows: 3, maxlength: 500, placeholder: 'Where did you leave off?', value: e.note });
    const done = () => { editing = null; document.activeElement?.blur(); draw(); };
    return el('div', { class: 'entry' }, pic, el('div', {}, el('form', { onsubmit: async (ev) => { ev.preventDefault(); await send('edit', { id: e.id, task: t.value, note: n.value }); db = (await chrome.storage.local.get('db')).db; done(); } },
      el('label', { class: 'small', for: 'et' }, 'Session name'), t, el('label', { class: 'small', for: 'en' }, 'Caption'), n,
      el('div', { class: 'row' }, el('button', { class: 'btn dark' }, 'Save'), button('Cancel', done)),
      button('Delete this session', async () => { await send('erase', { id: e.id }); db = (await chrome.storage.local.get('db')).db; done(); }, 'link'))));
  }
  return el('div', { class: 'entry' }, pic, el('div', {}, el('strong', {}, e.task), e.note && el('p', {}, e.note),
    el('span', { class: 'small' }, `${timeOf(e.at)}, ${ending(e)}`), button(e.note ? 'Edit' : 'Add a caption', () => { editing = e.id; draw(); document.getElementById('en').focus(); }, 'link')));
}

// ---------- receipt ----------
function receipt() {
  const r = core.receipt(db, day);
  const line = (l) => {
    if (renaming === l.label) {
      const i = el('input', { type: 'text', id: 'rl', maxlength: 60, value: l.label });
      const save = async () => { if (renaming === null) return; renaming = null; await send('relabel', { from: l.label, to: i.value }); db = (await chrome.storage.local.get('db')).db; draw(); };
      i.addEventListener('keydown', (e) => { if (e.key === 'Enter') save(); }); i.addEventListener('blur', save);
      return i;
    }
    const fixed = l.label === 'Everything else';
    return el('div', { class: 'line' }, fixed ? el('strong', {}, l.label) : button(l.label, () => { renaming = l.label; draw(); document.getElementById('rl').select(); }, 'plain', { title: 'Rename' }), el('strong', {}, mins(l.ms)),
      fixed ? el('span') : el('button', { type: 'button', class: 'x', 'aria-label': `Remove ${l.label}`, onclick: () => send('dropline', { day, label: l.label }) }, '×'), l.note && el('span', { class: 'small' }, l.note));
  };
  const sum = (a, b, c = 'sum') => el('div', { class: c }, el('span', {}, a), el('span', {}, b));
  const top = r.attempts[0];
  return el('div', { class: 'till' }, el('div', { class: 'paper' },
    el('div', {}, el('h1', {}, 'Quiet Pond'), el('p', {}, dayName(day)), el('p', {}, `Served by ${db.set.name}`)), el('hr'),
    ...(r.lines.length ? r.lines.map(line) : [el('p', {}, 'No sites to list for this day.')]), el('hr'),
    sum('Total', mins(r.total), 'sum total'), sum('Drinks served', r.served), sum('Breaks taken', r.breaks), top && sum(`${top[0]} attempts`, top[1]),
    r.lines.length > 0 && el('p', { class: 'small' }, 'Click a name to change it. The new name sticks for that site.')),
    el('div', { class: 'row' }, button('Save as image', () => saveImage(r)), button('Back', () => go('journal'))));
}
async function saveImage(r) {
  await document.fonts.load('700 30px Bricolage');
  const rows = r.lines.length, W = 720, H = 560 + rows * 78 + (r.attempts[0] ? 44 : 0), c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d'); let y = 116;
  const text = (t, px, f, a = 'left', col = '#2F3A26', max = 420) => { x.font = f; x.textAlign = a; x.fillStyle = col; let s = String(t); while (s.length > 1 && x.measureText(s).width > max) s = s.slice(0, -2) + '…'; x.fillText(s, px, y); };
  const dash = () => { x.setLineDash([8, 8]); x.lineWidth = 3; x.strokeStyle = '#2F3A26'; x.beginPath(); x.moveTo(90, y); x.lineTo(W - 90, y); x.stroke(); };
  x.fillStyle = '#2F3A26'; x.fillRect(0, 0, W, H); x.fillStyle = '#fff'; x.fillRect(44, 44, W - 88, H - 88);
  text('Quiet Pond', 90, '700 48px Bricolage'); y += 42; text(`${dayName(day)}, served by ${db.set.name}`, 90, '400 24px DM', 'left', '#2F3A26', 540); y += 34; dash(); y += 52;
  for (const l of r.lines) { text(l.label, 90, '700 28px DM'); text(mins(l.ms), W - 90, '700 28px DM', 'right'); y += 30; text(l.note || ' ', 90, '400 21px DM', 'left', '#56615A', 540); y += 48; }
  y -= 14; dash(); y += 54; text('Total', 90, '700 34px DM'); text(mins(r.total), W - 90, '700 34px DM', 'right');
  for (const [a, b] of [['Drinks served', r.served], ['Breaks taken', r.breaks], ...(r.attempts[0] ? [[`${r.attempts[0][0]} attempts`, r.attempts[0][1]]] : [])]) { y += 44; text(a, 90, '400 26px DM'); text(b, W - 90, '400 26px DM', 'right'); }
  const img = new Image(); img.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="120" height="140" viewBox="0 0 120 140">${duck('happy')}</svg>`);
  await img.decode(); x.drawImage(img, W - 200, H - 184, 120, 140);
  el('a', { download: `quiet-pond-${day}.png`, href: c.toDataURL('image/png') }).click();
}

// ---------- regulars ----------
function regulars() {
  const got = REGULARS.filter((r) => known(r.id)).length;
  return el('div', { class: 'page' }, el('h1', {}, `${got} of ${REGULARS.length} regulars`), el('div', { class: 'crowd' }, REGULARS.map((r) => {
    const n = known(r.id) && db.regulars[r.id];
    const card = el('button', { type: 'button', class: n ? 'card' : 'card away', onclick: () => { hop(card.querySelector('svg')); if (r.id === 'goose' && n) sound('quack'); say(card, any(LINES[n ? r.id : 'mystery']), 6, 6); } },
      el('span', { class: 'pic', style: `background:${ANIMALS[r.id].bg}`, art: animal(r.id, 98) }), el('strong', {}, n ? r.name : 'Not met yet'), el('span', { class: 'small' }, n ? r.order : r.hint), n && el('span', { class: 'small' }, `Served ${count(n, 'time')}`));
    return card;
  })));
}

// ---------- game ----------
const MENU = { tea: ['Matcha', 'Taro', 'Black tea'], milk: ['Oat milk', 'Whole milk', 'No milk'], top: ['Boba', 'Jelly', 'Foam'] };
const TEA = { Matcha: '#8FAE57', Taro: '#B9A5D6', 'Black tea': '#B5714A' };
const rnd = (a) => a[Math.floor(Math.random() * a.length)];
const ticket = () => ({ who: rnd(REGULARS.filter((r) => known(r.id) || r.id === 'miso')).id, tea: rnd(MENU.tea), milk: rnd(MENU.milk), top: rnd(MENU.top) });
let g = null, gTimer;
async function startShift() {
  const r = await send('shiftstart'); if (r.error) return;
  g = { ends: Date.now() + 60000, score: 0, streak: 0, pick: {}, want: ticket(), say: 'Match the ticket, then serve it.' };
  gTimer = setInterval(() => { if (Date.now() >= g.ends) { endShift(); draw(); } else { const t = document.getElementById('gt'); if (t) { t.textContent = `${Math.ceil((g.ends - Date.now()) / 1000)} seconds`; document.getElementById('left').style.width = `${(g.ends - Date.now()) / 600}%`; } } }, 200);
  draw();
}
function endShift() { clearInterval(gTimer); if (g && !g.over) { g.over = true; send('shiftend', { score: g.score }); } if (view !== 'game') g = null; }
function game() {
  if (!g || g.over) {
    const open = db.shifts > 0;
    return el('div', { class: 'game' }, el('div', { style: 'margin:auto auto 0', art: `<svg width="190" height="222" viewBox="0 0 120 140" aria-hidden="true">${duck(open ? 'awake' : 'nap')}</svg>` }),
      el('h1', { style: 'font-size:30px' }, g ? `Shift over. You served ${g.score}.` : open ? 'Bored? Take a shift.' : 'The café is on break.'),
      el('p', {}, open ? `Make each drink to match the ticket. You have 60 seconds.${db.best ? ` Your best is ${db.best}.` : ''}` : `Every drink you serve opens one 60-second shift. A drink takes 15 minutes of work.${db.best ? ` Your best is ${db.best}.` : ''}`),
      open ? button(`Start ${g ? 'another' : 'the'} shift`, startShift, 'btn dark') : button('Start a session', () => go('cafe'), 'btn dark'), open && el('p', { class: 'small', style: 'color:var(--ink)' }, `${count(db.shifts, 'shift')} saved up`));
  }
  const k = g.pick;
  const inside = `<rect y="28" width="60" height="60" fill="${TEA[k.tea] || '#fff'}"/>` + (k.milk && k.milk !== 'No milk' ? '<path d="M0 26h60v14q-8 8-15 0t-15 4-15-2-15 0z" fill="#fff" opacity=".75"/>' : '') + (k.top === 'Boba' ? PEARLS : k.top === 'Jelly' ? '<g fill="#F6CF4B"><rect x="17" y="70" width="8" height="8"/><rect x="28" y="72" width="8" height="8"/><rect x="37" y="67" width="8" height="8"/><rect x="24" y="61" width="8" height="8"/></g>' : k.top === 'Foam' ? '<rect y="16" width="60" height="13" fill="#F6E7C8"/>' : '');
  const row = (key) => el('div', { class: 'row' }, MENU[key].map((o) => el('button', { type: 'button', class: 'pick', 'aria-pressed': String(k[key] === o), onclick: () => { k[key] = o; sound('plop'); draw(); wobble($view.querySelector('.making > div:last-child')); } }, o)));
  const serve = () => { const w = g.want, ok = ['tea', 'milk', 'top'].every((x) => k[x] === w[x]); if (ok) { g.score++; g.streak++; g.pick = {}; g.want = ticket(); g.say = g.streak > 2 ? `${g.streak} in a row!` : any(['Perfect.', 'Order up!', 'Next!']); sound('ding'); } else { g.streak = 0; g.say = 'Not quite. Check the ticket.'; sound('nope'); } draw(); (ok ? hop : shake)($view.querySelector(ok ? '.ticket .mini' : '.making')); };
  return el('div', { class: 'game' }, el('div', { class: 'score' }, el('span', { id: 'gt' }, `${Math.ceil((g.ends - Date.now()) / 1000)} seconds`), el('span', {}, `${g.score} served`)),
    el('div', { class: 'time' }, el('i', { id: 'left', style: `width:${(g.ends - Date.now()) / 600}%` })), el('div', { class: 'making' }, el('div', { class: 'ticket' }, el('h2', {}, face(g.want.who, 44), regular(g.want.who).name), el('div', {}, g.want.tea), el('div', {}, g.want.milk), el('div', {}, g.want.top)), el('div', { art: `<svg width="126" height="178" viewBox="0 0 60 84" aria-hidden="true">${cup('gc', inside)}</svg>` })),
    row('tea'), row('milk'), row('top'), el('p', { class: 'task', 'aria-live': 'polite' }, g.say), button('Serve it', serve, 'btn dark push'));
}

// ---------- settings ----------
function settings() {
  const busy = db.s.mode === 'brew' || db.s.mode === 'break';
  const add = el('input', { type: 'text', id: 'add', placeholder: 'pinterest.com' });
  const adding = async (e) => { e.preventDefault(); const r = await send('addsite', { host: add.value }); oops = r.error || ''; db = (await chrome.storage.local.get('db')).db; const kept = r.error ? add.value : ''; draw(); document.getElementById('add').value = kept; };
  return el('div', { class: 'page' }, el('h1', {}, 'Settings'),
    el('label', { for: 'name', style: 'font-weight:500' }, 'Your barista’s name'), el('input', { type: 'text', id: 'name', maxlength: 24, value: db.set.name, onchange: (e) => send('rename', { name: e.target.value }) }),
    el('div', { class: 'site' }, el('b', {}, 'Quacks and other sounds'), el('button', { type: 'button', role: 'switch', class: 'switch', 'aria-checked': String(!!db.set.sound), 'aria-label': 'Sounds', onclick: () => { setSound(!db.set.sound); sound('quack'); send('sound'); } }, el('i'))),
    el('h2', { style: 'font-size:21px;margin-top:10px' }, 'Closed while you work'),
    busy && el('p', { class: 'small' }, 'You can add sites during a session, but not reopen them. Finish or take a break first.'),
    el('div', {}, db.set.sites.map((s) => el('div', { class: 'site' }, el('div', {}, el('b', {}, s.name), s.name === 'YouTube' && el('div', { class: 'small' }, 'Lectures you mark stay open'), s.name === 'Messages' && el('div', { class: 'small' }, 'Google Messages, WhatsApp, Messenger'), s.mine && !busy && button('Remove', () => send('removesite', { name: s.name }), 'link')),
      el('button', { type: 'button', role: 'switch', class: 'switch', 'aria-checked': String(s.on), 'aria-label': `Close ${s.name}`, disabled: busy && s.on, onclick: () => send('toggle', { name: s.name }) }, el('i'))))),
    el('label', { for: 'add', style: 'font-weight:500' }, 'Add another site'), el('form', { class: 'add', onsubmit: adding }, add, el('button', { class: 'btn dark' }, 'Add')), oops && el('p', { class: 'oops', role: 'alert' }, oops),
    el('p', { class: 'small' }, 'Quiet Pond only looks at your tabs during a session. Everything it writes down stays on this laptop.'));
}

// ---------- keep the clock moving ----------
function tick() {
  const s = db.s, c = document.getElementById('clock');
  if (!c) return;
  if (s.mode === 'break') {
    const left = s.breakEnd - Date.now();
    roll(c, clock(Math.max(0, left)));
    if (left <= 0) send('sync');
  } else if (s.mode === 'brew') {
    const ms = core.elapsedMs(s, Date.now());
    roll(c, stopwatch(ms));
    if (ms >= (s.cups.length + 1) * CUP_MS) send('sync');      // a cup just filled
    document.getElementById('fill').setAttribute('y', 82 - 58 * (ms % CUP_MS) / CUP_MS);
  }
}
chrome.storage.onChanged.addListener((ch) => {
  if (!ch.db || !db) return;              // db is empty until the popup has loaded
  const was = db.s.mode, cups = db.s.cups?.length; db = ch.db.newValue;
  const typing = /INPUT|TEXTAREA/.test(document.activeElement?.tagName);
  if (view === 'cafe' && was === db.s.mode && was !== 'done' && cups === db.s.cups?.length) return tick();
  if ((typing && was === db.s.mode) || (view === 'game' && g && !g.over)) return;
  draw(); tick();
  if (view === 'cafe' && db.s.mode === 'brew' && was === 'brew' && cups < db.s.cups.length) { sound('ding'); rain(16); }
  if (view === 'cafe' && db.s.mode === 'done' && was !== 'done' && db.s.end === 'finished') rain();
});
await send('sync');
db = (await chrome.storage.local.get('db')).db;
draw(); tick(); watchMouse();
setInterval(tick, 500);
