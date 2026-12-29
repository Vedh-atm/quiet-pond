// core.js: all the rules of the café. No Chrome calls in here, so it can be tested with plain Node.
// Every function takes the saved data (db) and the current time (now, in milliseconds).

export const MIN = 60000;
export const BREAK_MS = 15 * MIN;       // every pause gets a fresh 15 minutes
const ASLEEP_MS = 2.5 * MIN;            // a longer silence means the laptop was asleep, so don't count it
const GONE_MS = 180 * MIN;              // away this long means you forgot to finish
export const CUP_MS = 15 * MIN;         // one drink takes 15 minutes of work, and the clock keeps going after it

export const REGULARS = [
  { id: 'miso', name: 'Miso', order: 'Matcha, less ice', hint: 'Serve your first drink' },
  { id: 'lily', name: 'Lily', order: 'Mint milk tea', hint: 'Serve a second drink' },
  { id: 'oat', name: 'Oat', order: 'Oat latte, extra foam', hint: 'Serve three drinks in one day' },
  { id: 'moon', name: 'Moon', order: 'Taro with boba', hint: 'Work after 11 pm' },
  { id: 'basil', name: 'Basil', order: 'Slow drip oolong', hint: 'Reach an hour in one session' },
  { id: 'goose', name: 'The goose', order: 'Refuses to say', hint: 'Rare, about 1 in 40 drinks' },
];

export function freshDb() {
  return {
    s: { mode: 'idle' },                // the current session: idle, brew, break or done
    set: {
      name: 'Chungus',
      sites: [
        { name: 'Instagram', hosts: ['instagram.com'], on: true },
        { name: 'TikTok', hosts: ['tiktok.com'], on: true },
        { name: 'YouTube', hosts: ['youtube.com', 'youtu.be'], on: true },
        { name: 'Discord', hosts: ['discord.com'], on: true },
        { name: 'Messages', hosts: ['messages.google.com', 'web.whatsapp.com', 'messenger.com'], on: true },
        { name: 'X', hosts: ['x.com', 'twitter.com'], on: true },
        { name: 'Reddit', hosts: ['reddit.com'], on: true },
        { name: 'Snapchat', hosts: ['snapchat.com'], on: true },
        { name: 'Facebook', hosts: ['facebook.com'], on: true },
        { name: 'Twitch', hosts: ['twitch.tv'], on: true },
        { name: 'Netflix', hosts: ['netflix.com'], on: true },
      ],
      lectures: [],                     // YouTube video or playlist ids marked as class material
      labels: {},                       // names you changed on a receipt: { "Google Docs": "Essay" }
    },
    log: [],                            // finished sessions, oldest first
    regulars: {},                       // { miso: 3 } means Miso has been served three times
    tips: 0, shifts: 0, best: 0,
  };
}

// ---------- days ----------
// A "day" ends at 4 am, so a late night still counts as the same day.
export function dayKey(ms) {
  const d = new Date(ms - 4 * 60 * MIN);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
// Sessions from version 1.0 had one drink each, so they have no list of cups.
export const drinksOf = (e) => (e.cups ? e.cups.length : e.end === 'served' ? 1 : 0);
export function servedOn(db, key) {
  const live = db.s.began && db.s.cups && dayKey(db.s.began) === key ? db.s.cups.length : 0;
  return live + db.log.filter((e) => e.day === key).reduce((a, e) => a + drinksOf(e), 0);
}

// ---------- sites ----------
export function hostOf(url) {
  try { const u = new URL(url); return /^https?:$/.test(u.protocol) ? u.hostname.replace(/^www\./, '') : ''; } catch { return ''; }
}
export function lectureId(url) {
  const h = hostOf(url);
  if (!/(^|\.)youtube\.com$|^youtu\.be$/.test(h)) return '';
  const u = new URL(url);
  return u.searchParams.get('list') || u.searchParams.get('v') || (h === 'youtu.be' ? u.pathname.slice(1) : '');
}
// Returns the closed site this address belongs to, or null if it may open.
export function closedSite(db, url) {
  const h = hostOf(url);
  if (!h || h === 'music.youtube.com') return null;
  const site = db.set.sites.find((s) => s.on && s.hosts.some((x) => h === x || h.endsWith('.' + x)));
  if (!site) return null;
  const id = lectureId(url);
  if (id && db.set.lectures.includes(id)) return null;
  return site;
}
export function cleanHost(text) {
  const h = hostOf(/^https?:\/\//i.test(text.trim()) ? text.trim() : 'https://' + text.trim());
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(h) ? h.toLowerCase() : '';
}

// ---------- receipt lines ----------
// Turns a tab into a line such as "CS 61B" or "Google Docs".
const SUBJECTS = 'compsci|cs|eecs|data|mathematics|math|stat|physics|phys|chem|bio|econ|english|mbn|engin|info|psych|history';
const COURSE = new RegExp(`\\b(${SUBJECTS})[\\s_-]*([a-z]?\\d{1,3}[a-z]{0,2})\\b`, 'i');
const NICE = { compsci: 'CS', cs: 'CS', eecs: 'EECS', mbn: 'MBN', mathematics: 'Math', phys: 'Physics' };
const PLACES = {
  'docs.google.com': 'Google Docs', 'drive.google.com': 'Google Drive', 'mail.google.com': 'Email', 'calendar.google.com': 'Calendar',
  'colab.research.google.com': 'Colab', 'github.com': 'GitHub', 'bcourses.berkeley.edu': 'bCourses', 'gradescope.com': 'Gradescope',
  'edstem.org': 'Ed', 'claude.ai': 'Claude', 'chatgpt.com': 'ChatGPT', 'overleaf.com': 'Overleaf', 'figma.com': 'Figma',
  'canva.com': 'Canva', 'notion.so': 'Notion', 'youtube.com': 'YouTube lectures',
};
export function describeTab(url, title) {
  const h = hostOf(url);
  if (!h) return { label: 'Everything else', title: '' };
  if (/(^|\.)datastructur\.es$/.test(h)) return { label: 'CS 61B', title: cleanTitle(title) };
  const m = (title || '').match(COURSE);
  if (m) {
    const word = m[1].toLowerCase();
    return { label: `${NICE[word] || word[0].toUpperCase() + word.slice(1)} ${m[2].toUpperCase()}`, title: cleanTitle(title) };
  }
  const place = Object.keys(PLACES).find((k) => h === k || h.endsWith('.' + k));
  return { label: place ? PLACES[place] : h, title: cleanTitle(title) };
}
function cleanTitle(t) {
  return (t || '').replace(/^\(\d+\)\s*/, '').replace(/\s[-–|]\s(Google (Docs|Sheets|Slides|Drive)|YouTube|GitHub|Gmail)$/i, '').trim().slice(0, 80);
}
// Adds up one day's sessions into receipt lines, longest first. Lines under a minute are grouped.
export function receipt(db, key) {
  const entries = db.log.filter((e) => e.day === key);
  const lines = new Map();
  for (const e of entries) for (const [raw, it] of Object.entries(e.items)) {
    const label = db.set.labels[raw] || raw;
    const line = lines.get(label) || { label, ms: 0, titles: {} };
    line.ms += it.ms;
    for (const [t, ms] of Object.entries(it.titles)) line.titles[t] = (line.titles[t] || 0) + ms;
    lines.set(label, line);
  }
  let rest = 0;
  const out = [];
  for (const l of [...lines.values()].sort((a, b) => b.ms - a.ms)) {
    if (l.label === 'Everything else' || l.ms < MIN) { rest += l.ms; continue; }
    const top = Object.entries(l.titles).sort((a, b) => b[1] - a[1]).slice(0, 2).map((x) => x[0]);
    out.push({ label: l.label, ms: l.ms, note: top.join(', ') });
  }
  if (rest >= MIN) out.push({ label: 'Everything else', ms: rest, note: '' });
  const attempts = {};
  for (const e of entries) for (const [n, c] of Object.entries(e.tries)) attempts[n] = (attempts[n] || 0) + c;
  return {
    lines: out, total: entries.reduce((a, e) => a + e.ms, 0), served: entries.reduce((a, e) => a + drinksOf(e), 0),
    breaks: entries.reduce((a, e) => a + e.breaks, 0), attempts: Object.entries(attempts).sort((a, b) => b[1] - a[1]),
  };
}

// ---------- the session ----------
// How long this session has been going, up to this second.
export const elapsedMs = (s, now) => (s.ms || 0) + (s.mode === 'brew' && now - s.seen <= ASLEEP_MS ? Math.max(0, now - s.seen) : 0);

export function pickCustomer(db, now, rnd = Math.random) {
  const has = (id) => !!db.regulars[id];
  const hour = new Date(now).getHours();
  const late = hour >= 23 || hour < 4;
  if (rnd() < 1 / 40) return 'goose';
  if (!has('miso')) return 'miso';
  if (late && !has('moon')) return 'moon';
  if (db.s.cups?.length >= 3 && !has('basil')) return 'basil';  // the fourth cup is served at one hour
  if (!has('oat') && servedOn(db, dayKey(now)) >= 2) return 'oat';
  if (!has('lily')) return 'lily';
  const pool = ['miso', 'lily', has('oat') && 'oat', has('basil') && 'basil', late && 'moon'].filter(Boolean);
  return pool[Math.floor(rnd() * pool.length)];
}

export function start(db, { task }, now, rnd) {
  if (db.s.mode === 'brew' || db.s.mode === 'break') return;
  db.s = {
    mode: 'brew', task: String(task || '').trim().slice(0, 120) || 'Something small', ms: 0, began: now, seen: now,
    breaks: 0, items: {}, tries: {}, cups: [], met: [], focus: { label: 'Everything else', title: '' },
  };
  db.s.who = pickCustomer(db, now, rnd);
}

// Counts the time since we last looked, and gives it to the tab that was open.
export function accrue(db, now, rnd) {
  const s = db.s;
  if (s.mode !== 'brew') return;
  let d = Math.max(0, now - s.seen);
  if (d > ASLEEP_MS) d = 0;
  s.ms += d;
  s.seen = now;
  if (d > 0) {
    const it = (s.items[s.focus.label] ||= { ms: 0, titles: {} });
    it.ms += d;
    if (s.focus.title && (it.titles[s.focus.title] || Object.keys(it.titles).length < 20)) it.titles[s.focus.title] = (it.titles[s.focus.title] || 0) + d;
  }
  while (s.ms >= (s.cups.length + 1) * CUP_MS) serve(db, now, rnd);
}
// A cup is full: the customer gets it and the next one starts.
function serve(db, now, rnd) {
  const s = db.s;
  if (!db.regulars[s.who]) s.met.push(s.who);
  db.regulars[s.who] = (db.regulars[s.who] || 0) + 1;
  s.cups.push(s.who);
  db.tips += 2;
  db.shifts += 1;
  s.who = pickCustomer(db, now, rnd);
}

// Moves the session forward, and closes it if a break ran out or it was left open for hours.
export function settle(db, now) {
  const s = db.s;
  if (s.mode === 'brew' && now - s.seen > GONE_MS) return close(db, 'finished');
  accrue(db, now);
  if (s.mode === 'break' && now >= s.breakEnd) close(db, 'break');
}

export function takeBreak(db, now) {
  settle(db, now);
  if (db.s.mode !== 'brew') return;
  Object.assign(db.s, { mode: 'break', breakEnd: now + BREAK_MS, breaks: db.s.breaks + 1 });
}
export function resume(db, now) {
  settle(db, now);                      // too late? then this closes the session instead
  if (db.s.mode !== 'break') return;
  db.s.mode = 'brew';
  db.s.seen = now;
  delete db.s.breakEnd;
}
export function finish(db, now) {
  settle(db, now);
  if (db.s.mode === 'brew' || db.s.mode === 'break') close(db, 'finished');
}

// end is 'finished' or 'break' (the break ran out)
function close(db, end) {
  const s = db.s;
  if (s.ms < 30000) { db.s = { mode: 'idle' }; return; }   // barely started: nothing to log
  const id = `${s.began}`;
  db.log.push({ id, day: dayKey(s.began), at: s.began, task: s.task, note: '', ms: s.ms, end, breaks: s.breaks, items: s.items, tries: s.tries, cups: s.cups, who: s.cups.at(-1) || s.who });
  db.s = { mode: 'done', end, id, task: s.task, ms: s.ms, cups: s.cups, met: s.met, who: s.cups.at(-1) || s.who };
}
