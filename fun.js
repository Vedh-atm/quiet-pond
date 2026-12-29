// fun.js: the playful bits. Bubbles, wandering eyes, falling boba and quacks.
export const calm = matchMedia('(prefers-reduced-motion: reduce)');
export const any = (list) => list[Math.floor(Math.random() * list.length)];

export const LINES = {
  idle: ['Quack.', 'What are we making?', 'The pond is open.', 'Ready when you are.'],
  brew: ['I brew, you work.', 'Quack. Focus.', 'Smells good, right?', 'Doing great.'],
  break: ['Zzz.', 'Five more minutes.', 'Shh. Break time.'],
  done: ['Good shift.', 'Look at you.', 'Tips are nice too.'],
  poked: ['Hey!', 'That tickles.', 'I’m on the clock.', 'QUACK.'],
  miso: ['Is it ready yet?', 'I could nap here.', 'Less ice, please.'],
  lily: ['Ribbit. I mean, hi.', 'Mint makes me jump.', 'Nice pond.'],
  oat: ['Extra, extra foam?', 'I hopped right over.', 'You’ve got this.'],
  moon: ['You’re up late too?', 'Whoo’s working? You are.', 'Quiet tonight.'],
  basil: ['No rush.', 'Slow is fine.', 'I’ve got all day.'],
  goose: ['Honk.', 'No.', 'I saw that.'],
  mystery: ['...', 'You don’t know me yet.', 'Finish up and find out.'],
};

// Plays a short animation, unless the person asked their computer for less motion.
export const move = (node, frames, ms = 400, more = {}) => (node && !calm.matches ? node.animate(frames, { duration: ms, easing: 'cubic-bezier(.3,1.5,.5,1)', ...more }) : null);
export const hop = (n) => move(n, [{ transform: 'none' }, { transform: 'scale(1.1,.86)' }, { transform: 'translateY(-14px) scale(.94,1.08)' }, { transform: 'none' }], 480);
export const wobble = (n) => move(n, [-7, 6, -4, 2, 0].map((d) => ({ transform: `rotate(${d}deg)` })), 520, { easing: 'ease-out' });
export const shake = (n) => move(n, [0, -9, 8, -5, 3, 0].map((x) => ({ transform: `translateX(${x}px)` })), 340, { easing: 'ease-out' });
export const pop = (n, delay = 0) => move(n, [{ transform: 'scale(0)' }, { transform: 'scale(1)' }], 380, { delay, fill: 'backwards' });

export function say(home, text, left, top) {
  home.querySelector('.bubble')?.remove();
  const b = document.createElement('div');
  b.className = 'bubble'; b.textContent = text; b.setAttribute('role', 'status');
  b.style.left = `${left}px`; b.style.top = `${top}px`;
  home.append(b); pop(b);
  setTimeout(() => b.remove(), 2200);
}

// Everyone's eyes follow the mouse a little.
export function watchMouse() {
  addEventListener('pointermove', (e) => {
    if (calm.matches) return;
    for (const eyes of document.querySelectorAll('.eyes')) {
      const r = eyes.getBoundingClientRect(), x = e.clientX - r.x - r.width / 2, y = e.clientY - r.y - r.height / 2, d = Math.hypot(x, y) || 1, k = Math.min(1, d / 90) * 2.6;
      eyes.style.translate = `${(x / d) * k}px ${(y / d) * k}px`;
    }
  });
}

export function rain(n = 28) {
  if (calm.matches) return;
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i'), size = 9 + Math.random() * 9;
    p.className = 'drop';
    p.style.cssText = `left:${Math.random() * 100}%;width:${size}px;height:${size}px;background:${any(['#2F3A26', '#8FAE57', '#6C4FA3', '#F6CF4B', '#E9812F'])}`;
    document.body.append(p);
    p.animate([{ transform: 'translateY(-30px)' }, { transform: `translate(${Math.random() * 80 - 40}px, ${innerHeight + 30}px)` }], { duration: 900 + Math.random() * 900, delay: Math.random() * 350, easing: 'cubic-bezier(.4,0,.9,.7)', fill: 'backwards' }).onfinish = () => p.remove();
  }
}

// Small sounds made on the spot, so there are no audio files. Off until you turn them on in Settings.
let audio, on = false;
export const setSound = (v) => { on = !!v; };
function tone(type, from, to, len, vol, wait = 0) {
  audio ||= new AudioContext();
  const t = audio.currentTime + wait, o = audio.createOscillator(), g = audio.createGain(), f = audio.createBiquadFilter();
  o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  f.type = 'bandpass'; f.frequency.value = type === 'sawtooth' ? 1100 : 900; f.Q.value = type === 'sawtooth' ? 3 : .5;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(f).connect(g).connect(audio.destination); o.start(t); o.stop(t + len + 0.02);
}
export function sound(name) {
  if (!on) return;
  if (name === 'quack') { tone('sawtooth', 420, 250, .16, .5); tone('sawtooth', 390, 220, .2, .45, .19); }
  if (name === 'plop') tone('sine', 520, 180, .12, .3);
  if (name === 'ding') { tone('sine', 880, 870, .3, .25); tone('sine', 1320, 1310, .45, .22, .12); }
  if (name === 'nope') tone('sine', 200, 130, .2, .3);
}
