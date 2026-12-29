// art.js: every drawing, as simple shapes. Swap your own art in here.
const INK = '#2F3A26';
const body = (c) => `<path d="M12 120C8 84 26 66 50 66S92 84 88 120Z" fill="${c}"/>`;
const eyes = (a = 37, b = 63, y = 40, r = 4) => `<g class="eyes" fill="${INK}"><circle cx="${a}" cy="${y}" r="${r}"/><circle cx="${b}" cy="${y}" r="${r}"/></g>`;
const mouth = `<path d="M50 52q-5 6-9 1M50 52q5 6 9 1" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`;
const smile = (d) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;

export const ANIMALS = {
  miso: { bg: '#9CC5DA', art: body('#F4F1EE') + `<path d="M18 30L20 2 42 16z" fill="#F4F1EE"/><path d="M24 20l1-11 9 7z" fill="#EDB7B2"/><path d="M58 16L80 2l2 28z" fill="#8B7C74"/><ellipse cx="50" cy="40" rx="35" ry="29" fill="#F4F1EE"/><path d="M56 12c16 2 28 14 28.6 27-14 2-28-8-28.6-27z" fill="#8B7C74"/>` + eyes() + '<path d="M46 48h8l-4 4z" fill="#D97F86"/>' + mouth },
  lily: { bg: '#D3E2B4', art: body('#7FA84A') + `<circle cx="28" cy="18" r="14" fill="#7FA84A"/><circle cx="72" cy="18" r="14" fill="#7FA84A"/><ellipse cx="50" cy="42" rx="39" ry="27" fill="#7FA84A"/><circle cx="28" cy="18" r="9" fill="#fff"/><circle cx="72" cy="18" r="9" fill="#fff"/>` + eyes(30, 70, 19, 4.5) + smile('M30 46q20 14 40 0') + '<ellipse cx="22" cy="46" rx="6" ry="3.5" fill="#EDA58E"/><ellipse cx="78" cy="46" rx="6" ry="3.5" fill="#EDA58E"/>' },
  oat: { bg: '#F3CFC0', art: body('#E6CFAE') + '<ellipse cx="35" cy="0" rx="9" ry="26" fill="#E6CFAE"/><ellipse cx="65" cy="0" rx="9" ry="26" fill="#E6CFAE"/><ellipse cx="35" cy="0" rx="4" ry="18" fill="#EDB7A6"/><ellipse cx="65" cy="0" rx="4" ry="18" fill="#EDB7A6"/><ellipse cx="50" cy="42" rx="33" ry="28" fill="#E6CFAE"/>' + eyes() + '<ellipse cx="50" cy="49" rx="4" ry="3" fill="#C9727A"/>' + mouth },
  moon: { bg: '#2F3A26', art: body('#6E6390') + '<path d="M16 34L14 4 38 14zM84 34L86 4 62 14z" fill="#6E6390"/><ellipse cx="50" cy="42" rx="37" ry="32" fill="#6E6390"/><circle cx="35" cy="38" r="15" fill="#F3F0FA"/><circle cx="65" cy="38" r="15" fill="#F3F0FA"/>' + eyes(37, 63, 39, 6.5) + '<path d="M45 48h10l-5 9z" fill="#E9812F"/><path d="M38 92q6 6 12 0q6 6 12 0" fill="none" stroke="#B9A5D6" stroke-width="3" stroke-linecap="round"/>' },
  basil: { bg: '#F6DE8C', art: '<path d="M6 120C4 82 26 70 50 70S96 82 94 120Z" fill="#4F6B37"/><path d="M28 120C26 94 36 84 50 84s24 10 22 36z" fill="#C6D59B"/><ellipse cx="50" cy="44" rx="30" ry="29" fill="#A9C46C"/>' + eyes(38, 62, 42) + smile('M42 54q8 6 16 0') + '<ellipse cx="50" cy="17" rx="13" ry="4" fill="#4F6B37"/>' },
  goose: { bg: '#E9812F', art: '<path d="M8 120C6 92 24 84 50 84S94 92 92 120Z" fill="#fff"/><rect x="38" y="28" width="24" height="70" rx="12" fill="#fff"/><circle cx="50" cy="24" r="22" fill="#fff"/>' + eyes(41, 59, 21, 3.5) + `<path d="M34 14l11 4M66 14l-11 4" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path d="M40 29h20l-10 13z" fill="#F6CF4B"/>` },
};
export const animal = (id, w) => `<svg width="${w}" height="${Math.round(w * 1.12)}" viewBox="-4 -28 108 121" aria-hidden="true">${ANIMALS[id].art}</svg>`;

export function duck(mood = 'awake') {
  const e = { awake: `<g class="eyes" fill="${INK}"><circle cx="47" cy="43" r="4"/><circle cx="73" cy="43" r="4"/></g>`, nap: smile('M42 43q5 5 10 0M68 43q5 5 10 0'), happy: smile('M42 45q5-6 10 0M68 45q5-6 10 0') }[mood];
  return `<path d="M18 140C14 92 34 74 60 74S106 92 102 140Z" fill="#F6CF4B"/><path d="M57 18c-6-6-3-13 4-15-1 5 3 6 5 14z" fill="#F6CF4B"/><circle cx="60" cy="46" r="33" fill="#F6CF4B"/><path d="M39 82h42l7 58H32z" fill="${INK}"/><path d="M60 112c-9-4-10-13-6-18 9 2 12 10 6 18z" fill="#8FAE57"/><ellipse cx="40" cy="55" rx="6" ry="3.5" fill="#F3A978"/><ellipse cx="80" cy="55" rx="6" ry="3.5" fill="#F3A978"/>${e}<ellipse cx="60" cy="54" rx="13" ry="7.5" fill="#E9812F"/><path d="M49 54q11 5 22 0" fill="none" stroke="#A9500F" stroke-width="2" stroke-linecap="round"/>`;
}
export const CUP = 'M8 16H52L46 78Q45 82 41 82H19Q15 82 14 78Z';
export const PEARLS = `<g fill="${INK}"><circle cx="22" cy="76" r="4"/><circle cx="31" cy="77" r="4"/><circle cx="39" cy="75" r="4"/><circle cx="27" cy="69" r="4"/><circle cx="36" cy="68" r="4"/></g>`;
export function cup(id, inside) {
  return `<path d="M34 2L30 40" stroke="#6C4FA3" stroke-width="5" stroke-linecap="round"/><defs><clipPath id="${id}"><path d="${CUP}"/></clipPath></defs><g clip-path="url(#${id})"><rect y="16" width="60" height="70" fill="#fff"/>${inside}</g><path d="${CUP}" fill="none" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M5 16H55" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
}

// The toolbar icon, drawn on a canvas so the cup can fill. p goes from 0 to 1.
export function drawIcon(c, px, p, mood = 'awake', dot = false) {
  const k = px / 64, small = px <= 20;
  c.clearRect(0, 0, px, px);
  c.save(); c.scale(k, k); c.lineJoin = c.lineCap = 'round';
  const circle = (x, y, r, fill) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = fill; c.fill(); };
  circle(32, 20, 18, '#F6CF4B'); c.strokeStyle = INK; c.lineWidth = small ? 4 : 2.6; c.stroke();
  if (mood === 'awake') { circle(25, 17, small ? 4 : 3, INK); circle(39, 17, small ? 4 : 3, INK); }
  else { const up = mood === 'happy' ? -5 : 4; c.beginPath(); for (const x of [21, 35]) { c.moveTo(x, 17); c.quadraticCurveTo(x + 4, 17 + up, x + 8, 17); } c.lineWidth = small ? 4 : 2.6; c.stroke(); }
  const shape = new Path2D('M11 31H53L49 57Q48 62 43 62H21Q16 62 15 57Z');
  c.save(); c.clip(shape); c.fillStyle = '#fff'; c.fillRect(0, 28, 64, 36);
  c.fillStyle = mood === 'nap' ? '#B9A5D6' : '#8FAE57'; c.fillRect(0, 62 - 29 * p, 64, 40);
  for (const [x, y] of small ? [[24, 55], [40, 55]] : [[23, 57], [32, 58], [41, 57], [27.5, 51], [36.5, 51]]) circle(x, y, small ? 4.5 : 3.4, INK);
  c.restore();
  c.lineWidth = small ? 4.5 : 3.2; c.strokeStyle = INK; c.stroke(shape);
  c.beginPath(); c.ellipse(32, 26.5, 8.5, 5, 0, 0, 7); c.fillStyle = '#E9812F'; c.fill();
  if (dot) { circle(53, 11, 11, '#fff'); circle(53, 11, 8.5, '#6C4FA3'); }
  c.restore();
}
