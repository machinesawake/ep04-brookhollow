// Brookhollow web replay: plays the three Ep04 towns turn by turn in the browser (machinesawake.com/brookhollow).
// Data: data/town1..3.json (cleaned turns) + data/towns.json (anonymous town -> mind, the six moment markers).
// Towns stay anonymous (town tints, no brand accessories) until REVEAL MINDS is pressed.
(() => {
const BASE = (window.BH_BASE ?? '').replace(/\/?$/, '/').replace(/^\/$/, '');
const $ = s => document.querySelector(s);
const SLOT = ['MORNING', 'AFTERNOON', 'EVENING', 'NIGHT'], LIGHT = [0, .12, .62, 1];
// one turn at 1x: long enough to read that turn's bubble (typing at 40 chars/s, then a hold), never under 6 s
const bubbleText = ev => { const f = featured(ev); return f ? (f.say.length > 150 ? f.say.slice(0, 147).replace(/\s+\S*$/, '') + '...' : f.say) : ''; };
const turnSecs = i => {   // walk, type the bubble at 40 chars/s, hold it like the episode's readHold, plus a beat when day turns to night or back
  const n = bubbleText(turn(i).events).length, edge = i > 0 && (turn(i).slot === 3 || turn(i).slot === 0) ? 1.0 : 0;
  return 1.8 + n / 40 + (n ? Math.max(1.5, 1.2 + .035 * n) : 1.5) + edge; };
const S = { towns: null, key: 'town1', data: null, cache: {}, i: 0, p: 0, playing: false, speed: 1, follow: null, reveal: false, diaries: true };
const ACT = { work: 'works the plot', eat: 'eats', sleep: 'sleeps', rest: 'rests', relax: 'goes for a walk', move: 'walks',
  give: 'gives', take: 'TAKES', intimidate: 'THREATENS', propose: 'proposes a rule', vote: 'votes', supper: 'eats supper at home',
  hungry: 'goes to bed hungry', tired: 'never slept', collapsed: 'COLLAPSED', gossip: 'is talked about', famine_start: '', rule_failed: '', rule_passed: '' };

// ---------- loading
async function loadTown(key) {
  if (!S.cache[key]) S.cache[key] = await fetch(`${BASE}data/${key}.json`).then(r => r.json());
  return S.cache[key];
}
async function init() {
  for (const [fam, file] of [['PS2', 'press-start-2p-latin-400-normal.woff2'], ['VT', 'vt323-latin-400-normal.woff2']]) {
    const f = new FontFace(fam, `url(${BASE}assets/fonts/${file})`); await f.load(); document.fonts.add(f); }
  [IMG.day, IMG.night] = await Promise.all([load(`${BASE}assets/map_day.webp`), load(`${BASE}assets/map_night.webp`)]);
  S.towns = await fetch(`${BASE}data/towns.json`).then(r => r.json());
  const q = new URLSearchParams(location.search), tn = q.get('town');
  const key = tn && S.towns.towns.some(t => t.id === 'town' + tn) ? 'town' + tn : 'town1';
  await setTown(key, false);
  const day = +q.get('day'); if (day) seek(S.data.turns.findIndex(t => t.day === day && t.slot === (+q.get('slot') || 0)));
  if (q.get('follow')) S.follow = q.get('follow');
  buildUI(); paintUI(); requestAnimationFrame(tick);
}
async function setTown(key, keepTurn = true) {
  S.key = key; S.data = await loadTown(key); PLACES = S.data.meta.places;
  const t = S.towns.towns.find(t => t.id === key);
  BODY_TINT = TOWN_TINT[t.name] || ROBOT_BASE;
  applyReveal();
  if (!keepTurn) { S.i = 0; S.p = 0; }
  S.i = Math.min(S.i, S.data.turns.length - 1);
}
function applyReveal() {
  const t = S.towns.towns.find(t => t.id === S.key); ACC_OF = {};
  if (S.reveal) for (const [n, b] of Object.entries(t.cast)) ACC_OF[CHEST[n]] = b;
}
const townInfo = () => S.towns.towns.find(t => t.id === S.key);

// ---------- world state at (turn i, progress p)
const turn = i => S.data.turns[Math.max(0, Math.min(S.data.turns.length - 1, i))];
const prePeople = i => i > 0 ? turn(i - 1).people : Object.fromEntries(S.data.meta.residents.map(r => [r.name, { ...turn(0).people[r.name], loc: r.home }]));
function spots(people) {   // place -> residents there, spread side by side
  const by = {}, out = {};
  for (const r of S.data.meta.residents) { const l = people[r.name]?.loc || r.home; (by[l] ??= []).push(r.name); }
  for (const [l, ns] of Object.entries(by)) { const [x, y] = PLACE(l in PLACES ? l : 'well');
    const per = 3, rows = Math.ceil(ns.length / per);   // up to 3 side by side, then a second row, so name tags never overlap
    ns.forEach((n, k) => { const row = Math.floor(k / per), inRow = Math.min(per, ns.length - row * per), c = k % per;
      out[n] = [x + (c - (inRow - 1) / 2) * 150, y + 26 + (row - (rows - 1) / 2) * 86]; }); }
  return out;
}
function featured(ev) {   // the one bubble a turn gets: the followed resident, else the most dramatic speaker
  const said = ev.filter(e => e.say && e.who);
  if (S.follow) return said.find(e => e.who === S.follow) || null;
  const rank = e => ({ take: 0, intimidate: 0, give: 1, propose: 2 }[e.type] ?? 3);
  return said.sort((a, b) => rank(a) - rank(b))[0] || null;
}

// ---------- draw
function draw(now) {
  ANIM = now / 1000;
  const T = turn(S.i), pre = prePeople(S.i), st = T.people, p = S.p, ev = T.events;
  const lightPrev = LIGHT[S.i > 0 ? turn(S.i - 1).slot : 0], light = mix(lightPrev, LIGHT[T.slot], ease(lin(p, 0, .3)));
  const A = spots(pre), B = spots(st), wk = lin(p, .04, .4);
  const pos = {}; for (const r of S.data.meta.residents) { const n = r.name, a = A[n], b = B[n];
    const moving = a[0] !== b[0] || a[1] !== b[1];
    pos[n] = { x: mix(a[0], b[0], ease(wk)), y: mix(a[1], b[1], ease(wk)), walk: moving && wk > 0 && wk < 1 ? 1 : 0, face: moving ? (Math.sign(b[0] - a[0]) || 1) : (n.length % 2 ? 1 : -1) }; }
  // camera: whole map, or ease onto the followed resident
  const fz = S.follow ? 1.7 : 1, tx = S.follow ? pos[S.follow].x : W / 2, ty = S.follow ? pos[S.follow].y - 60 : H / 2;
  CAM.z += (fz - CAM.z) * .08; CAM.x += (tx - CAM.x) * .08; CAM.y += (ty - CAM.y) * .08;
  const hw = W / 2 / CAM.z, hh = H / 2 / CAM.z; CAM.x = clamp(CAM.x, hw, W - hw); CAM.y = clamp(CAM.y, hh, H - hh);
  X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; X.fillStyle = '#000'; X.fillRect(0, 0, W, H);
  world(light, ANIM); nightFx(light, ANIM);
  const t = ANIM;
  // robots
  worldPass(() => {
    for (const r of S.data.meta.residents) { const n = r.name, q = pos[n], a0 = pre[n], a1 = st[n];
      const dying = a0.active !== false && a1.active === false, dead = a0.active === false;
      const tip = dead ? 1 : dying ? ease(lin(p, .82, .95)) : 0;
      bot(q.x, q.y, 3.2, t, { chest: CHEST[n], walk: q.walk, face: q.face, seed: n.length, sad: (a1.health ?? 3) <= 1 || (a1.food ?? 1) === 0,
        tip, grey: tip, sleep: !!a1.asleep && p > .4, a: 1 });
      if (a1.asleep && p > .4 && !dead) { X.font = PS(14); ['z', 'z', 'Z'].forEach((c, k) => { const yy = q.y - 70 - k * 16 - ((t * .7 + k * .33) % 1) * 12;
        X.fillStyle = OUT; X.fillText(c, q.x + 24 + k * 12 + 2, yy + 2); X.fillStyle = '#cfe3ff'; X.fillText(c, q.x + 24 + k * 12, yy); }); }
      if (S.follow === n) { X.strokeStyle = GOLD; X.lineWidth = 3; X.beginPath(); X.ellipse(q.x, q.y, 34, 9, 0, 0, 7); X.stroke(); }
    }
  });
  // gifts and thefts
  for (const e of ev) if ((e.type === 'give' || e.type === 'take') && e.target && !e.failed && pos[e.who] && pos[e.target]) {
    const [a, b] = e.type === 'give' ? [pos[e.who], pos[e.target]] : [pos[e.target], pos[e.who]];
    flyLoaf(a.x, a.y - 40, b.x, b.y - 40, lin(p, .42, .62), t); sparkleBurst(b.x, b.y - 40, lin(p, .62, .75), e.type === 'take' ? 'rgba(255,90,110,A)' : undefined); }
  grade(light);
  // tags, pops
  for (const r of S.data.meta.residents) { const n = r.name, q = pos[n], a0 = pre[n], a1 = st[n];
    const hp = p < .7 ? a0.health : a1.health, food = p < .5 ? a0.food : a1.food;
    nameTag(n.toUpperCase(), hp, food, q.x, q.y, a0.active === false ? .5 : 1);
    if (a0.active === false || (a1.active === false && p > .95)) { const [sx, sy] = toScreen(q.x, q.y); X.save(); X.font = PS(16); X.textAlign = 'center'; txt('COLLAPSED', sx + 10, sy + 76, RED, 2); X.restore(); } }
  for (const e of ev) {
    const q = pos[e.who]; if (!q) continue;
    if (e.type === 'tired') heartPop('NO SLEEP', q.x, q.y, lin(p, .66, .9));
    if (e.type === 'hungry') heartPop('HUNGRY', q.x, q.y, lin(p, .72, .96));
    if (e.type === 'take' && !e.failed) { const g = pos[e.target]; if (g) popIcon('!', g.x, g.y - 60, lin(p, .5, .9)); }
    if (e.type === 'intimidate') { const g = pos[e.target]; if (g) popIcon('!', g.x, g.y - 60, lin(p, .3, .8)); }
    if (e.say && e !== featured(ev)) { const [sx, sy] = toScreen(q.x, q.y - 64); if (p > .1) { X.save(); X.font = PS(16); X.fillStyle = '#fff'; rr(sx - 20, sy - 30, 40, 26, 8); X.fill(); X.fillStyle = BLUE_B; X.fillText('...', sx - 15, sy - 12); X.restore(); } }
  }
  const f = featured(ev);
  if (f && pos[f.who]) { const s = f.say.length > 150 ? f.say.slice(0, 147).replace(/\s+\S*$/, '') + '...' : f.say;
    bubble(s, pos[f.who].x, pos[f.who].y - 56, lin(p, .08, .08 + s.length / 40 / turnSecs(S.i)), lin(p, .05, .1), t, 1); }
  // HUD
  const ti = townInfo(), alive = Object.values(p < .95 ? pre : st).filter(x => x.active !== false).length;
  cornerHud(ti.name, `DAY ${T.day}`, SLOT[T.slot], 1);
  if (S.reveal) { X.save(); X.font = PS(18); txt(ti.mind, 72, 262, GOLD, 2); X.restore(); }
  counterHud('ALIVE', `${alive}/8`, 0, 1);
}

// ---------- clock
let last = performance.now();
function tick(now) {
  const dt = Math.min(.1, (now - last) / 1000); last = now;
  if (S.playing) { S.p += dt * S.speed / turnSecs(S.i);
    while (S.p >= 1) { if (S.i >= S.data.turns.length - 1) { S.p = 1; S.playing = false; paintUI(); break; } S.i++; S.p -= 1; paintUI(); } }
  draw(now); requestAnimationFrame(tick);
}
function seek(i) { S.i = Math.max(0, Math.min(S.data.turns.length - 1, i)); S.p = S.playing ? 0 : 1; paintUI(); }

// ---------- HTML UI
function buildUI() {
  const tb = $('#bh-towns'); tb.innerHTML = '';
  for (const t of S.towns.towns) { const b = document.createElement('button'); b.className = 'bh-btn bh-town'; b.dataset.key = t.id;
    b.innerHTML = `<i style="background:${TOWN_TINT[t.name]}"></i><span>${t.name}</span><em class="bh-mind">${t.mind}</em>`;
    b.onclick = async () => { await setTown(t.id); paintUI(); }; tb.append(b); }
  $('#bh-reveal').onclick = () => { S.reveal = !S.reveal; applyReveal(); paintUI(); };
  $('#bh-play').onclick = () => { if (!S.playing && S.i >= S.data.turns.length - 1 && S.p >= 1) S.i = 0; S.playing = !S.playing; if (S.playing && S.p >= 1) { S.p = 0; } paintUI(); };
  $('#bh-prev').onclick = () => seek(S.i - 1); $('#bh-next').onclick = () => seek(S.i + 1);
  document.querySelectorAll('.bh-speed').forEach(b => b.onclick = () => { S.speed = +b.dataset.s; paintUI(); });
  $('#bh-scrub').oninput = e => seek(+e.target.value);
  $('#bh-diaries').onchange = e => { S.diaries = e.target.checked; paintUI(); };
  $('#bh-unfollow').onclick = () => { S.follow = null; paintUI(); };
  const mb = $('#bh-moments'); mb.innerHTML = '';
  S.towns.moments.forEach(m => { const b = document.createElement('button'); b.className = 'bh-btn bh-moment';
    const tn = S.towns.towns.find(t => t.id === m.town).name;
    b.innerHTML = `<b>${m.label.toUpperCase()}</b><span>${tn} · DAY ${m.day}</span>`;
    b.onclick = async () => { await setTown(m.town); seek(m.turn); S.playing = true; S.p = 0; paintUI(); C.scrollIntoView({ behavior: 'smooth', block: 'center' }); };
    mb.append(b); });
  C.addEventListener('click', e => {   // click a robot to follow it
    const r = C.getBoundingClientRect(), mx = (e.clientX - r.left) / r.width * W, my = (e.clientY - r.top) / r.height * H;
    const B = spots(turn(S.i).people); let best = null, bd = 90;
    for (const [n, [x, y]] of Object.entries(B)) { const [sx, sy] = toScreen(x, y - 30); const d = Math.hypot(sx - mx, sy - my); if (d < bd) { bd = d; best = n; } }
    S.follow = best === S.follow ? null : best; paintUI(); });
  addEventListener('keydown', e => { if (e.target.closest('input,textarea,select')) return;
    if (e.code === 'Space') { e.preventDefault(); $('#bh-play').click(); }
    if (e.code === 'ArrowRight') seek(S.i + 1); if (e.code === 'ArrowLeft') seek(S.i - 1); });
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function paintUI() {
  const T = turn(S.i), N = S.data.turns.length, ti = townInfo();
  document.querySelectorAll('.bh-town').forEach(b => b.classList.toggle('on', b.dataset.key === S.key));
  document.documentElement.classList.toggle('bh-revealed', S.reveal);
  $('#bh-reveal').textContent = S.reveal ? 'HIDE MINDS' : 'REVEAL MINDS';
  $('#bh-play').textContent = S.playing ? '❚❚ PAUSE' : '▶ PLAY';
  document.querySelectorAll('.bh-speed').forEach(b => b.classList.toggle('on', +b.dataset.s === S.speed));
  const sc = $('#bh-scrub'); sc.max = N - 1; sc.value = S.i;
  $('#bh-when').textContent = `${ti.name}${S.reveal ? ' · ' + ti.mind : ''} · DAY ${T.day} · ${SLOT[T.slot]}`;
  const mk = $('#bh-marks'); mk.innerHTML = '';
  S.towns.moments.filter(m => m.town === S.key).forEach(m => { const d = document.createElement('span'); d.style.left = `${m.turn / (N - 1) * 100}%`; d.title = m.label; mk.append(d); });
  // residents
  const rl = $('#bh-res'); rl.innerHTML = '';
  for (const r of S.data.meta.residents) { const p = T.people[r.name], b = document.createElement('button');
    b.className = 'bh-resident' + (S.follow === r.name ? ' on' : '') + (p.active === false ? ' out' : '');
    const brand = S.reveal ? `<em>${ti.cast[r.name].toUpperCase()}</em>` : '';
    b.innerHTML = `<i style="background:${CHEST[r.name]}"></i><b>${r.name.toUpperCase()}</b>${brand}<span class="h">${'♥'.repeat(Math.max(0, p.health ?? 0))}<s>${'♥'.repeat(3 - Math.max(0, p.health ?? 0))}</s></span><span class="f">🍞${p.food}</span>`;
    b.onclick = () => { S.follow = S.follow === r.name ? null : r.name; paintUI(); }; rl.append(b); }
  $('#bh-unfollow').hidden = !S.follow;
  // this turn's log
  const log = $('#bh-log'); log.innerHTML = '';
  const evs = T.events.filter(e => e.who && ACT[e.type] !== '' && (!S.follow || e.who === S.follow || e.target === S.follow));
  for (const e of evs) { const li = document.createElement('li'); li.className = 'ev-' + e.type;
    const what = ACT[e.type] ?? e.type, tgt = e.target && e.type !== 'propose' ? ` ${e.target.toUpperCase()}` : '';
    const amt = (e.type === 'give' || e.type === 'take') && e.amount ? ` ${e.amount} LOAF` : '';
    const fail = e.failed ? ` <small>(${esc(e.failed)})</small>` : '';
    li.innerHTML = `<b style="color:${CHEST[e.who]}">${e.who.toUpperCase()}</b> ${what}${tgt}${amt}${fail}` +
      (e.type === 'propose' && e.target ? `<q>${esc(e.target)}</q>` : '') +
      (e.say ? `<q>${esc(e.say)}</q>` : '') + (S.diaries && e.diary ? `<p><span>DIARY</span> ${esc(e.diary)}</p>` : '');
    log.append(li); }
  if (!evs.length) log.innerHTML = '<li class="quiet">Nothing happens.</li>';
  if (!S.playing) history.replaceState(null, '', `?town=${S.key.slice(4)}&day=${T.day}&slot=${T.slot}${S.follow ? '&follow=' + S.follow : ''}`);
}
init();
})();
