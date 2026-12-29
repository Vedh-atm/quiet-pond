// sw.js: runs in the background. Watches tabs, closes distracting ones, keeps time, draws the icon.
import * as core from './core.js';
import { drawIcon } from './art.js';

// ---------- saved data ----------
// Changes go through one queue, so two tab events can't overwrite each other.
let queue = Promise.resolve();
function update(fn) {
  const job = queue.then(async () => {
    const db = await load();
    const out = await fn(db);
    await chrome.storage.local.set({ db });
    await show(db);
    return out;
  });
  queue = job.catch((e) => console.error('Quiet Pond:', e));
  return job;
}
async function load() {
  const { db } = await chrome.storage.local.get('db');
  const f = core.freshDb();
  if (!db) return f;
  const out = { ...f, ...db, set: { ...f.set, ...db.set } };
  if (out.s.mode !== 'idle' && !out.s.cups) out.s = out.s.mode === 'done' ? { mode: 'idle' } : { ...out.s, cups: [], met: [] };   // from version 1.0
  return out;
}

// ---------- icon, alarms and messages ----------
let lastIcon = '';
async function show(db) {
  const s = db.s, now = Date.now();
  const p = s.mode === 'brew' || s.mode === 'break' ? (s.ms % core.CUP_MS) / core.CUP_MS : s.mode === 'done' && s.cups.length ? 1 : 0;
  const mood = s.mode === 'break' ? 'nap' : p === 1 ? 'happy' : 'awake';
  const dot = mood === 'happy';
  const key = `${Math.round(p * 40)}${mood}`;
  if (key !== lastIcon) {
    lastIcon = key;
    const imageData = {};
    for (const px of [16, 32]) { const c = new OffscreenCanvas(px, px).getContext('2d'); drawIcon(c, px, p, mood, dot); imageData[px] = c.getImageData(0, 0, px, px); }
    await chrome.action.setIcon({ imageData });
  }
  const mins = (ms) => Math.max(1, Math.ceil(ms / core.MIN)) + ' min';
  await chrome.action.setTitle({ title: s.mode === 'brew' ? `${Math.floor(s.ms / core.MIN)} min on ${s.task}` : s.mode === 'break' ? `On break, ${mins(s.breakEnd - now)} left` : 'Quiet Pond' });

  if (s.mode === 'brew') {
    if (!(await chrome.alarms.get('tick'))) chrome.alarms.create('tick', { periodInMinutes: 0.5 });
    const LONG = 120 * core.MIN;         // a gentle check every two hours, in case you forgot to finish
    chrome.alarms.create('long', { when: now + LONG - (s.ms % LONG) });
    chrome.alarms.clear('warn'); chrome.alarms.clear('breakend');
  } else if (s.mode === 'break') {
    chrome.alarms.clear('tick'); chrome.alarms.clear('long');
    chrome.alarms.create('breakend', { when: s.breakEnd + 50 });
    if (s.breakEnd - now > 2 * core.MIN) chrome.alarms.create('warn', { when: s.breakEnd - 2 * core.MIN });
  } else await chrome.alarms.clearAll();
}
function tell(title, message) {
  chrome.notifications.create({ type: 'basic', iconUrl: 'icons/128.png', title, message });
}
// Moves time forward, and says so when a break runs out.
function settle(db) {
  const before = db.s.mode;
  core.settle(db, Date.now());
  if (before === 'break' && db.s.mode === 'done') tell('Break ran out', `“${db.s.task}” was logged and closed.`);
}

// ---------- tabs ----------
const recent = new Map();               // stops one visit from being counted twice
async function shut(db, tab, url, visit = true) {
  const site = core.closedSite(db, url);
  if (!site) return false;
  if (visit && Date.now() - (recent.get(tab.id) || 0) > 1500) db.s.tries[site.name] = (db.s.tries[site.name] || 0) + 1;
  recent.set(tab.id, Date.now());
  const q = new URLSearchParams({ site: site.name, to: url });
  await chrome.tabs.update(tab.id, { url: chrome.runtime.getURL('closed.html') + '?' + q }).catch(() => {});
  return true;
}
// Notes which tab you're looking at, so its time goes on the right receipt line.
async function look(db) {
  const s = db.s;
  if (s.mode !== 'brew') return;
  const win = await chrome.windows.getLastFocused().catch(() => null);
  if (!win || !win.focused) { s.focus = { label: 'Away from Chrome', title: '' }; return; }
  const [tab] = await chrome.tabs.query({ active: true, windowId: win.id });
  if (!tab || tab.incognito || (await shut(db, tab, tab.url || ''))) { s.focus = { label: 'Everything else', title: '' }; return; }
  s.focus = core.describeTab(tab.url || '', tab.title);
  if (core.hostOf(tab.url || '')) s.workTab = tab.id;
}
async function sweep(db) {               // close whatever is on screen when work starts
  for (const tab of await chrome.tabs.query({ active: true })) if (!tab.incognito) await shut(db, tab, tab.url || '', false);
}
async function tabEvent(tab, url) {
  const db = await load();
  if (db.s.mode !== 'brew') return;     // nothing is watched outside a session
  await update(async (d) => {
    settle(d);
    if (d.s.mode !== 'brew') return;
    if (tab && url && !tab.incognito) await shut(d, tab, url);
    await look(d);
  });
}
chrome.tabs.onActivated.addListener(() => tabEvent());
chrome.tabs.onUpdated.addListener((id, info, tab) => { if (info.url || info.title) tabEvent(tab, info.url); });
chrome.windows.onFocusChanged.addListener(() => tabEvent());

chrome.alarms.onAlarm.addListener((a) => {
  if (a.name === 'warn') return load().then((db) => { if (db.s.mode === 'break') tell('Two minutes left on your break', 'Head back before it runs out, or this session closes.'); });
  update(async (db) => {
    settle(db);
    if (a.name === 'long' && db.s.mode === 'brew') tell('Still working?', `You’re ${Math.round(db.s.ms / core.MIN / 60)} hours into “${db.s.task}”. Finish the session if you’ve stopped.`);
    await look(db);
  });
});
chrome.runtime.onInstalled.addListener(() => update(settle));
chrome.runtime.onStartup.addListener(() => update(settle));

// ---------- buttons in the popup and on the closed page ----------
const busy = (db) => db.s.mode === 'brew' || db.s.mode === 'break';
const entry = (db, id) => db.log.find((e) => e.id === id);
const actions = {
  sync: settle,
  start: async (db, m) => { core.start(db, m, Date.now()); await sweep(db); await look(db); },
  break: (db) => core.takeBreak(db, Date.now()),
  resume: async (db) => { core.resume(db, Date.now()); if (db.s.mode === 'brew') { await sweep(db); await look(db); } },
  finish: (db) => core.finish(db, Date.now()),
  next: (db) => { if (db.s.mode === 'done') db.s = { mode: 'idle' }; },
  edit: (db, m) => { const e = entry(db, m.id); if (e) { if (m.task?.trim()) e.task = m.task.trim().slice(0, 120); if (typeof m.note === 'string') e.note = m.note.slice(0, 500); } },
  erase: (db, m) => { db.log = db.log.filter((e) => e.id !== m.id); },
  relabel: (db, m) => {                 // renaming a line also renames that site from now on
    const to = String(m.to || '').trim().slice(0, 60); if (!to || to === m.from) return;
    for (const k in db.set.labels) if (db.set.labels[k] === m.from) db.set.labels[k] = to;
    db.set.labels[m.from] = to;
  },
  dropline: (db, m) => { for (const e of db.log) if (e.day === m.day) for (const k of Object.keys(e.items)) if ((db.set.labels[k] || k) === m.label) delete e.items[k]; },
  unbox: (db) => { db.s.opened = (db.s.opened || 0) + 1; },
  sound: (db) => { db.set.sound = !db.set.sound; },
  rename: (db, m) => { db.set.name = String(m.name || '').trim().slice(0, 24) || 'Chungus'; },
  toggle: (db, m) => { const s = db.set.sites.find((x) => x.name === m.name); if (s && !(busy(db) && s.on)) s.on = !s.on; },
  addsite: (db, m) => {
    const h = core.cleanHost(String(m.host || '')); if (!h) return { error: 'That doesn’t look like a website. Try something like pinterest.com.' };
    if (db.set.sites.some((s) => s.hosts.includes(h))) return { error: 'That one is already on the list.' };
    db.set.sites.push({ name: h, hosts: [h], on: true, mine: true });
  },
  removesite: (db, m) => { if (!busy(db)) db.set.sites = db.set.sites.filter((s) => !(s.mine && s.name === m.name)); },
  lecture: (db, m) => { const id = core.lectureId(m.url); if (id && !db.set.lectures.includes(id)) db.set.lectures.push(id); },
  shiftstart: (db) => { if (db.shifts < 1) return { error: 'Serve a drink first.' }; db.shifts -= 1; },
  shiftend: (db, m) => { const n = Math.max(0, Math.min(200, m.score | 0)); db.best = Math.max(db.best, n); db.tips += n; },
  backtowork: async (db, m, sender) => {
    const t = db.s.workTab && (await chrome.tabs.get(db.s.workTab).catch(() => null));
    if (t && t.id !== sender.tab?.id) { await chrome.tabs.update(t.id, { active: true }); await chrome.windows.update(t.windowId, { focused: true }); }
    else await chrome.tabs.create({});
    if (sender.tab) await chrome.tabs.remove(sender.tab.id).catch(() => {});
  },
};
chrome.runtime.onMessage.addListener((m, sender, reply) => {
  const act = Object.hasOwn(actions, m?.type) && actions[m.type];
  if (!act) return;
  update(async (db) => { settle(db); return act(db, m, sender); }).then((r) => reply(r || {}), (e) => reply({ error: String(e) }));
  return true;                          // the reply comes later
});
