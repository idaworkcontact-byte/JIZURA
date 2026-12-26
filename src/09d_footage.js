/* ============================================================
   JIZURA — 自分の動画・写真 (footage): the user's own clips and pictures under, inside and between the lyrics
   Settings live in project.footage (→ plan.footage); the files stay outside the plan, in J.footage.clips.
   Every cut of the plan becomes a scene:
     fill     the words are windows onto a clip, on black           split    panels of different clips open one after another
     title    a big headline over a clip                            caption  a clip with the words small below
   and has a way in (cut / flash / tiles / leak / dissolve / slide) and a slow camera move.
   A storyboard (board) read from a reference video gives the order; without one a default order is used.
   ============================================================ */
(() => {
'use strict';
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const clamp = J.clamp, E = J.E;
J.FOOTAGE_MODES = ['auto', 'fill', 'split', 'title', 'caption'];
J.FOOTAGE_MOVES = ['auto', 'still', 'in', 'out', 'pan'];
J.FOOTAGE_TRANS = ['auto', 'cut', 'flash', 'tiles', 'leak', 'dissolve', 'slide'];
J.FOOTAGE_GRADES = ['none', 'cinema', 'mono'];
J.FOOTAGE_MAX = 12;
J.defaultFootage = () => ({ on: true, mode: 'auto', move: 'auto', trans: 'auto', grade: 'cinema', board: null });
/* storyboard entries: m scene ('fill' | 'split' | 'full'), t way in, z zoom per second, x / y drift per second (shares of the frame) */
J.cleanBoard = b => {
  if (!Array.isArray(b)) return null;
  const num = (v, m) => (Number.isFinite(v) ? clamp(v, -m, m) : 0);
  const o = b.slice(0, 40).filter(e => e && typeof e === 'object').map(e => ({ m: ['fill', 'split'].includes(e.m) ? e.m : 'full', t: J.FOOTAGE_TRANS.includes(e.t) && e.t !== 'auto' ? e.t : 'cut', d: e.d === -1 ? -1 : 1, z: num(e.z, 0.25), x: num(e.x, 0.3), y: num(e.y, 0.3) }));
  return o.length ? o : null;
};
J.cleanFootage = p => {
  const o = J.defaultFootage(); if (!p || typeof p !== 'object') return o;
  if (typeof p.on === 'boolean') o.on = p.on;
  for (const [k, list] of [['mode', J.FOOTAGE_MODES], ['move', J.FOOTAGE_MOVES], ['trans', J.FOOTAGE_TRANS], ['grade', J.FOOTAGE_GRADES]]) if (list.includes(p[k])) o[k] = p[k];
  o.board = J.cleanBoard(p.board);
  return o;
};
const DEFAULT_BOARD = [['fill', 'cut'], ['fill', 'cut'], ['fill', 'cut'], ['split', 'cut'], ['split', 'cut'], ['full', 'flash', 0.04], ['full', 'tiles', 0], ['full', 'cut', -0.03], ['full', 'leak', 0.04], ['full', 'dissolve', 0]].map(([m, t, z = 0]) => ({ m, t, d: 1, z, x: 0, y: 0 }));

/* ---------------- the files ---------------- */
// clip: { id, name, kind: 'video' | 'image', el, w, h, dur, poster }
J.footage = { clips: [], onFrame: null };
J.openFootage = async (file, id) => {
  const isVid = /^video\//i.test(file.type || '') || /\.(mp4|webm|mov|m4v)$/i.test(file.name || ''), url = URL.createObjectURL(file);
  const clip = { id, name: file.name || '', kind: isVid ? 'video' : 'image', el: null, w: 0, h: 0, dur: 0, poster: null, url };
  const loaded = (el, ok, go) => new Promise((yes, no) => { const tm = setTimeout(() => no(new Error('timeout')), 30000), end = f => () => { clearTimeout(tm); f(); }; el.addEventListener(ok, end(yes), { once: true }); el.addEventListener('error', end(() => no(new Error('open'))), { once: true }); go(); });
  try {
    if (isVid) {
      const v = clip.el = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.loop = true;
      await loaded(v, 'loadeddata', () => { v.src = url; v.load(); });
      clip.w = v.videoWidth; clip.h = v.videoHeight; clip.dur = isFinite(v.duration) ? v.duration : 0;
      v.addEventListener('seeked', () => { if (J.footage.onFrame) J.footage.onFrame(); });
    } else {
      const img = new Image(); await loaded(img, 'load', () => { img.src = url; });
      // pictures straight from a phone are far larger than any frame: keep a copy at a useful size
      const k = Math.min(1, 2560 / Math.max(img.naturalWidth, img.naturalHeight)), c = mk(img.naturalWidth * k, img.naturalHeight * k);
      const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height);
      clip.el = c; clip.w = c.width; clip.h = c.height;
    }
    if (!(clip.w > 0 && clip.h > 0)) throw new Error('open');
    const k = 320 / Math.max(clip.w, clip.h); clip.poster = mk(clip.w * k, clip.h * k); clip.poster.getContext('2d').drawImage(clip.el, 0, 0, clip.poster.width, clip.poster.height);
    return clip;
  } catch (e) { J.closeFootage(clip); throw e; }
  finally { if (!isVid) URL.revokeObjectURL(url); }
};
J.closeFootage = clip => { if (clip.kind === 'video' && clip.el) { try { clip.el.pause(); clip.el.removeAttribute('src'); clip.el.load(); } catch (e) {} } if (clip.url) URL.revokeObjectURL(clip.url); };
J.footageOn = plan => !!(plan && plan.footage && plan.footage.on && J.footage.clips.length && !plan.keyBg);

/* ---------------- the scenes of a plan ---------------- */
const cache = new WeakMap();
J.footageScenes = plan => {
  const n = J.footage.clips.length, F = plan.footage, was = cache.get(plan);
  if (was && was.n === n && was.F === F) return was.list;
  const board = F.board || DEFAULT_BOARD, list = []; let clip = 0;
  plan.cuts.forEach((cut, i) => {
    const b = board[i % board.length], p = list[i - 1], plain = cut.layout === 'interlude';
    const kind = F.mode !== 'auto' ? F.mode : b.m !== 'full' ? b.m : b.t === 'flash' || !p || p.mode === 'fill' || p.mode === 'split' ? 'title' : 'caption';
    const mode = plain ? 'bare' : cut.layout === 'title' ? 'title' : kind;
    const joined = !!p && p.mode === mode && (mode === 'split' || (mode === 'fill' && p.cut.line === cut.line)) && cut.start - p.cut.end < 0.3 && !(mode === 'split' && p.run >= 3);
    const s = { cut, i, mode, run: joined ? p.run + 1 : 1, start: joined ? p.start : cut.start, d: b.d, z: b.z, x: b.x, y: b.y };
    s.trans = joined || !p || mode === 'split' || cut.start - p.cut.end > 0.3 ? 'cut' : F.trans === 'auto' ? b.t : F.trans;
    if (F.move !== 'auto') Object.assign(s, { z: F.move === 'in' ? 0.05 : F.move === 'out' ? -0.05 : 0, x: F.move === 'pan' ? 0.05 * (i % 2 ? -1 : 1) : 0, y: 0 });
    if (joined) s.clips = p.clips; else { const k = mode === 'split' ? 3 : 1; s.clips = Array.from({ length: k }, (_, q) => (clip + q) % n); clip = (clip + k) % n; }
    if (joined) { s.z = p.z; s.x = p.x; s.y = p.y; }
    s.end = cut.end; if (joined) for (let q = i - 1; q >= 0 && list[q].start === s.start; q--) list[q].end = s.end;
    s.tdur = Math.min({ flash: 0.45, tiles: 0.5, leak: 0.5, dissolve: 0.4, slide: 0.4 }[s.trans] || 0, cut.dur * 0.6);
    list.push(s);
  });
  cache.set(plan, { n, F, list });
  return list;
};
const sceneAt = (plan, t) => {                             // the scene on screen; between two cuts the last one stays, without its words
  const L = J.footageScenes(plan); let r = null;
  for (const s of L) { if (s.cut.start > t) break; r = s; }
  return r ? { s: r, words: t < r.cut.end } : null;
};
const clipsAt = (plan, t) => {
  const at = sceneAt(plan, t); if (!at) return [0];
  const p = J.footageScenes(plan)[at.s.i - 1], use = new Set(at.s.clips);
  if (p && t - at.s.cut.start < at.s.tdur) p.clips.forEach(k => use.add(k));
  return [...use];
};
/* a clip runs on the song's clock (looping), so preview and export show the same picture at the same time */
const clipTime = (c, t) => (c.dur > 0.1 ? ((t % c.dur) + c.dur) % c.dur : 0);
/* export: wait until every clip of this frame shows the right picture */
J.prepareFootage = async (plan, t, signal) => {
  if (!J.footageOn(plan)) return;
  await Promise.all(clipsAt(plan, t).map(k => J.footage.clips[k]).filter(c => c && c.kind === 'video').map(c => new Promise((ok, no) => {
    const v = c.el, want = Math.min(clipTime(c, t) + 1e-3, Math.max(0, c.dur - 0.03));
    if (!v.paused) v.pause();
    if (Math.abs(v.currentTime - want) < 2e-3 && v.readyState >= 2 && !v.seeking) return ok();
    const end = f => { clearTimeout(tm); v.removeEventListener('seeked', yes); v.removeEventListener('error', bad); if (signal) signal.removeEventListener('abort', yes); f(); };
    const fail = () => { const e = new Error(`素材の動画を読み込めませんでした：${c.name}`); e.jzFatal = true; no(e); };
    const yes = () => end(ok), bad = () => end(fail), tm = setTimeout(bad, 20000);
    v.addEventListener('seeked', yes); v.addEventListener('error', bad); if (signal) signal.addEventListener('abort', yes);
    v.currentTime = want;
  })));
};
/* preview: clips of the scene play along, the others rest. rate = speed of the song's clock */
J.syncFootage = (plan, t, playing, rate = 1) => {
  const on = J.footageOn(plan) ? new Set(clipsAt(plan, t)) : new Set();
  J.footage.clips.forEach((c, k) => {
    if (c.kind !== 'video') return;
    const v = c.el;
    if (!on.has(k)) { if (!v.paused) v.pause(); return; }
    const want = clipTime(c, t), off = Math.abs(v.currentTime - want), gap = Math.min(off, Math.abs(c.dur - off));
    if (playing) { if (v.playbackRate !== rate) v.playbackRate = rate; if (gap > 0.25 && !v.seeking) v.currentTime = want; if (v.paused) { const p = v.play(); if (p && p.catch) p.catch(() => {}); } }
    else { if (!v.paused) v.pause(); if (gap > 0.02 && !v.seeking) v.currentTime = Math.min(want, Math.max(0, c.dur - 0.03)); }
  });
};

/* ---------------- drawing (device pixels: w × h) ---------------- */
const lay = {}, layer = (k, w, h) => { const c = lay[k] || (lay[k] = mk(2, 2)); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, w, h); return x; };
const wash = (x, op, col, a, r) => { x.globalCompositeOperation = op; x.globalAlpha = a; x.fillStyle = col; x.fillRect(...r); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; };
/* one clip covering the box r = [x, y, w, h]; age = seconds since the scene began */
function putClip(x, k, r, s, age, grade, tint) {
  const c = J.footage.clips[k]; if (!c) return;
  const src = c.kind === 'video' && c.el.readyState < 2 ? c.poster : c.el, sw = c.kind === 'video' && src === c.el ? c.w : src.width, sh = c.kind === 'video' && src === c.el ? c.h : src.height;
  const len = Math.max(0.5, s.end - s.start), still = c.kind === 'image' && !s.z && !s.x && !s.y, z = still ? 0.03 : s.z;   // a still picture always moves a little
  const g = clamp(z * len, -0.3, 0.3), u = clamp(age / len), zoom = g >= 0 ? 1 + g * u : 1 - g * (1 - u);
  const dx = clamp(s.x * len, -0.2, 0.2), dy = clamp(s.y * len, -0.2, 0.2), room = 1 + Math.max(Math.abs(dx), Math.abs(dy));
  const f = Math.max(r[2] / sw, r[3] / sh) * zoom * room, w = sw * f, h = sh * f;
  const cx = r[0] + r[2] / 2 + dx * r[2] * (u - 0.5), cy = r[1] + r[3] / 2 + dy * r[3] * (u - 0.5);
  x.save(); x.beginPath(); x.rect(...r); x.clip(); x.imageSmoothingQuality = 'high';
  try { x.drawImage(src, cx - w / 2, cy - h / 2, w, h); } catch (e) {}
  if (tint) { wash(x, 'saturation', '#808080', 1, r); wash(x, 'soft-light', '#ffffff', 0.25, r); wash(x, 'multiply', tint, 1, r); wash(x, 'soft-light', tint, 0.5, r); }
  else if (grade === 'cinema') { wash(x, 'saturation', '#808080', 0.22, r); wash(x, 'soft-light', '#0b6f7c', 0.5, r); wash(x, 'overlay', '#7a6a62', 0.3, r); }
  else if (grade === 'mono') { wash(x, 'saturation', '#808080', 1, r); wash(x, 'overlay', '#777777', 0.4, r); }
  x.restore();
}
const heavy = plan => { const k = (plan.style.fonts.display || [])[0], f = J.FONTS[k]; return f && (f.weight >= 700 || f.kind === 'display' || f.user) ? k : 'gothic_black'; };
J.footageFonts = plan => (plan.footage && plan.footage.on ? [heavy(plan), 'gothic_med'] : []);
/* 1 … 3 rows of about the same length; words of spaced languages stay whole */
function rowsOf(text, most) {
  const t = String(text || '').trim(), words = /\s/.test(t) ? t.split(/\s+/) : null, len = [...t].length;
  const n = clamp(Math.ceil(len / most), 1, 3); if (n === 1) return [t];
  const parts = words && words.length >= n ? words : [...(J.chunkText && !words ? J.chunkText(t) : [t])], bits = parts.length >= n ? parts : [...t], sep = words && bits === words ? ' ' : '';
  // a short word without spaces breaks where a kanji / katakana follows hiragana, near the middle
  if (n === 2 && !sep && bits.length === len) {
    const c = [...t], at = c.map((_, i) => i).filter(i => i > 1 && i < len - 1 && /[\u3040-\u309f\u3001\u3002]/.test(c[i - 1]) && /[\u30a0-\u30ff\u3400-\u9fff]/.test(c[i])).sort((p, q) => Math.abs(p - len / 2) - Math.abs(q - len / 2))[0] || Math.ceil(len / 2);
    return [c.slice(0, at).join(''), c.slice(at).join('')];
  }
  const rows = [['']], size = r => [...r.join(sep)].length; rows[0] = [];
  for (const b of bits) { const r = rows[rows.length - 1]; if (r.length && rows.length < n && size(r) + [...b].length / 2 > len / n) rows.push([b]); else r.push(b); }
  return rows.map(r => r.join(sep));
}
/* rows set as large as the box allows → { rows, px, w, font } */
function setRows(x, font, rows, bw, bh, lead) {
  x.font = J.fontCSS(font, 100); const w = Math.max(...rows.map(r => x.measureText(r).width), 1), px = Math.min(bw / w * 100, bh / (rows.length * lead));
  return { rows, px, w: w * px / 100, css: J.fontCSS(font, px) };
}
const shade = (x, on, h) => { x.shadowColor = on ? 'rgba(0,0,0,0.55)' : 'transparent'; x.shadowBlur = on ? h * 0.02 : 0; x.shadowOffsetY = on ? h * 0.004 : 0; };

function drawScene(x, plan, s, t, w, h, words, key) {
  const lt = Math.max(0, t - s.cut.start), age = Math.max(0, t - s.start), F = plan.footage, full = [0, 0, w, h], tall = h > w, u = Math.min(w, h), text = s.cut.text || '';
  const font = heavy(plan);
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
  if (s.mode === 'fill') {
    if (!words || !text) return;
    const m = layer('fill' + key, w, h), S = setRows(m, font, rowsOf(text, tall ? 5 : 9), w * (tall ? 0.86 : 0.7), h * (tall ? 0.5 : 0.46), 1.06);
    const last = !J.footageScenes(plan)[s.i + 1] || J.footageScenes(plan)[s.i + 1].start !== s.start;
    putClip(m, s.clips[0], full, Object.assign({}, s, { x: s.x || 0.05 }), age, F.grade);
    wash(m, 'soft-light', '#ffffff', 0.35, full); wash(m, 'screen', '#5c5c5c', 1, full);      // dark footage still has to read as letters on black
    m.globalCompositeOperation = 'destination-in'; m.font = S.css; m.textAlign = 'center'; m.textBaseline = 'middle'; m.fillStyle = '#fff';
    // all rows in one go: destination-in keeps only what a single drawing covers
    const l = layer('mask' + key, w, h); l.font = S.css; l.textAlign = 'center'; l.textBaseline = 'middle'; l.fillStyle = '#fff';
    S.rows.forEach((r, i) => l.fillText(r, w / 2, h / 2 + (i - (S.rows.length - 1) / 2) * S.px * 1.06));
    m.drawImage(l.canvas, 0, 0); m.globalCompositeOperation = 'source-over';
    // words swap hard; the last one of the run fades away
    x.globalAlpha = last ? clamp((s.cut.end - t) / Math.min(0.5, s.cut.dur * 0.4)) : 1; x.drawImage(m.canvas, 0, 0); x.globalAlpha = 1;
    return;
  }
  if (s.mode === 'split') {
    // the middle panel lights up, then its neighbours open from behind it, one side after the other
    const T = Math.min(0.42, (s.end - s.start) * 0.16), tint = F.grade === 'cinema' ? ['#d9b196', null, '#c02638'] : [null, null, null];
    const a = tall ? h * 0.32 : w * 0.315, b = tall ? h * 0.68 : w * 0.685, L = tall ? h : w, box = (p, q) => (tall ? [0, p, w, q - p] : [p, 0, q - p, h]);
    const e1 = E.outCubic((age - T * 1.1) / T), e2 = E.outCubic((age - T * 2.3) / T);
    if (e1 > 0) { x.save(); x.beginPath(); x.rect(...box(a * (1 - e1), a)); x.clip(); putClip(x, s.clips[0], box(0, a), s, age, F.grade, tint[0]); x.restore(); }
    if (e2 > 0) { x.save(); x.beginPath(); x.rect(...box(b, b + (L - b) * e2)); x.clip(); putClip(x, s.clips[2], box(b, L), s, age, F.grade, tint[2]); x.restore(); }
    const glow = 1 - clamp(age / 0.22);
    if (glow > 0) { x.save(); x.shadowColor = '#fff'; x.shadowBlur = u * 0.06 * glow; x.fillStyle = '#fff'; x.fillRect(...box(a, b)); x.restore(); }
    x.globalAlpha = clamp(age / 0.12); putClip(x, s.clips[1], box(a, b), s, age, F.grade); x.globalAlpha = 1;
    if (glow > 0) wash(x, 'source-over', '#fff', glow * 0.6, box(a, b));
    if (words && text) {
      const S = setRows(x, font, rowsOf(text, tall ? 5 : 10), w * 0.84, h * (tall ? 0.22 : 0.3), 1.04);
      x.save(); x.globalAlpha = clamp(lt / 0.12); x.font = S.css; x.fillStyle = '#fff'; shade(x, true, h);
      S.rows.forEach((r, i) => x.fillText(r, w / 2, h / 2 + (i - (S.rows.length - 1) / 2) * S.px * 1.04)); x.restore();
    }
    return;
  }
  putClip(x, s.clips[0], full, s, age, F.grade);
  if (!words || s.mode === 'bare' || !text) return;
  if (s.mode === 'title') {
    wash(x, 'source-over', '#000', 0.34, full);
    let rows = rowsOf(text, tall ? 4 : 6); if (rows.length === 1 && [...text].length >= 5 && !/\s/.test(text)) rows = rowsOf(text, Math.ceil([...text].length / 2));
    const S = setRows(x, font, rows, w * (tall ? 0.78 : 0.62), h * (tall ? 0.34 : 0.5), 0.98), a = E.outCubic(lt / 0.45), step = rows.length > 1 ? S.px * 0.32 : 0;
    x.save(); x.globalAlpha = a; x.font = S.css; x.fillStyle = '#fff'; shade(x, true, h);
    // rows stand off to alternate sides and sit tight, like a logo
    rows.forEach((r, i) => x.fillText(r, w / 2 + (i % 2 ? step : -step), h * 0.48 + (i - (rows.length - 1) / 2) * S.px * 0.98 + (1 - a) * h * 0.015));
    const whole = s.cut.line >= 0 && plan.lines[s.cut.line] ? plan.lines[s.cut.line].text : s.cut.note || '';
    if (whole && whole !== text) { x.font = J.fontCSS('gothic_med', u * 0.034); x.globalAlpha = a * 0.9; x.fillText(whole, w / 2, h * 0.48 + rows.length * S.px * 0.49 + u * 0.09, w * 0.86); }
    x.restore();
    return;
  }
  // a soft shadow rising from the bottom keeps white words readable over clouds and white walls
  const g = x.createLinearGradient(0, h * (tall ? 0.55 : 0.6), 0, h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.55, 'rgba(0,0,0,0.5)'); g.addColorStop(1, 'rgba(0,0,0,0.62)');
  x.globalAlpha = clamp(lt / 0.2); x.fillStyle = g; x.fillRect(0, h * 0.5, w, h * 0.5); x.globalAlpha = 1;
  const S = setRows(x, 'gothic_med', rowsOf(text, tall ? 10 : 18), w * 0.84, u * 0.085 * rowsOf(text, tall ? 10 : 18).length * 1.3, 1.3);
  x.save(); x.globalAlpha = clamp(lt / 0.2); x.font = S.css; x.fillStyle = '#fff'; shade(x, true, h);
  S.rows.forEach((r, i) => x.fillText(r, w / 2, h * (tall ? 0.76 : 0.84) + (i - (S.rows.length - 1)) * S.px * 1.3)); x.restore();
}

/* a frame of the footage edit. ctx is any canvas context; everything is drawn in device pixels */
J.drawFootage = (ctx, plan, t) => {
  const w = ctx.canvas.width, h = ctx.canvas.height, at = sceneAt(plan, t);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none';
  if (!at) {                                               // before the first words: the first clip on its own
    const first = plan.cuts[0]; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
    putClip(ctx, 0, [0, 0, w, h], { start: 0, end: first ? first.start : plan.duration, z: 0.03, x: 0, y: 0 }, t, plan.footage.grade); ctx.restore(); return;
  }
  const s = at.s, L = J.footageScenes(plan), p = L[s.i - 1], k = s.tdur > 0 ? (t - s.cut.start) / s.tdur : 1;
  if (k >= 1 || !p) drawScene(ctx, plan, s, t, w, h, at.words, 'B');
  else {
    const A = layer('A', w, h), B = layer('B', w, h);
    drawScene(A, plan, p, Math.min(t, p.cut.end - 1e-3), w, h, true, 'A'); drawScene(B, plan, s, t, w, h, at.words, 'B');
    mix(ctx, A.canvas, B.canvas, k, s, w, h);
  }
  ctx.restore();
};
function mix(x, A, B, k, s, w, h) {
  const full = [0, 0, w, h];
  if (s.trans === 'flash') { x.drawImage(B, 0, 0); wash(x, 'source-over', '#fffdf0', Math.pow(1 - k, 1.6), full); return; }
  if (s.trans === 'dissolve') { x.drawImage(A, 0, 0); x.globalAlpha = E.inOutSine(k); x.drawImage(B, 0, 0); x.globalAlpha = 1; return; }
  if (s.trans === 'slide') { const e = E.inOutCubic(k), d = s.d; if (h > w) { x.drawImage(A, 0, -h * e * d); x.drawImage(B, 0, h * (1 - e) * d); } else { x.drawImage(A, -w * e * d, 0); x.drawImage(B, w * (1 - e) * d, 0); } return; }
  if (s.trans === 'leak') {                                // a warm light washes over the frame and the picture changes underneath
    x.drawImage(k < 0.45 ? A : B, 0, 0);
    const a = Math.sin(Math.PI * clamp(k)), cx = w * (s.d > 0 ? k * 1.3 - 0.15 : 1.15 - k * 1.3), g = x.createRadialGradient(cx, h * 0.6, 0, cx, h * 0.6, Math.max(w, h) * 0.75);
    g.addColorStop(0, '#ff8a6a'); g.addColorStop(0.45, '#e0244a'); g.addColorStop(1, '#30000c');
    x.globalCompositeOperation = 'screen'; x.globalAlpha = a; x.fillStyle = g; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; return;
  }
  // tiles: four slightly crooked pieces flash white and settle, one corner after another
  x.drawImage(A, 0, 0);
  const sk = 0.035, mx = w * 0.45, my = h * 0.5, C = [[0, 0], [w, 0], [w, h], [0, h]], T = [mx + w * sk, 0], R = [w, my + h * sk], Bm = [mx - w * sk, h], Lf = [0, my - h * sk], M = [mx, my];
  [[C[0], T, M, Lf], [Bm, M, R, C[2]], [C[3], Lf, M, Bm], [T, C[1], R, M]].forEach((q, i) => {
    const a = clamp((k - i * 0.17) / 0.4); if (a <= 0) return;
    x.save(); x.beginPath(); q.forEach((c, j) => (j ? x.lineTo(...c) : x.moveTo(...c))); x.closePath(); x.clip();
    const e = E.outCubic(a), c = [(q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2];
    x.translate(...c); x.scale(1 + 0.12 * (1 - e), 1 + 0.12 * (1 - e)); x.translate(-c[0], -c[1]); x.drawImage(B, 0, 0); x.restore();
    if (a < 1) { x.save(); x.beginPath(); q.forEach((v, j) => (j ? x.lineTo(...v) : x.moveTo(...v))); x.closePath(); x.globalAlpha = Math.pow(1 - a, 1.3); x.fillStyle = '#fff'; x.fill(); x.restore(); }
  });
}
})();
