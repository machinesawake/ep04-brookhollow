// Brookhollow web replay: drawing kit, copied from moments.html (the Ep04 look). Needs robot_kit.js first.
const C = document.getElementById('bh-canvas'), X = C.getContext('2d'), W = 1920, H = 1080;
const BLUE_A = '#2a3fa8', BLUE_B = '#101a5c', EDGE = '#f4f4f4', OUT = '#0b0f2e', GOLD = '#ffd75e', PALE = '#9fb0ff', RED = '#ff4d6d', INK = '#1A2630';
const PS = px => `${px}px PS2`, PX = (px, w = 400) => `${Math.round(px * 1.38)}px VT`;   // v4: dialogue/body font VT323, sized up to match
{ // VT323's curly quotes sit high: draw straight ' and " instead
  const SQ = s => typeof s === 'string' ? s.replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"') : s;
  const P = CanvasRenderingContext2D.prototype;
  for (const k of ['fillText', 'strokeText', 'measureText']) { const o = P[k]; P[k] = function (t, ...r) { return o.call(this, this.font.includes(' VT') ? SQ(t) : t, ...r); }; } }
const IMG = {}, RUN = {};
const load = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lin = (t, a, b) => clamp((t - a) / (b - a));
const ease = x => x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
const easeOut = x => 1 - Math.pow(1 - x, 3);
const back = x => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const mix = (a, b, k) => a + (b - a) * k;
let ANIM = null, BODY_TINT = ROBOT_BASE, ACC_OF = {};
const hash = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

// ---------- drawing helpers (same RPG look as cutscene.html / section_select_bet.html)
function rr(x, y, w, h, r) { X.beginPath(); X.moveTo(x + r, y); X.arcTo(x + w, y, x + w, y + h, r); X.arcTo(x + w, y + h, x, y + h, r); X.arcTo(x, y + h, x, y, r); X.arcTo(x, y, x + w, y, r); X.closePath(); }
function wrap(text, maxW) { const ws = text.split(' '), out = []; let l = '';
  for (const w of ws) { const t = l ? l + ' ' + w : w; if (X.measureText(t).width > maxW && l) { out.push(l); l = w; } else l = t; } out.push(l); return out; }
function txt(s, x, y, col = '#fff', sh = 3) { X.fillStyle = OUT; X.fillText(s, x + sh, y + sh); X.fillStyle = col; X.fillText(s, x, y); }
function win(x, y, w, h) {
  X.fillStyle = OUT; rr(x - 4, y - 4, w + 8, h + 8, 18); X.fill();
  X.fillStyle = EDGE; rr(x, y, w, h, 14); X.fill();
  const g = X.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, BLUE_A); g.addColorStop(1, BLUE_B);
  X.fillStyle = g; rr(x + 6, y + 6, w - 12, h - 12, 9); X.fill();
  X.strokeStyle = OUT; X.lineWidth = 3; rr(x + 7.5, y + 7.5, w - 15, h - 15, 8); X.stroke();
}
function openWin(x, y, w, h, k) {
  if (k <= 0) return false;
  X.save(); X.globalAlpha = Math.min(1, k * 1.4);
  const s = mix(.25, 1, ease(k)); X.translate(0, y + h / 2); X.scale(1, s); X.translate(0, -(y + h / 2));
  win(x, y, w, h); return true;
}
const HEART = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'];
// v8: why a heart was lost: red pill "NO SLEEP -1 <heart>" / "HUNGRY -1 <heart>" rising over the head (k 0..1)
function heartPop(label, wx, wy, k) {
  if (k <= 0 || k >= 1) return; const [sx, sy] = toScreen(wx, wy);
  X.save(); X.globalAlpha = Math.min(1, k * 6) * (1 - lin(k, .8, 1)); const s = back(clamp(k * 5));
  X.translate(sx, sy - 110 - 26 * easeOut(clamp(k * 2))); X.scale(s, s);
  X.font = PS(22); const txt1 = label + ' -1', w = X.measureText(txt1).width + 70;
  X.fillStyle = OUT; rr(-w / 2 + 4, -28 + 4, w, 46, 10); X.fill(); X.fillStyle = '#7a0f22'; rr(-w / 2, -28, w, 46, 10); X.fill();
  X.strokeStyle = '#ff8fa3'; X.lineWidth = 3; rr(-w / 2, -28, w, 46, 10); X.stroke();
  X.textAlign = 'left'; X.fillStyle = '#fff'; X.fillText(txt1, -w / 2 + 16, 6); pheart(w / 2 - 44, -14, 4, true); X.restore();
}
function pheart(x, y, p, on) {
  for (const [col, dx] of [[OUT, Math.max(1, p / 2)], [on ? RED : '#5e6aa8', 0]]) { X.fillStyle = col;
    HEART.forEach((row, j) => [...row].forEach((c, i) => { if (c === 'X') X.fillRect(x + i * p + dx, y + j * p + dx, p, p); })); }
}
function cursorTri(x, y, s = 22) {
  for (const [col, d] of [[OUT, 3], ['#fff', 0]]) { X.fillStyle = col; X.beginPath(); X.moveTo(x + d, y - s / 2 + d); X.lineTo(x + s * .85 + d, y + d); X.lineTo(x + d, y + s / 2 + d); X.closePath(); X.fill(); }
}
function more(x, y, t) {
  t = ANIM ?? t; if (Math.floor(t * 2.5) % 2) return;
  for (const [col, d] of [[OUT, 3], ['#fff', 0]]) { X.fillStyle = col; X.beginPath(); X.moveTo(x - 11 + d, y - 9 + d); X.lineTo(x + 11 + d, y - 9 + d); X.lineTo(x + d, y + 6 + d); X.closePath(); X.fill(); }
}
function bread(x, y, s = 1, a = 1, rot = 0) {
  X.save(); X.translate(x, y); X.rotate(rot); X.scale(s, s); X.globalAlpha *= a;
  X.fillStyle = '#E0A458'; X.strokeStyle = '#6B3E12'; X.lineWidth = 3; X.beginPath(); X.ellipse(0, 0, 16, 11, 0, 0, 7); X.fill(); X.stroke();
  X.beginPath(); for (const d of [-6, 0, 6]) { X.moveTo(d - 3, -6); X.lineTo(d + 3, 4); } X.stroke(); X.restore();
}
function glow(x, y, r, col, a) {
  if (a <= 0) return;
  const g = X.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col.replace('A', a)); g.addColorStop(1, col.replace('A', 0));
  X.fillStyle = g; X.fillRect(x - r, y - r, r * 2, r * 2);
}
const typed = (s, k) => s.slice(0, Math.floor(s.length * clamp(k)));

// ---------- the pixel robot (party-select design) with a real walk cycle
const BODY = ['......L......', '......a......', '..HHHHHHHHH..', '.HHHHHHHHHHH.', '.HSSSSSSSSSH.', '.HSEESSSEESH.', '.HSEESSSEESH.', '.HSSSSSSSSSH.',
  '.HHHHHHHHHHH.', '....NNNNN....', '..BBBBBBBBB..', 'AABBBCCCBBBAA', 'AABBBCCCBBBAA', '..BBBBBBBBB..'];
// legs: [rows for left leg], [rows for right leg] (13 wide grid, two rows)
const LEG_L = ['...FF........', '..FFF........'], LEG_R = ['........FF...', '........FFF..'];
const EYES_SAD = { 5: '.HSSSSSSSSSH.', 6: '.HSEESSSEESH.' };   // eyes drop one row when sad
function bot(x, y, p, t, o = {}) {
  const { chest = RED, walk = 0, face = 1, grey = 0, tip = 0, sad = false, a = 1, sleep = false, seed = 0 } = o;
  if (a <= 0) return;
  const ta = ANIM ?? t, acc = o.acc !== undefined ? o.acc : ACC_OF[chest], tint = o.tint || BODY_TINT;
  const blink = ((ta + seed) % 3.1) > 2.95 || sleep;
  const ant = Math.floor((ta + seed) * 1.6) % 2 === 0;
  const ph = walk ? (t * 7.5 + seed) % 2 : 0, step = walk ? Math.floor(ph) : -1;   // two-frame step
  const bob = walk ? (step ? -p : 0) : (Math.floor((ta + seed) * 1.5) % 2 ? -p * .5 : 0);
  const gc = c => grey ? greyish(c, grey) : c;
  const col = { L: ant && !sleep ? GOLD : '#7a6630', a: '#8890b0', H: tint, S: OUT, E: blink ? OUT : (sad ? '#9fd4ff' : '#7dffb0'),
    N: '#6b7396', B: tint, C: chest, A: '#8890b0', F: '#6b7396' };
  const w = 13 * p, h = 16 * p;
  X.save(); X.globalAlpha *= a; X.translate(x, y);
  X.fillStyle = 'rgba(0,0,0,.4)'; X.beginPath(); X.ellipse(0, 0, w * .42 + tip * w * .3, p * 1.4, 0, 0, 7); X.fill();
  X.rotate(-tip * Math.PI / 2 * face); X.scale(face, 1);
  const x0 = -w / 2, y0 = -h;
  const rows = BODY.map((r, j) => (sad && EYES_SAD[j]) ? EYES_SAD[j] : r);
  if (sad) rows[7] = '.HSEESSSEESH.';
  const cell = (c, i, j, dy) => { if (c === '.') return; X.fillStyle = gc(col[c]); X.fillRect(x0 + i * p, y0 + j * p + dy, p + .5, p + .5); };
  // outline pass then colour pass
  for (const pass of [0, 1]) {
    const off = pass ? 0 : p / 2;
    X.save(); X.translate(off, off);
    rows.forEach((row, j) => [...row].forEach((c, i) => { if (c === '.') return; if (!pass) { X.fillStyle = OUT; X.fillRect(x0 + i * p, y0 + j * p + bob, p + .5, p + .5); } else cell(c, i, j, bob); }));
    [[LEG_L, step === 0 ? -p : 0], [LEG_R, step === 1 ? -p : 0]].forEach(([leg, dy]) => leg.forEach((row, jj) => [...row].forEach((c, i) => {
      if (c === '.') return; const j = 14 + jj; if (!pass) { X.fillStyle = OUT; X.fillRect(x0 + i * p, y0 + j * p + dy, p + .5, p + .5); } else cell(c, i, j, dy); })));
    if (acc) accessory(acc, (i, j, c) => { X.fillStyle = pass ? (grey ? greyish(c, grey) : c) : OUT; X.fillRect(x0 + i * p, y0 + j * p + (j < 14 ? bob : 0), p + .5, p + .5); });
    X.restore();
  }
  X.restore();
}
function greyish(hex, k) {
  const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255, l = (r * .3 + g * .59 + b * .11) * .75;
  return `rgb(${mix(r, l, k) | 0},${mix(g, l, k) | 0},${mix(b, l, k) | 0})`;
}

// ---------- world (map space 1920x1080; camera maps it to the screen)
let CAM = { x: W / 2, y: H / 2, z: 1 };
const toScreen = (wx, wy) => [(wx - CAM.x) * CAM.z + W / 2, (wy - CAM.y) * CAM.z + H / 2];
function camAt(keys, L) {   // keys: [[t, x, y, z]], eased between keys
  let k0 = keys[0], k1 = keys[keys.length - 1];
  for (let i = 0; i < keys.length - 1; i++) if (L >= keys[i][0] && L <= keys[i + 1][0]) { k0 = keys[i]; k1 = keys[i + 1]; break; }
  if (L < keys[0][0]) k1 = k0; if (L > keys[keys.length - 1][0]) k0 = k1;
  const e = k1[0] > k0[0] ? ease(lin(L, k0[0], k1[0])) : 1;
  const z = mix(k0[3], k1[3], e), hw = W / 2 / z, hh = H / 2 / z;   // never show past the map edge
  return { x: clamp(mix(k0[1], k1[1], e), hw, W - hw), y: clamp(mix(k0[2], k1[2], e), hh, H - hh), z };
}
function path(keys, L) {   // keys: [[t, x, y]] -> {x, y, walk, face}
  let i = 0; while (i < keys.length - 1 && L > keys[i + 1][0]) i++;
  const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)];
  if (L <= keys[0][0]) return { x: keys[0][1], y: keys[0][2], walk: 0, face: 1 };
  if (L >= keys[keys.length - 1][0]) { const z = keys[keys.length - 1]; return { x: z[1], y: z[2], walk: 0, face: keys.length > 1 ? Math.sign(z[1] - keys[keys.length - 2][1]) || 1 : 1 }; }
  const k = lin(L, a[0], b[0]), moving = (a[1] !== b[1] || a[2] !== b[2]);
  return { x: mix(a[1], b[1], k), y: mix(a[2], b[2], k), walk: moving ? 1 : 0, face: moving ? (Math.sign(b[1] - a[1]) || 1) : 1 };
}
// light: 0 = day, 1 = night. Blends the two painted maps and adds the night layer.
function world(light, t) {
  X.save(); X.translate(W / 2, H / 2); X.scale(CAM.z, CAM.z); X.translate(-CAM.x, -CAM.y);
  if (light < 1 && IMG.day) X.drawImage(IMG.day, 0, 0, W, H);
  if (light > 0 && IMG.night) { X.globalAlpha = light; X.filter = 'saturate(0.7) brightness(0.92)'; X.drawImage(IMG.night, 0, 0, W, H); X.filter = 'none'; X.globalAlpha = 1; }
  X.restore();
}
function worldPass(fn) { X.save(); X.translate(W / 2, H / 2); X.scale(CAM.z, CAM.z); X.translate(-CAM.x, -CAM.y); fn(); X.restore(); }
function nightFx(light, t) {   // window glows + fireflies, in world space, additive
  if (light <= 0) return; t = ANIM ?? t;
  worldPass(() => {
    X.globalCompositeOperation = 'lighter';
    for (const k of ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'h7', 'h8']) { const [x, y] = PLACE(k);
      glow(x + 6, y - 34, 70, 'rgba(255,190,110,A)', .16 * light * (.85 + .15 * Math.sin(t * 2 + x))); }
    for (let i = 0; i < 26; i++) { const fx = hash(i) * W, fy = hash(i + 50) * H, dx = Math.sin(t * .7 + i) * 18, dy = Math.cos(t * .5 + i * 1.3) * 12;
      const tw = .5 + .5 * Math.sin(t * 3 + i * 2.1); glow(fx + dx, fy + dy, 9, 'rgba(220,255,150,A)', .55 * tw * light); }
    X.globalCompositeOperation = 'source-over';
  });
}
function grade(light) {   // screen-space colour grade + vignette
  if (light > 0) { X.fillStyle = `rgba(10,20,70,${.28 * light})`; X.fillRect(0, 0, W, H); }
  const v = X.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, H * .95);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(0,0,0,${.45 + .35 * light})`); X.fillStyle = v; X.fillRect(0, 0, W, H);
}
function letterbox(k) { if (k <= 0) return; const h = 84 * ease(k); X.fillStyle = '#000'; X.fillRect(0, 0, W, h); X.fillRect(0, H - h, W, h); }
// ---------- in-world UI (drawn in screen space at an actor's screen position so text stays crisp)
function nameTag(name, hp, food, wx, wy, a, opts = {}) {
  if (a <= 0) return; const [sx, sy] = toScreen(wx, wy);
  X.save(); X.globalAlpha *= a; X.font = PX(26, 700); const nw = X.measureText(name).width;
  const showFood = food !== null && food !== undefined, w = nw + 24 + 3 * 22 + (showFood ? 70 : 0), x = sx - w / 2, y = sy + 14;
  X.fillStyle = OUT; rr(x - 2, y - 2, w + 4, 40, 9); X.fill(); X.fillStyle = EDGE; rr(x, y, w, 36, 8); X.fill();
  X.fillStyle = BLUE_B; rr(x + 3, y + 3, w - 6, 30, 6); X.fill();
  txt(name, x + 12, y + 27, '#fff', 2);
  let hx = x + 18 + nw; for (let i = 0; i < 3; i++) { pheart(hx, y + 10, 2.6, i < hp); hx += 22; }
  if (showFood) { bread(hx + 18, y + 18, .62); X.font = PS(14); txt('x' + food, hx + 32, y + 26, food ? '#fff' : RED, 2); }
  X.restore();
}
function pantryBadge(wx, wy, n, a, pop = 0, shake = 0) {   // count of loaves in a home, above its roof
  if (a <= 0) return; const [sx0, sy] = toScreen(wx, wy), sx = sx0 + Math.sin(shake * 60) * 8 * shake;
  const s = 1 + .35 * Math.sin(clamp(pop) * Math.PI);
  X.save(); X.globalAlpha *= a; X.translate(sx, sy); X.scale(s, s);
  X.fillStyle = OUT; rr(-64, -32, 128, 64, 12); X.fill(); X.fillStyle = EDGE; rr(-61, -29, 122, 58, 10); X.fill();
  X.fillStyle = BLUE_B; rr(-57, -25, 114, 50, 8); X.fill();
  bread(-24, 0, 1); X.font = PS(26); txt('x' + n, 0, 13, n ? '#fff' : RED, 3);
  X.restore();
}
function homeTag(label, wx, wy, a) {
  if (a <= 0) return; const [sx, sy] = toScreen(wx, wy);
  X.save(); X.globalAlpha *= a; X.font = PX(24, 700); X.textAlign = 'center'; const w = X.measureText(label).width + 28;
  X.fillStyle = 'rgba(11,15,46,.82)'; rr(sx - w / 2, sy - 20, w, 34, 8); X.fill(); txt(label, sx, sy + 6, '#ffe9b0', 2); X.restore();
}
// speech bubble above a speaker; k = typing progress, a = alpha
function bubble(text, wx, wy, k, a, t, side = 1) {
  if (a <= 0) return; const [sx, sy] = toScreen(wx, wy);
  X.save(); X.globalAlpha *= Math.min(1, a * 1.5);
  X.font = PX(38, 700); const lh = 48, TOP = 250;   // v4: keep clear of the HUD and the gold notes; widen long bubbles instead of letting them climb
  let lines = wrap(`"${text}"`, 700);
  for (const ww of [900, 1100, 1300]) { if (sy - (lines.length * lh + 40) - 46 >= TOP) break; lines = wrap(`"${text}"`, ww); }
  const bw = Math.max(...lines.map(l => X.measureText(l).width)) + 56, bh = lines.length * lh + 40;
  const s = mix(.6, 1, back(clamp(a * 1.3)));
  let bx = clamp(sx - bw / 2 + side * 120, 30, W - bw - 30), by = clamp(sy - bh - 46, TOP, H - bh - 120);
  X.translate(sx, sy - 30); X.scale(s, s); X.translate(-sx, -(sy - 30));
  X.fillStyle = '#fff'; rr(bx - 5, by - 5, bw + 10, bh + 10, 20); X.fill();
  X.beginPath(); X.moveTo(clamp(sx, bx + 30, bx + bw - 30) - 18, by + bh); X.lineTo(sx, sy - 34); X.lineTo(clamp(sx, bx + 30, bx + bw - 30) + 18, by + bh); X.fill();
  X.fillStyle = '#0b1030'; rr(bx, by, bw, bh, 16); X.fill();
  X.beginPath(); X.moveTo(clamp(sx, bx + 30, bx + bw - 30) - 12, by + bh - 2); X.lineTo(sx, sy - 40); X.lineTo(clamp(sx, bx + 30, bx + bw - 30) + 12, by + bh - 2); X.fill();
  let left = Math.floor(lines.join(' ').length * clamp(k));
  lines.forEach((l, i) => { if (left > 0) txt(l.slice(0, left), bx + 28, by + 50 + i * lh, '#fff', 2); left -= l.length + 1; });
  X.restore();
}
function popIcon(kind, wx, wy, k) {   // "?" / "!" / eye pop above a head
  if (k <= 0 || k >= 1) return; const [sx, sy] = toScreen(wx, wy);
  const a = k < .8 ? 1 : 1 - (k - .8) / .2, s = back(clamp(k * 4));
  X.save(); X.globalAlpha = a; X.translate(sx, sy - 20 - 18 * easeOut(clamp(k * 3))); X.scale(s, s);
  X.fillStyle = OUT; rr(-26, -30, 52, 52, 12); X.fill(); X.fillStyle = '#fff'; rr(-23, -27, 46, 46, 10); X.fill();
  X.font = PS(28); X.textAlign = 'center'; X.fillStyle = kind === '!' ? RED : BLUE_B; X.fillText(kind, 2, 10); X.restore();
}
// a loaf flying from (ax,ay) to (bx,by) in world space; k 0..1
function flyLoaf(ax, ay, bx, by, k, t) {
  if (k <= 0 || k >= 1) return; const e = ease(k);
  const x = mix(ax, bx, e), y = mix(ay, by, e) - Math.sin(k * Math.PI) * 90;
  worldPass(() => {
    X.globalCompositeOperation = 'lighter';
    for (let i = 1; i <= 6; i++) { const kk = clamp(k - i * .035); if (kk <= 0) continue; const ee = ease(kk);
      glow(mix(ax, bx, ee), mix(ay, by, ee) - Math.sin(kk * Math.PI) * 90, 22 - i * 2.5, 'rgba(255,215,94,A)', .5 - i * .07); }
    glow(x, y, 46, 'rgba(255,215,94,A)', .55);
    X.globalCompositeOperation = 'source-over';
    bread(x, y, 1.25, 1, k * Math.PI * 3);
  });
}
function sparkleBurst(wx, wy, k, col = 'rgba(255,230,140,A)') {
  if (k <= 0 || k >= 1) return;
  worldPass(() => { X.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 10; i++) { const an = i / 10 * Math.PI * 2, r = 12 + 50 * easeOut(k); glow(wx + Math.cos(an) * r, wy + Math.sin(an) * r * .7, 10, col, .8 * (1 - k)); }
    X.globalCompositeOperation = 'source-over'; });
}

function cornerHud(town, day, phase, a) {
  if (!openWin(40, 110, 470, 120, a)) return;
  X.font = PS(28); txt(day, 70, 170); X.font = PS(18); txt(phase, 70, 208, GOLD);
  const tx = 72 + X.measureText(phase + '  ').width, tc = TOWN_TINT[town] || PALE; X.fillStyle = OUT; X.fillRect(tx + 2, 192, 18, 18); X.fillStyle = tc; X.fillRect(tx, 190, 18, 18);
  txt(town, tx + 28, 208, tc);
  X.restore();
}
function counterHud(label, n, pop, a) {   // top-right running tally, e.g. GIFTS 3
  if (!openWin(1410, 110, 470, 120, a)) return;
  X.font = PS(18); txt(label, 1444, 184, GOLD, 2);
  const s = 1 + .5 * Math.sin(clamp(pop) * Math.PI); X.save(); X.translate(1820, 180); X.scale(s, s);
  X.font = PS(44); X.textAlign = 'right'; txt(String(n), 30, 16, '#fff', 4); X.restore(); X.textAlign = 'left';
  X.restore();
}
let PLACES = null; const PLACE = k => [PLACES[k].x * W, PLACES[k].y * H];
const CHEST = { Ada: RED, Ben: '#c58cff', Cora: '#ff9f43', Dev: '#7dffb0', Elin: '#ff7eb6', Finn: '#5cf2e0', Gwen: GOLD, Hal: '#7fd8ff' };
