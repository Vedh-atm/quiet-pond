// Run with: node --test test/core.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as c from '../core.js';
const M = c.MIN, T = new Date(2026, 11, 29, 14, 0).getTime();
const mid = () => .5;
const run = (db, from, minutes) => { for (let i = 0; i < minutes * 2; i++) c.settle(db, from + (i + 1) * 30000); return from + minutes * M; };
const begin = (at = T, task = 'x') => { const db = c.freshDb(); c.start(db, { task }, at, mid); return db; };

test('the clock counts up until you finish', () => { const db = begin(); const t = run(db, T, 90); assert.equal(db.s.mode, 'brew'); assert.equal(c.elapsedMs(db.s, t + 20000), 90 * M + 20000); c.finish(db, t); assert.equal(db.log[0].ms, 90 * M); assert.equal(db.log[0].end, 'finished'); });
test('every 15 minutes serves a drink and the clock keeps going', () => { const db = begin(); let t = run(db, T, 14); assert.equal(db.s.cups.length, 0); t = run(db, t, 1); assert.deepEqual(db.s.cups, ['miso']); assert.equal(db.shifts, 1); t = run(db, t, 30); assert.equal(db.s.cups.length, 3); c.finish(db, t); assert.equal(db.s.cups.length, 3); assert.equal(c.servedOn(db, c.dayKey(T)), 3); assert.equal(c.receipt(db, c.dayKey(T)).served, 3); });
test('resuming inside 15 minutes keeps your progress, and each break is fresh', () => {
  const db = begin(); let t = run(db, T, 10); c.takeBreak(db, t); t += 14 * M; assert.equal(c.elapsedMs(db.s, t), 10 * M); c.resume(db, t); assert.equal(db.s.mode, 'brew'); assert.equal(db.s.ms, 10 * M);
  t = run(db, t, 5); c.takeBreak(db, t); assert.equal(db.s.breakEnd - t, 15 * M); assert.equal(db.s.breaks, 2); });
test('a break that runs out is logged and cannot be resumed', () => { const db = begin(); const t = run(db, T, 10); c.takeBreak(db, t); c.resume(db, t + 15 * M); assert.equal(db.s.end, 'break'); assert.equal(db.log[0].ms, 10 * M); c.resume(db, t + 16 * M); assert.equal(db.s.mode, 'done'); });
test('a session under 30 seconds is not logged', () => { const db = begin(); c.finish(db, T + 5000); assert.equal(db.log.length, 0); assert.equal(db.s.mode, 'idle'); });
test('sleep does not count, and a session left for hours closes', () => { const db = begin(); const t = run(db, T, 5); c.settle(db, t + 60 * M); assert.equal(db.s.ms, 5 * M); assert.equal(db.s.mode, 'brew'); c.settle(db, t + 600 * M); assert.equal(db.s.mode, 'done'); assert.equal(db.log[0].ms, 5 * M); });
test('sessions from version 1.0 still count', () => { const db = c.freshDb(); db.log.push({ day: '2026-12-29', end: 'served', ms: 1, items: {}, tries: {}, breaks: 0 }, { day: '2026-12-29', end: 'stopped', ms: 1, items: {}, tries: {}, breaks: 0 }); assert.equal(c.servedOn(db, '2026-12-29'), 1); });
test('sites close, including subdomains, but not look-alikes', () => {
  const db = begin(); const n = (u) => c.closedSite(db, u)?.name;
  assert.equal(n('https://www.instagram.com/reels'), 'Instagram'); assert.equal(n('https://old.reddit.com/r/x'), 'Reddit'); assert.equal(n('https://x.com/home'), 'X');
  for (const u of ['https://netflix.com.example.org', 'https://notinstagram.com', 'https://box.com', 'https://fa26.datastructur.es', 'https://music.youtube.com/watch?v=1', 'chrome://newtab']) assert.equal(n(u), undefined, u); });
test('lectures you mark stay open', () => { const db = begin(); const u = 'https://www.youtube.com/watch?v=abc&list=PL1'; assert.ok(c.closedSite(db, u)); db.set.lectures.push(c.lectureId(u)); assert.equal(c.closedSite(db, u), null); assert.ok(c.closedSite(db, 'https://www.youtube.com/watch?v=zzz')); assert.ok(c.closedSite(db, 'https://www.youtube.com/')); });
test('tabs become sensible receipt lines', () => {
  const l = (u, t) => c.describeTab(u, t).label;
  assert.equal(l('https://fa26.datastructur.es/x', 'Lists'), 'CS 61B'); assert.equal(l('https://bcourses.berkeley.edu/1', 'MATH 53-LEC-001: Pages'), 'Math 53'); assert.equal(l('https://docs.google.com/d', 'COMPSCI 61B notes - Google Docs'), 'CS 61B');
  assert.equal(l('https://docs.google.com/d', 'Essay - Google Docs'), 'Google Docs'); assert.equal(c.describeTab('https://docs.google.com/d', '(2) Essay - Google Docs').title, 'Essay'); assert.equal(l('https://vedh-atmakuri.vercel.app/', 'hi'), 'vedh-atmakuri.vercel.app'); assert.equal(l('chrome://newtab', ''), 'Everything else'); });
test('receipt adds up and merges renamed lines', () => {
  const db = begin(); db.s.focus = { label: 'CS 61B', title: 'Lists' }; let t = run(db, T, 15); db.s.focus = { label: 'Google Docs', title: 'Notes' }; t = run(db, t, 10); c.finish(db, t);
  let r = c.receipt(db, c.dayKey(T)); assert.deepEqual(r.lines.map((x) => [x.label, x.ms / M]), [['CS 61B', 15], ['Google Docs', 10]]); assert.equal(r.total, 25 * M);
  db.set.labels['Google Docs'] = 'CS 61B'; r = c.receipt(db, c.dayKey(T)); assert.equal(r.lines.length, 1); assert.equal(r.lines[0].ms, 25 * M); });
test('late nights belong to the day before, and Moon comes after 11', () => { const late = new Date(2026, 11, 30, 1, 0).getTime(); assert.equal(c.dayKey(late), '2026-12-29'); const db = c.freshDb(); db.regulars.miso = 1; assert.equal(c.pickCustomer(db, late, () => .5), 'moon'); db.s.cups = ['miso', 'miso', 'miso']; assert.equal(c.pickCustomer(db, T, mid), 'basil'); assert.equal(c.pickCustomer(db, T, () => 0), 'goose'); });
test('site names are cleaned up', () => { assert.equal(c.cleanHost('https://www.Pinterest.com/foo'), 'pinterest.com'); assert.equal(c.cleanHost('hello there'), ''); assert.equal(c.cleanHost('nope'), ''); });
