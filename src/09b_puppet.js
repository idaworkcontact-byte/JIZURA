/* ============================================================
   JIZURA — 紙人形（ペープサート）: a picture (a person, an animal, a thing…) cut out like a paper card on a
   stick and played by hand — it sways, hops, turns over, walks and bows in time with the song.
   The settings live in project.puppet (→ plan.puppet); the picture itself stays outside the plan, in J.puppetArt.
   ============================================================ */
(() => {
'use strict';
const TAU = Math.PI * 2;
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };

J.PUPPET_MOTIONS = ['auto', 'sway', 'hop', 'flip', 'walk', 'bow', 'still'];
J.PUPPET_POS = ['left', 'center', 'right', 'alt'];
J.defaultPuppet = () => ({ on: true, motion: 'auto', pos: 'right', show: 'always', layer: 'front', size: 0.7, amount: 1, cut: true, fine: true, outline: true, stick: true, from: 0, to: 0 });
/* project files are untrusted: only known values, numbers inside their range */
J.cleanPuppet = p => {
  const o = J.defaultPuppet(); if (!p || typeof p !== 'object') return o;
  const num = (v, a, b, d) => (v != null && Number.isFinite(+v) ? J.clamp(+v, a, b) : d);
  for (const k of ['on', 'cut', 'fine', 'outline', 'stick']) if (typeof p[k] === 'boolean') o[k] = p[k];
  if (J.PUPPET_MOTIONS.includes(p.motion)) o.motion = p.motion;
  if (J.PUPPET_POS.includes(p.pos)) o.pos = p.pos;
  if (p.show === 'line') o.show = 'line';
  if (p.layer === 'back') o.layer = 'back';
  o.from = num(p.from, 0, 60, 0); o.to = num(p.to, 0, 60, 0);     // the part of a video to use, seconds (to 0 = its end)
  o.size = num(p.size, 0.2, 1, o.size); o.amount = num(p.amount, 0.2, 1.6, o.amount);
  return o;
};

/* ---------------- picture → paper card ---------------- */
/* Clears a plain background: starts at the picture's edge and spreads over pixels close to the edge colour.
   Returns 'alpha' (already cut out), 'cut' (background cleared) or 'busy' (a photo-like background: left as it is). */
J.clearPlainBackground = (data, w, h) => {
  const n = w * h; let clear = 0;
  for (let i = 0; i < n; i++) if (data[i * 4 + 3] < 128) clear++;
  if (clear > n * 0.01) return 'alpha';
  const edge = [];
  const stepX = Math.max(1, Math.floor(w / 200)), stepY = Math.max(1, Math.floor(h / 200));
  for (let x = 0; x < w; x += stepX) edge.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y += stepY) edge.push(y * w, y * w + w - 1);
  // the most common edge colour (coarse bins, then the mean of the winning bin)
  const bins = new Map();
  for (const i of edge) {
    const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2], k = (r >> 5) << 6 | (g >> 5) << 3 | (b >> 5);
    const e = bins.get(k) || [0, 0, 0, 0]; e[0] += r; e[1] += g; e[2] += b; e[3]++; bins.set(k, e);
  }
  let best = null; for (const e of bins.values()) if (!best || e[3] > best[3]) best = e;
  const R = best[0] / best[3], G = best[1] / best[3], B = best[2] / best[3];
  const dist = i => Math.hypot(data[i * 4] - R, data[i * 4 + 1] - G, data[i * 4 + 2] - B);
  const TOL = 42;
  // really one flat colour: a wall or a ceiling in a photo shades off too much to pass
  let near = 0; for (const i of edge) if (dist(i) < 18) near++;
  if (near < edge.length * 0.6) return 'busy';
  const gone = new Uint8Array(n), stack = new Int32Array(n); let sp = 0, count = 0;
  const push = i => { if (!gone[i] && dist(i) < TOL) { gone[i] = 1; count++; stack[sp++] = i; } };
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
  while (sp) {
    const i = stack[--sp], x = i % w;
    if (x > 0) push(i - 1); if (x < w - 1) push(i + 1); if (i >= w) push(i - w); if (i < n - w) push(i + w);
  }
  if (count > n * 0.985) return 'busy';                    // nothing would be left
  for (let i = 0; i < n; i++) {
    if (gone[i]) { data[i * 4 + 3] = 0; continue; }
    const x = i % w;                                       // soften the rim, which is blended with the old background
    if ((x > 0 && gone[i - 1]) || (x < w - 1 && gone[i + 1]) || (i >= w && gone[i - w]) || (i < n - w && gone[i + w])) data[i * 4 + 3] = Math.round(255 * J.clamp(dist(i) / (TOL * 2.5), 0.25, 1));
  }
  return 'cut';
};
const tinted = (src, color) => { const c = mk(src.width, src.height), x = c.getContext('2d'); x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height); return c; };
/* img: anything drawImage takes. → { card, shade, shadow, w, h, how } — the finished paper card, its black outline and its soft shadow */
J.makePuppetCard = (img, iw, ih, opt = {}) => {
  const MAX = 1200, k = Math.min(1, MAX / Math.max(iw, ih));
  const src = mk(iw * k, ih * k), sx = src.getContext('2d', { willReadFrequently: true });
  sx.imageSmoothingQuality = 'high'; sx.drawImage(img, 0, 0, src.width, src.height);
  const id = sx.getImageData(0, 0, src.width, src.height), d = id.data;
  let how = 'as-is';
  if (opt.cut !== false) { how = J.clearPlainBackground(d, src.width, src.height); if (how === 'cut') sx.putImageData(id, 0, 0); }
  // crop to what is visible
  let x0 = src.width, y0 = src.height, x1 = -1, y1 = -1;
  for (let y = 0; y < src.height; y++) for (let x = 0; x < src.width; x++) if (d[(y * src.width + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < x0) return null;                                // an empty picture
  const w = x1 - x0 + 1, h = y1 - y0 + 1, rim = opt.outline === false ? 0 : Math.max(3, Math.max(w, h) * 0.018), pad = Math.ceil(rim) + 2;
  const base = mk(w + pad * 2, h + pad * 2); base.getContext('2d').drawImage(src, x0, y0, w, h, pad, pad, w, h);
  return Object.assign(finish(base, rim), { how });
};
/* the paper rim, the outline used for shading and the soft shadow around a cut-out picture */
const finish = (base, rim) => {
  let card = base;
  if (rim) {                                               // the white paper left around the picture
    card = mk(base.width, base.height); const cx = card.getContext('2d'), paper = tinted(base, '#fbf8f1');
    for (let r = rim; r > 0; r -= Math.max(2, rim / 4)) for (let a = 0; a < 32; a++) cx.drawImage(paper, Math.cos(a / 32 * TAU) * r, Math.sin(a / 32 * TAU) * r);
    cx.drawImage(paper, 0, 0); cx.drawImage(base, 0, 0);
  }
  const shade = tinted(card, '#000000');
  // soft shadow: quarter size, blurred with shadowBlur (ctx.filter is missing in some browsers)
  const q = 0.25, m = 16, shadow = mk(card.width * q + m * 2, card.height * q + m * 2), hx = shadow.getContext('2d');
  hx.shadowColor = '#000000'; hx.shadowBlur = 9; hx.shadowOffsetX = 4000;
  hx.drawImage(shade, m - 4000, m, card.width * q, card.height * q);
  return { card, shade, shadow, sm: m / q, w: card.width, h: card.height };
};
/* a cut-out video (J.cutVideo): one card per drawing, made when it is first shown; the last few are kept */
J.makePuppetClip = (clip, opt = {}) => {
  // the part that is used (seconds); the card is as large as the figure gets within it
  const all = clip.frames.length, i0 = Math.min(all - 1, Math.round((opt.from || 0) * clip.fps)), i1 = Math.max(i0 + 1, Math.min(all, Math.round((opt.to || 1e3) * clip.fps)));
  let use = clip.frames.slice(i0, i1); if (!use.some(Boolean)) use = clip.frames;
  let half = 1, y0 = Infinity, y1 = 1;
  for (const f of use) if (f) { half = Math.max(half, -f.x, f.x + f.w); y0 = Math.min(y0, f.y); y1 = Math.max(y1, f.y + f.h); }
  const k = Math.min(1, 1100 / Math.max(half * 2, y1 - y0)), w = half * 2 * k, h = (y1 - y0) * k;
  const rim = opt.outline === false ? 0 : Math.max(3, Math.max(w, h) * 0.014), pad = Math.ceil(rim) + 2, W = Math.round(w + pad * 2), H = Math.round(h + pad * 2), kept = new Map(), n = use.length;
  const at = t => {
    let i = Math.floor(Math.max(0, t) * clip.fps + 1e-4) % n;
    for (let j = 0; j < n && !use[i]; j++) i = (i + n - 1) % n;      // nobody found in this one: hold the drawing before it
    if (!kept.has(i)) {
      const f = use[i], base = mk(W, H), x = base.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(f.img, pad + (f.x + half) * k, pad + (f.y - y0) * k, f.w * k, f.h * k);
      kept.set(i, finish(base, rim)); if (kept.size > 12) kept.delete(kept.keys().next().value);
    }
    return kept.get(i);
  };
  return { at, w: W, h: H, how: 'clip' };
};
J.puppetArt = null;                                        // { front, back } cards; back = null → the front, mirrored

/* ---------------- motion ---------------- */
/* beats since the start, continuous: the song's beats when there are any, else a calm 100 BPM */
J.puppetBeat = (beats, t) => {
  if (!beats || beats.length < 2) return t * 100 / 60;
  const n = beats.length, p0 = beats[1] - beats[0], p1 = beats[n - 1] - beats[n - 2];
  if (t < beats[0]) return (t - beats[0]) / Math.max(0.1, p0);
  if (t >= beats[n - 1]) return n - 1 + (t - beats[n - 1]) / Math.max(0.1, p1);
  let lo = 0, hi = n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (beats[m] <= t) lo = m; else hi = m; }
  return lo + (t - beats[lo]) / Math.max(1e-3, beats[hi] - beats[lo]);
};
const ease = x => { x = J.clamp(x); return x * x * (3 - 2 * x); };
const frac = b => b - Math.floor(b);
/* pose: x (of the frame width), y (of the card height, up is negative), rot (degrees, around the hand), lean (degrees, around the
   foot of the card), turn (degrees around the stick: 180 = the back) */
const POSES = {
  still: () => ({ x: 0, y: 0, rot: 0, lean: 0, turn: 0 }),
  sway: (b, k) => ({ x: 0, y: -0.015 * k * Math.abs(Math.sin(Math.PI * b)), rot: 7 * k * Math.sin(Math.PI * b), lean: 0, turn: 0 }),
  hop: (b, k) => { const f = frac(b), side = Math.floor(b) % 2 ? -1 : 1; return { x: 0, y: -0.15 * k * 4 * f * (1 - f), rot: 0, lean: 6 * k * side * Math.sin(Math.PI * f), turn: 0 }; },
  flip: (b, k) => { const c = Math.floor(b / 4), f = b / 4 - c; return { x: 0, y: -0.05 * k * Math.sin(Math.PI * J.clamp(f * 4)), rot: 4 * k * Math.sin(Math.PI * b), lean: 0, turn: 180 * (c + ease(f * 4)) }; },
  walk: (b, k) => {                                        // 7 beats across, 1 beat to turn round, and back
    const c = Math.floor(b / 8), f = (b / 8 - c) * 8, dir = ((c % 2) + 2) % 2 ? -1 : 1, go = J.clamp(f / 7);
    return { x: 0.1 * k * dir * (2 * go - 1), y: f < 7 ? -0.035 * k * Math.abs(Math.sin(Math.PI * b)) : 0, rot: 0, lean: f < 7 ? 5 * k * Math.sin(Math.PI * b) : 0, turn: 180 * (c + ease(f - 7)) };
  },
  bow: (b, k) => { const f = (b / 4 - Math.floor(b / 4)) * 4, d = f < 1 ? ease(f) : f < 2 ? 1 : 1 - ease(f - 2); return { x: 0, y: 0, rot: 2 * k * Math.sin(Math.PI * b / 2), lean: -24 * k * d, turn: 0 }; },
};
const lineAt = (lines, t) => { let r = -1; for (let i = 0; i < lines.length && lines[i].start <= t; i++) r = i; return r; };
const autoMotion = (plan, i) => {                          // おまかせ: another motion for each line, never the same twice running
  const L = ['sway', 'hop', 'flip', 'walk', 'bow'], s = plan.seed | 0;
  let k = J.h(s, 9101) % L.length; for (let j = 0; j <= i; j++) k = (k + 1 + J.h(s, j, 9102) % (L.length - 1)) % L.length;
  return L[k];
};
const sideOf = (P, i) => (P.pos === 'left' ? -1 : P.pos === 'center' ? 0 : P.pos === 'right' ? 1 : (i < 0 ? 0 : i) % 2 ? -1 : 1);
const near0 = a => ((a + 180) % 360 + 360) % 360 - 180;
const BLEND = 0.4, UP = 0.55;                              // seconds to glide into the next line's pose / to come up from below

/* pose + how far the puppet has come up (0 = below the frame, 1 = in place) at time t, or null when it is not there */
J.puppetPose = (plan, t) => {
  const P = plan.puppet; if (!P) return null;
  const lines = plan.lines || [], b = J.puppetBeat(plan.beats, t), i = lineAt(lines, t);
  const poseOf = j => { const m = P.motion === 'auto' ? autoMotion(plan, Math.max(0, j)) : P.motion; return Object.assign({ side: sideOf(P, j) }, (POSES[m] || POSES.sway)(b, P.amount)); };
  let pose = poseOf(i), up;
  if (P.show === 'line') {                                 // on stage for each line only
    if (i < 0 || lines[i].interlude) return null;
    const a = lines[i].start, e = lines[i].visEnd != null ? lines[i].visEnd : lines[i].end, u = Math.min(UP, (e - a) * 0.3);
    if (t >= e) return null;
    up = Math.min((t - a) / u, (e - t) / u);
  } else {
    if (i > 0 && t - lines[i].start < BLEND) {
      const q = poseOf(i - 1), k = ease((t - lines[i].start) / BLEND), r = {};
      for (const n of Object.keys(pose)) r[n] = n === 'turn' ? near0(q.turn) + near0(pose.turn - q.turn) * k : q[n] + (pose[n] - q[n]) * k;
      pose = r;
    }
    up = Math.min(t / UP, (plan.duration - t) / UP);
  }
  up = J.clamp(up);
  pose.up = up >= 1 ? 1 : 1 + 2.2 * Math.pow(up - 1, 3) + 1.2 * Math.pow(up - 1, 2);   // a small overshoot, like a hand pushing it up
  return pose;
};

/* ---------------- drawing ---------------- */
J.drawPuppet = (ctx, plan, t, scale) => {
  const A = J.puppetArt, P = plan.puppet;
  if (!P || !P.on || !A || !A.front) return;
  const pose = J.puppetPose(plan, t); if (!pose || pose.up <= 0) return;
  const W = plan.W, H = plan.H, face = Math.cos(pose.turn * J.DEG), back = face < 0, side = back && A.back ? A.back : A.front, C = side.at ? side.at(t) : side;
  // both faces share the height; a very wide picture is held inside the frame's width
  const fit = c => Math.min(H * P.size / c.h, W * 0.9 * P.size / c.w), s = fit(C), cw = C.w * s, ch = C.h * s;
  const stickLen = P.stick ? H * 0.11 : 0, foot = H - stickLen + (P.stick ? 0 : H * 0.01), hand = H * 1.12;
  const room = Math.max(0, W / 2 - cw / 2 - W * 0.03), x = W / 2 + pose.side * Math.min(room, W * 0.29) + pose.x * W;
  // a real card never gets thinner than its paper; an unpainted back shows the picture mirrored
  const thin = Math.max(0.02, Math.abs(face)), sx = back && !A.back ? -thin : thin;
  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.translate(x, hand + (1 - pose.up) * (ch + stickLen + H * 0.15)); ctx.rotate(pose.rot * J.DEG);
  ctx.translate(0, foot - hand + pose.y * ch); ctx.rotate(pose.lean * J.DEG);
  const put = (img, dx, dy, m = 0) => { ctx.save(); ctx.translate(dx, dy); ctx.scale(sx, 1); ctx.drawImage(img, -cw / 2 - m * s, -ch - m * s, cw + m * 2 * s, ch + m * 2 * s); ctx.restore(); };
  ctx.globalAlpha = 0.34; put(C.shadow, H * 0.012, H * 0.014, C.sm); ctx.globalAlpha = 1;
  if (P.stick) {                                           // a flat wooden stick glued behind the card
    const sw = H * 0.017, top = -ch * 0.4, len = ch * 0.4 + H * 0.6, g = ctx.createLinearGradient(-sw / 2, 0, sw / 2, 0);
    g.addColorStop(0, '#e6c48f'); g.addColorStop(0.55, '#d3a868'); g.addColorStop(1, '#a87a42');
    ctx.fillStyle = g; ctx.fillRect(-sw / 2, top, sw, len);
  }
  put(C.card, 0, 0);
  if (thin < 0.98) { ctx.globalAlpha = 0.3 * (1 - thin); put(C.shade, 0, 0); }   // darker as it turns away from the light
  ctx.restore();
};
})();
