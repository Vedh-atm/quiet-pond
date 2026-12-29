// closed.js: the page you see instead of Instagram.
import * as core from './core.js';
import { duck } from './art.js';
import { any, hop, wobble, say, sound, setSound, watchMouse } from './fun.js';

const q = new URLSearchParams(location.search), site = q.get('site') || 'This site';
const to = core.hostOf(q.get('to') || '') ? q.get('to') : '';      // only real web addresses
const send = (type, data = {}) => chrome.runtime.sendMessage({ type, ...data });
const $ = (id) => document.getElementById(id);
let db, shown = '';

function act(text, onclick, dark) { const b = document.createElement('button'); b.className = dark ? 'btn dark' : 'btn'; b.textContent = text; b.onclick = onclick; return b; }
function draw() {
  const s = db.s, working = s.mode === 'brew';
  const n = Math.floor(core.elapsedMs(s, Date.now()) / core.MIN);
  $('p').textContent = working ? `You’re ${n < 1 ? 'just getting started' : n === 1 ? '1 minute in' : n + ' minutes in'} on “${s.task}”. ${db.set.name} is still making the drink.`
    : s.mode === 'break' ? 'You’re on a break. Get back before it runs out, or your session closes.' : 'No session is running, so everything’s open.';
  if (shown === s.mode) return;
  shown = s.mode; setSound(db.set.sound);
  $('h').textContent = working ? `${site} is closed while you work` : `${site} is open`;
  const open = to && act(`Open ${site}`, () => { location.href = to; }, true);
  const lecture = working && core.lectureId(to) && act('This is for class', async () => { await send('lecture', { url: to }); location.href = to; });
  $('acts').replaceChildren(...(working ? [act('Back to work', () => send('backtowork'), true), act('Take a break', () => send('break')), lecture] : [open]).filter(Boolean));
  $('duck').innerHTML = `<svg viewBox="0 0 160 158" role="img" aria-label="${working ? 'A duck holding a closed sign' : 'A duck holding an open sign'}"><g transform="translate(14 0)"><g class="body">${duck(working ? 'awake' : 'happy')}</g></g><g class="sign"><rect x="28" y="94" width="92" height="42" rx="4" fill="#fff" stroke="#2F3A26" stroke-width="2.5"/><text x="74" y="121" text-anchor="middle" font-family="Bricolage" font-weight="700" font-size="18" fill="#2F3A26">${working ? 'Closed' : 'Open'}</text><ellipse cx="28" cy="112" rx="8" ry="11" fill="#F6CF4B"/><ellipse cx="120" cy="112" rx="8" ry="11" fill="#F6CF4B"/></g><rect y="136" width="160" height="22" fill="#4F6B37"/></svg>`;
}
chrome.storage.onChanged.addListener((c) => { if (c.db) { db = c.db.newValue; draw(); } });
// Go ahead, poke him.
const NOPE = ['Nope.', 'Still closed.', 'Nice try.', 'Your drink is almost ready.', 'I’m a duck, not a door.', 'Back to work!'];
let pokes = 0;
$('duck').onclick = () => { const home = $('duck'); hop(home.querySelector('.body')); wobble(home.querySelector('.sign')); sound('quack'); say(home, shown === 'brew' ? NOPE[pokes++ % NOPE.length] : any(['Welcome back.', 'Quack.', 'Enjoy it.']), 0, 0); };
watchMouse();
await send('sync');
db = (await chrome.storage.local.get('db')).db;
draw();
setInterval(draw, 5000);
