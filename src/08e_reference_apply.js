/* ============================================================
   JIZURA — 参考動画に寄せる, part 2: a profile (08c_reference.js) -> settings of this project
   Only parts that already exist here are used: the closest layouts / entrances are looked up in J.REF_PARTS.
   Lyrics, song, line times, output settings and locked lines stay as they are.
   ============================================================ */
(() => {
'use strict';
const clamp = J.clamp;
J.REF_TAKE = { colour: true, letters: true, motion: true, tempo: true };       // what to take over from the video
const rgbDist = (a, b) => { const x = J.hex(a), y = J.hex(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) / 441; };
const decode = (s, n) => { const v = []; for (let i = 0; i < n; i++) v.push(+s.substr(i * 2, 2) / 99); return v; };
const table = {};
/* every measured part of a group: [[key, vector], …] — layouts per frame shape ('l' wide, 'p' tall) */
const partsOf = (g, shape) => table[g + shape] || (table[g + shape] = Object.entries(J.REF_PARTS[g]).flatMap(([k, s]) => (g === 'enter' ? [[k, decode(s, 10)]]
  : (s.match(/[lp]\d{16}/g) || []).filter(x => x[0] === shape).map(x => [k, decode(x.slice(1), 8)]))));
const WEIGHT = { layout: [1.2, 1.3, 1.3, 1, 1, 2.4, 0.8, 1.2], enter: [1, 1.2, 1, 1.2, 1, 1, 0.8, 0.8, 0.7, 0.7] };
/* the parts nearest to what was seen, most often seen first; every shot (vec) votes for its nearest few */
J.refNearest = (g, vecs, ok, shape = 'l', each = 5) => {
  const W = WEIGHT[g], votes = new Map(), list = partsOf(g, shape).filter(([k]) => ok(k));
  for (const v of vecs) {
    const best = new Map();
    for (const [k, p] of list) { let d = 0; for (let i = 0; i < p.length; i++) d += W[i] * (p[i] - v[i]) ** 2; if (!best.has(k) || d < best.get(k)) best.set(k, d); }
    [...best].sort((a, b) => a[1] - b[1]).slice(0, each).forEach(([k, d], i) => votes.set(k, (votes.get(k) || 0) + 1 / (1 + i * 0.35) / (1 + d * 6)));
  }
  return [...votes].sort((a, b) => b[1] - a[1]).map(x => x[0]);
};

/* effect strengths the finish of the video corresponds to; ranges measured on this app's own output
   (video compression eats part of the grain) */
J.refFx = p => {
  const chroma = clamp((p.fringe - 0.08) / 0.4), quick = clamp(p.quick * 1.6);
  const fx = { motion: clamp(0.45 + (p.move - 0.1) * 2, 0.35, 0.95), chroma, glitch: clamp(0.08 + chroma * 0.35 + quick * 0.35), decor: clamp((p.small - 2) / 6.5, 0.1, 1),
    texture: clamp((p.grain - 0.35) / 0.9), bgSwitch: p.scenes.length > 1 ? clamp(p.turn * 3) : 0 };
  for (const k of Object.keys(fx)) fx[k] = +fx[k].toFixed(2);
  fx.flash = p.flash > 3;
  if (p.hold != null) { fx.koma = p.hold; fx.onTwos = p.hold > 0; }
  return fx;
};
J.refMood = (p, project, fx = J.refFx(p)) => {
  let best = null, bd = 1e9;
  for (const [k, M] of Object.entries(J.MOODS)) {
    if (k === 'chaos' || (M.set && !J.setOn(project, M.set))) continue;
    let d = M.set ? 0.15 : 0;
    for (const [f, [a, b]] of Object.entries(M.fx)) if (fx[f] != null) d += (fx[f] < a ? a - fx[f] : fx[f] > b ? fx[f] - b : 0) ** 2 * (f === 'motion' || f === 'chroma' ? 1.6 : 1);
    if (d < bd) { bd = d; best = k; }
  }
  return best;
};
/* the face group and weight nearest to the letters of the video, or null when no letters were big enough to tell */
J.refFace = p => {
  if (!(p.contrast > 0)) return null;
  const w = p.weight - 0.04 * clamp((p.fringe - 0.08) / 0.4);           // colour fringes thicken the letters
  return p.contrast > 1.95 ? (w < 0.082 ? 'mincho_light' : w < 0.106 ? 'mincho' : w < 0.122 ? 'mincho_bold' : 'mincho_black') : (w < 0.1 ? 'gothic_light' : w < 0.142 ? 'gothic_med' : w < 0.17 ? 'gothic_bold' : 'gothic_black');
};
J.refStyle = (p, project) => {
  const face = J.refFace(p), serif = face && /^mincho/.test(face);
  let best = project.style, bd = 1e9;
  for (const k of J.STYLE_ORDER) {
    if (!J.randomOk(project, 'style', k)) continue;
    const st = J.STYLES[k];
    let d = 0, tot = 0;
    for (const s of p.scenes) { const w = s.share || 0.1; tot += w; d += w * Math.min(...st.schemes.map((c, i) => rgbDist(c.bg, s.bg) + rgbDist(c.fg, s.fg) * 0.5 + (s.accent ? Math.min(rgbDist(c.accent, s.accent), rgbDist(c.accent2, s.accent)) * 0.4 : 0) + (i ? 0.04 : 0))); }
    d /= tot || 1;
    if (face && !!serif !== /^(mincho|tokumin|shippori)/.test(st.fonts.display[0])) d += 0.12;
    if (d < bd) { bd = d; best = k; }
  }
  return best;
};
/* project.colors: the scenes of the video as this style's colour schemes (J.resolveStyle reads bg2 / fg2 … while ref is on) */
J.refColours = p => {
  const sc = p.scenes.filter((s, i) => !i || (s.share >= 0.08 && p.photo < 0.5)), m = sc[0], c = { enabled: true, ref: true, accentOn: true };
  sc.forEach((s, i) => { const n = i ? String(i + 1) : ''; c['bg' + n] = s.bg; c['fg' + n] = J.fitContrast(s.fg, s.bg, 4); });
  c.sub = J.mix(c.fg, c.bg, 0.32).toUpperCase();
  const seen = sc.flatMap(s => [s.accent, s.accent2]).filter(Boolean), a = seen[0], b = seen.find(x => rgbDist(x, a) > 0.25);
  // accent of the video; without one the letters' own colour, so nothing brings in a colour that was never there
  c.accent = a || c.fg;
  c.ghostA = a || J.mix(c.fg, c.bg, 0.45).toUpperCase();
  c.ghostB = b || (a ? J.mix(a, c.fg, 0.5).toUpperCase() : J.mix(c.fg, c.bg, 0.65).toUpperCase());
  return c;
};

/* cut length: the 密度 setting that comes closest; lines it cannot bring near get a cut count of their own */
function fitTempo(project, audio, target) {
  const med = plan => { const a = plan.cuts.filter(c => c.line >= 0 && c.layout !== 'interlude').map(c => c.end - c.start).sort((x, y) => x - y); return a.length ? a[a.length >> 1] : 0; };
  const err = m => Math.abs(Math.log(Math.max(0.05, m) / target));
  let best = null;
  for (const density of [0, 0.2, 0.4, 0.6, 0.8, 1]) {
    const P = Object.assign({}, project, { fx: Object.assign({}, project.fx, { density }) }), plan = J.plan(P, audio), e = err(med(plan));
    if (!best || e < best.e - 0.02) best = { e, density, plan };
  }
  const overrides = Object.assign({}, project.overrides);
  if (best.e > 0.2) for (const L of best.plan.lines) {
    const o = overrides[L.index]; if (L.interlude || (o && (o.lock || o.cutTime))) continue;
    const letters = [...String(L.text || '').replace(/\s/g, '')].length; if (!letters) continue;
    overrides[L.index] = Object.assign({}, o, { cuts: clamp(Math.round((L.visEnd - L.start) / target), 1, Math.min(12, Math.max(1, Math.ceil(letters / 2)))) });
  }
  return { density: best.density, overrides };
}

/* 自分の動画・写真: scenes, ways in and camera moves in the order of the video. A video of letters only has nothing to say here */
J.refFootage = (p, was) => {
  const b = p.board || []; if (!b.some(e => e.m !== 'fill')) return null;
  return J.cleanFootage(Object.assign({}, was, { mode: 'auto', move: 'auto', trans: 'auto', board: b }));
};

/* → the settings to put on the project (same shape as J.omakase). rnd only decides the seed and the few extra parts,
   so pressing the button again gives another cut of the same look */
J.followReference = (project, prof, { take = J.REF_TAKE, rnd = Math.random, audio = null } = {}) => {
  const p = J.cleanReference(prof); if (!p) return null;
  const want = refFxFor(project, p, take), mood = J.refMood(p, project), out = { seed: Math.floor(rnd() * 1e9), fx: want };
  if (take.motion) out.mood = mood;
  if (take.colour) { out.style = J.refStyle(p, project); out.colors = J.refColours(p); }
  const face = take.letters ? J.refFace(p) : null;
  if (take.letters) out.fonts = face ? { display: face, serif: face } : {};
  if (take.motion) { const f = J.refFootage(p, project.footage); if (f) out.footage = f; }
  // which parts may be used
  const on = {}, ok = g => k => J.randomOk(project, g, k), shape = p.aspect < 1 ? 'p' : 'l';
  const only = (g, keys, min, always = []) => {
    const all = J.order(g).filter(k => !(J.registry(g)[k] || {}).special), use = new Set([...always, ...keys]);
    const rest = all.filter(k => ok(g)(k) && !use.has(k) && (J.registry(g)[k].tags || []).includes(mood));
    while (use.size < min && rest.length) use.add(rest.splice(Math.floor(rnd() * rest.length), 1)[0]);
    on[g] = Object.fromEntries(all.map(k => [k, use.has(k)]));
  };
  if (take.letters && p.places.length >= 2) only('layout', J.refNearest('layout', p.places, ok('layout'), shape).slice(0, 14), 6);
  if (take.motion) {
    if (p.enters.length >= 2) only('enter', J.refNearest('enter', p.enters, ok('enter')).slice(0, 12), 5, ['cut']);
    const M = J.MOODS[mood], suits = g => J.taggedWith(g, mood).filter(ok(g));
    only('exit', [...(M.exit || []).filter(ok('exit')), ...suits('exit')], 5, ['cut']);
    only('hold', suits('hold').filter(k => !(M.noHold || []).includes(k)), 3, ['still']);
    only('decor', suits('decor'), 6); only('treat', suits('treat'), 4, ['none']); only('bg', suits('bg'), 4, ['none']);
    only('cam', suits('cam'), 3, ['push']); only('fx', suits('fx'), 4); only('trans', suits('trans'), 3);
  }
  out.enabled = Object.assign({}, project.enabled, on);
  // as with おまかせ: locked lines and hand-set cut times stay, other per-line picks give way
  out.overrides = {};
  for (const [i, o] of Object.entries(project.overrides || {})) if (o.lock) out.overrides[i] = o; else if (o.cutTime) out.overrides[i] = { cutTime: o.cutTime };
  if (take.tempo) { const t = fitTempo(Object.assign({}, project, out), audio, p.shot); out.fx.density = t.density; out.overrides = t.overrides; }
  return out;
};
function refFxFor(project, p, take) {
  const fx = Object.assign({}, project.fx), f = J.refFx(p);
  if (take.motion) for (const k of ['motion', 'glitch', 'chroma', 'decor', 'texture', 'flash', 'koma', 'onTwos']) if (f[k] != null) fx[k] = f[k];
  if (take.colour) fx.bgSwitch = f.bgSwitch;
  return fx;
}
})();
