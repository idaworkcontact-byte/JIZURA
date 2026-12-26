/* ============================================================
   JIZURA — 参考動画に寄せる (follow a reference video), part 1: what the video looks like
   Everything here runs on small copies of the frames inside the page; the video is never sent anywhere.
   J.scanReference(file) -> profile (plain numbers and colours: no picture, sound or words of the video are kept)
     tempo   length of a shot, share of very short ones      colour  background / text / accent of the main scenes
     layout  where the letters sit and how big they are      enter   how they come in during the first half second
     look    movement, colour fringe, grain, flashes, frames held, stroke weight and contrast of the letters
   ============================================================ */
(() => {
'use strict';
const clamp = J.clamp;
const RATE = 10, LOW = 128, STILL = 960;                    // samples per second / long side of the two frame sizes
const cdist = (a, b) => Math.sqrt((a[0] - b[0]) ** 2 * 0.9 + (a[1] - b[1]) ** 2 * 1.3 + (a[2] - b[2]) ** 2 * 0.8);
const median = a => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const upper = a => (a.length ? [...a].sort((x, y) => x - y)[Math.floor((a.length - 1) * 0.7)] : 0);      // outlined and small letters read too thin
const mean = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);

/* the flat colour a frame is built on, and how much of the frame it covers */
function bgOf(px, w, h) {
  const bins = new Uint32Array(4096), mx = w * 0.1, my = h * 0.1;
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) bins[(px[i] >> 4) << 8 | (px[i + 1] >> 4) << 4 | px[i + 2] >> 4] += x < mx || y < my || x >= w - mx || y >= h - my ? 2 : 1;
  let top = 0; for (let k = 1; k < 4096; k++) if (bins[k] > bins[top]) top = k;
  let c = [(top >> 8) * 16 + 8, (top >> 4 & 15) * 16 + 8, (top & 15) * 16 + 8], n = 0;
  for (let pass = 0; pass < 2; pass++) {
    let r = 0, g = 0, b = 0; n = 0;
    for (let i = 0; i < w * h * 4; i += 4) if (cdist([px[i], px[i + 1], px[i + 2]], c) < 34) { r += px[i]; g += px[i + 1]; b += px[i + 2]; n++; }
    if (n) c = [r / n, g / n, b / n];
  }
  return { c, share: n / (w * h) };
}
/* 0..255 per pixel: how far it is from that colour */
function inkOf(px, w, h, bg) {
  const o = new Uint8Array(w * h);
  for (let k = 0, i = 0; k < o.length; k++, i += 4) { const d = cdist([px[i], px[i + 1], px[i + 2]], bg); o[k] = d < 26 ? 0 : Math.min(255, (d - 26) * 1.5); }
  return o;
}
/* a small frame, ready to be compared */
J.refFrame = (img, t) => {
  const { data: px, width: w, height: h } = img, bg = bgOf(px, w, h), ink = inkOf(px, w, h, bg.c);
  let sum = 0, lum = 0; for (let k = 0, i = 0; k < ink.length; k++, i += 4) { sum += ink[k]; lum += px[i] * 0.2126 + px[i + 1] * 0.7152 + px[i + 2] * 0.0722; }
  return { t, w, h, px, bg: bg.c, share: bg.share, ink, amount: sum / 255 / ink.length, lum: lum / 255 / ink.length };
};
const isFlat = f => f.share > 0.34;
/* the drawing in 4 px cells: movement is read from this, so thin letters do not look more restless than heavy ones */
function coarse(f) {
  if (f.cells) return f.cells;
  const W = Math.ceil(f.w / 4), o = new Float32Array(W * Math.ceil(f.h / 4));
  for (let y = 0, k = 0; y < f.h; y++) for (let x = 0; x < f.w; x++, k++) o[(y >> 2) * W + (x >> 2)] += f.ink[k];
  return (f.cells = o);
}
function shift(A, B) {
  const a = coarse(A), b = coarse(B); let lo = 0, hi = 0; for (let k = 0; k < a.length; k++) { lo += Math.min(a[k], b[k]); hi += Math.max(a[k], b[k]); }
  return hi < A.ink.length * 255 * 0.0025 ? 0 : 1 - lo / hi;
}
/* overlap of the drawn parts of two frames (1 = same) */
function overlap(A, B) {
  let lo = 0, hi = 0; for (let k = 0; k < A.ink.length; k++) { const a = A.ink[k], b = B.ink[k]; if (a < b) { lo += a; hi += b; } else { lo += b; hi += a; } }
  return hi < A.ink.length * 255 * 0.0025 ? 1 : lo / hi;
}
function pixelDiff(A, B) { let s = 0; for (let i = 0; i < A.px.length; i += 4) s += Math.abs(A.px[i] - B.px[i]) + Math.abs(A.px[i + 1] - B.px[i + 1]) + Math.abs(A.px[i + 2] - B.px[i + 2]); return s / (A.px.length / 4) / 765; }
const step = (A, B) => (isFlat(A) && isFlat(B) ? Math.max(clamp(cdist(A.bg, B.bg) / 110), 1 - overlap(A, B)) : clamp(pixelDiff(A, B) * 4.5));

/* shot boundaries: places where the picture two samples back has nothing to do with the one coming up,
   and more so than the picture around them (letters that keep moving do not count as cuts) */
J.refShots = frames => {
  const n = frames.length, shots = [];
  if (n < 4) return n ? [{ a: 0, b: n }] : [];
  const near = [0], far = [0];
  for (let i = 1; i < n; i++) { near.push(step(frames[i - 1], frames[i])); far.push(step(frames[Math.max(0, i - 2)], frames[Math.min(n - 1, i + 1)])); }
  const score = near.map((d, i) => d * 0.6 + far[i] * 0.4), cuts = [0];
  for (let i = 2; i < n - 1; i++) {
    if (score[i] < 0.42 || score[i] < score[i - 1] || score[i] <= score[i + 1] || (i > 1 && score[i] < score[i - 2])) continue;
    const around = []; for (let k = Math.max(1, i - 7); k <= Math.min(n - 1, i + 7); k++) if (Math.abs(k - i) > 1) around.push(score[k]);
    if (score[i] < median(around) + 0.16) continue;
    if (i - cuts[cuts.length - 1] < 3) { if (cuts.length > 1 && score[i] > score[cuts[cuts.length - 1]]) cuts[cuts.length - 1] = i; continue; }
    cuts.push(i);
  }
  cuts.forEach((a, k) => shots.push({ a, b: k + 1 < cuts.length ? cuts[k + 1] : n }));
  return shots;
};

/* connected parts of a mask after thickening it by r pixels */
function parts(mask, w, h, r) {
  let m = mask;
  if (r > 0) {
    const t = new Uint8Array(w * h); m = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0, last = -1e9; x < w; x++) { if (mask[y * w + x]) { last = x; for (let q = Math.max(0, x - r); q <= x; q++) t[y * w + q] = 1; } else if (x - last <= r) t[y * w + x] = 1; }
    for (let x = 0; x < w; x++) for (let y = 0, last = -1e9; y < h; y++) { if (t[y * w + x]) { last = y; for (let q = Math.max(0, y - r); q <= y; q++) m[q * w + x] = 1; } else if (y - last <= r) m[y * w + x] = 1; }
  }
  const seen = new Uint8Array(w * h), st = new Int32Array(w * h), out = [];
  for (let s = 0; s < w * h; s++) {
    if (!m[s] || seen[s]) continue;
    let top = 0, x0 = w, x1 = 0, y0 = h, y1 = 0, area = 0; st[top++] = s; seen[s] = 1;
    while (top) {
      const p = st[--top], x = p % w, y = (p - x) / w;
      if (mask[p]) { area++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      if (x > 0 && m[p - 1] && !seen[p - 1]) { seen[p - 1] = 1; st[top++] = p - 1; }
      if (x < w - 1 && m[p + 1] && !seen[p + 1]) { seen[p + 1] = 1; st[top++] = p + 1; }
      if (y > 0 && m[p - w] && !seen[p - w]) { seen[p - w] = 1; st[top++] = p - w; }
      if (y < h - 1 && m[p + w] && !seen[p + w]) { seen[p + w] = 1; st[top++] = p + w; }
    }
    if (area) out.push({ x0, x1, y0, y1, w: x1 - x0 + 1, h: y1 - y0 + 1, area });
  }
  return out;
}
const wmedian = (list, val, wt) => { const s = [...list].sort((a, b) => val(a) - val(b)), tot = s.reduce((a, x) => a + wt(x), 0); let acc = 0; for (const x of s) { acc += wt(x); if (acc >= tot / 2) return val(x); } return 0; };

/* one settled frame at reading size: where the letters are, how big, how heavy, and the finish on top of them.
   place = [amount, width, height, centre x, centre y, letter size, number of groups, upright], each 0..1 */
J.refStill = img => {
  const { data: px, width: w, height: h } = img, bg = bgOf(px, w, h), ink = inkOf(px, w, h, bg.c), side = Math.min(w, h);
  const mask = new Uint8Array(w * h); let n = 0;
  for (let k = 0; k < mask.length; k++) if (ink[k] > 90) { mask[k] = 1; n++; }
  const out = { bg: bg.c, share: bg.share, cover: n / mask.length, place: null, face: null, colours: colours(px, ink, bg.c), fringe: 0, grain: grain(px, w, h, bg.c) };
  const main = out.colours.find(o => J.contrast(hexOf(o.c), hexOf(bg.c)) >= 3);
  out.fringe = fringe(px, w, h, ink, bg.c, main && main.c);
  // letters on a plain ground, not footage that happens to have a large dark or bright area
  const solid = out.colours.slice(0, 2).reduce((a, o) => a + o.n, 0);
  if (bg.share < 0.34 || (bg.share < 0.72 && solid < 0.6) || n < mask.length * 0.002) return out;
  const col = new Float64Array(w), row = new Float64Array(h);
  for (let y = 0, k = 0; y < h; y++) for (let x = 0; x < w; x++, k++) if (mask[k]) { col[x]++; row[y]++; }
  const span = a => { let acc = 0, lo = 0, hi = a.length - 1; for (let i = 0; i < a.length; i++) { acc += a[i]; if (acc < n * 0.02) lo = i; if (acc < n * 0.98) hi = i; } return [lo / a.length, hi / a.length]; };
  const [x0, x1] = span(col), [y0, y1] = span(row);
  const fine = parts(mask, w, h, Math.max(1, Math.round(side * 0.006))).filter(p => p.area > side * side * 0.00006);
  if (!fine.length) return out;
  const wide = parts(mask, w, h, Math.max(2, Math.round(side * 0.022))), size = wmedian(fine, p => Math.min(p.w, p.h), p => p.area);
  const upright = wide.reduce((a, p) => a + Math.log2(p.h / p.w) * p.area, 0) / wide.reduce((a, p) => a + p.area, 0);
  out.place = [Math.sqrt(out.cover), x1 - x0, y1 - y0, (x0 + x1) / 2, (y0 + y1) / 2, size / side, Math.log2(fine.length) / 8, 0.5 + upright / 6].map(v => +clamp(v).toFixed(3));
  out.small = fine.filter(p => Math.min(p.w, p.h) < size * 0.4).length;
  if (out.colours[0] && out.colours[0].n > 0.4) out.face = strokes(mask, w, h, fine, side * 0.09);   // letters filled with a picture have no clean edges
  return out;
};
/* stroke widths of the big letters: { weight: upright stroke / letter size, contrast: upright / thin level stroke — over 2 for mincho } */
function strokes(mask, w, h, all, least) {
  // single letters only: about as wide as high and neither hollow nor solid (plates, frames and joined words are not)
  const list = all.filter(p => p.w < p.h * 1.7 && p.h < p.w * 1.7 && Math.max(p.w, p.h) > least && p.area > p.w * p.h * 0.12 && p.area < p.w * p.h * 0.68);
  if (list.length < 2) return null;
  const size = median(list.map(p => Math.max(p.w, p.h))), hor = [], ver = [], max = size * 0.45;
  for (const p of list) {
    for (let y = p.y0; y <= p.y1; y += 2) for (let x = p.x0, run = 0; x <= p.x1 + 1; x++) { if (x <= p.x1 && mask[y * w + x]) run++; else { if (run > 1 && run < max) hor.push(run); run = 0; } }
    for (let x = p.x0; x <= p.x1; x += 2) for (let y = p.y0, run = 0; y <= p.y1 + 1; y++) { if (y <= p.y1 && mask[y * w + x]) run++; else { if (run > 1 && run < max) ver.push(run); run = 0; } }
  }
  if (hor.length < 60 || ver.length < 60) return null;
  const q = (a, f) => { const s = a.sort((x, y) => x - y); return s[Math.floor(s.length * f)]; };
  return { weight: +(q(hor, 0.35) / size).toFixed(3), contrast: +(q(hor, 0.5) / q(ver, 0.25)).toFixed(3) };
}
/* the colours drawn on the background, largest first; anti-aliased edges fall in with their neighbours */
function colours(px, ink, bg) {
  const bins = new Map(); let tot = 0;
  for (let k = 0, i = 0; k < ink.length; k++, i += 4) if (ink[k] > 60) { const q = (px[i] >> 5) << 6 | (px[i + 1] >> 5) << 3 | px[i + 2] >> 5; let e = bins.get(q); if (!e) bins.set(q, e = [0, 0, 0, 0]); e[0] += px[i]; e[1] += px[i + 1]; e[2] += px[i + 2]; e[3]++; tot++; }
  const out = [];
  for (const e of [...bins.values()].sort((a, b) => b[3] - a[3])) {
    const c = [e[0] / e[3], e[1] / e[3], e[2] / e[3]], near = out.find(o => cdist(o.c, c) < 46);
    if (near) near.n += e[3]; else out.push({ c, n: e[3] });
  }
  return out.map(o => ({ c: o.c.map(Math.round), n: o.n / Math.max(1, tot) })).filter(o => o.n > 0.012).sort((a, b) => b.n - a.n).slice(0, 8);
}
/* colour fringe: right beside the letters, the share of pixels whose colour is no blend of the letters and the background */
function fringe(px, w, h, ink, bg, fg) {
  if (!fg) return 0;
  const ax = [fg[0] - bg[0], fg[1] - bg[1], fg[2] - bg[2]], len2 = ax[0] ** 2 + ax[1] ** 2 + ax[2] ** 2; if (len2 < 6000) return 0;
  const isFg = i => cdist([px[i], px[i + 1], px[i + 2]], fg) < 40, R = Math.max(2, Math.round(w / 160)); let off = 0, n = 0;
  for (let y = 0; y < h; y += 2) for (let x = R; x < w - R; x++) {
    const k = y * w + x, i = k * 4; if (!isFg(i)) continue;
    for (const d of [-1, 1]) {
      if (isFg(i + d * 4)) continue;                          // only at the edge of a letter, looking outwards
      n++;
      for (let q = 1; q <= R; q++) {
        const j = i + d * q * 4, v = [px[j] - bg[0], px[j + 1] - bg[1], px[j + 2] - bg[2]], t = clamp((v[0] * ax[0] + v[1] * ax[1] + v[2] * ax[2]) / len2);
        if (Math.hypot(v[0] - ax[0] * t, v[1] - ax[1] * t, v[2] - ax[2] * t) > 58) { off++; break; }
      }
    }
  }
  return n > 80 ? +(off / n).toFixed(3) : 0;
}
/* fine noise on the flat background */
function grain(px, w, h, bg) {
  let s = 0, n = 0; const L = i => px[i] * 0.3 + px[i + 1] * 0.6 + px[i + 2] * 0.1;
  for (let y = 1; y < h - 1; y += 2) for (let x = 1; x < w - 1; x += 2) {
    const i = (y * w + x) * 4; if (cdist([px[i], px[i + 1], px[i + 2]], bg) > 24) continue;
    const e = L(i) * 2 - (L(i - 4) + L(i + 4) + L(i - w * 4) + L(i + w * 4)) / 2; s += Math.abs(e); n++;
  }
  return n > 200 ? +(s / n / 2).toFixed(3) : 0;
}

/* how the drawing of a shot comes in, against the frame it settles to: amount and overlap at 0.1 … 0.4 s,
   then the sideways / upward offset of its centre at the first of them. All 0..1 */
J.refEnter = (frames, settled) => {
  const S = settled, cen = f => { let x = 0, y = 0, n = 0; for (let k = 0; k < f.ink.length; k++) { const v = f.ink[k]; if (v) { n += v; x += v * (k % f.w); y += v * Math.floor(k / f.w); } } return n ? [x / n / f.w, y / n / f.h] : null; };
  if (S.amount < 0.004) return null;
  const v = [], c0 = cen(S), at = frames.slice(0, 4); while (at.length < 4) at.push(S);
  for (const f of at) v.push(clamp(f.amount / S.amount / 2), overlap(f, S));
  const c1 = at.map(cen).find(Boolean) || c0;
  v.push(clamp(0.5 + (c1[0] - c0[0])), clamp(0.5 + (c1[1] - c0[1])));
  return v.map(x => +x.toFixed(3));
};

/* ---- how the footage of a video is handled: J.cleanBoard entries, one per shot ---- */
const boxOf = f => f.w * f.h, chan = (f, c) => { let s = 0; for (let i = c; i < f.px.length; i += 4) s += f.px[i]; return s / boxOf(f) / 255; };
/* panels side by side (or stacked): two straight seams that run through the whole frame */
function seams(f, tall) {
  const L = tall ? f.h : f.w, C = tall ? f.w : f.h, at = [];
  const v = (l, c) => (tall ? l * f.w + c : c * f.w + l) * 4, d = (a, b) => Math.abs(f.px[a] - f.px[b]) + Math.abs(f.px[a + 1] - f.px[b + 1]) + Math.abs(f.px[a + 2] - f.px[b + 2]);
  for (let l = Math.round(L * 0.12); l < L * 0.88; l++) { let n = 0; for (let c = 0; c < C; c++) if (d(v(l - 1, c), v(l + 1, c)) > 66) n++; if (n > C * 0.86) { if (at.length && l - at[at.length - 1] < 5) at[at.length - 1] = l; else at.push(l); } }
  return at.length === 2 && at[1] - at[0] > L * 0.18;
}
/* letters standing alone on a plain ground: the edge of the frame is empty */
function island(f) {
  let n = 0, all = 0; for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) if (x < 2 || y < 2 || x >= f.w - 2 || y >= f.h - 2) { all++; if (f.ink[y * f.w + x] > 60) n++; }
  return f.share > 0.55 && n < all * 0.03;
}
/* the way from A (before) to B (after) through the frames between them */
function wayIn(A, mids, B) {
  const red = f => chan(f, 0) - (chan(f, 1) + chan(f, 2)) / 2, base = Math.max(A.lum, B.lum), gap = pixelDiff(A, B);
  if (mids.some(f => f.lum > 0.72 && f.lum > base + 0.2)) return { t: 'flash' };
  if (mids.some(f => red(f) > Math.max(red(A), red(B)) + 0.13)) return { t: 'leak' };
  if (gap < 0.06) return { t: 'cut' };
  let soft = 0, tiles = 0, slide = 0, dir = 1;
  for (const f of mids) {
    // a blend of both pictures all over the frame, or each block taken from one of them (or white)?
    let ab = 0, bb = 0; for (let i = 0; i < f.px.length; i += 4) for (let c = 0; c < 3; c++) { const d = B.px[i + c] - A.px[i + c]; ab += (f.px[i + c] - A.px[i + c]) * d; bb += d * d; }
    const k = ab / Math.max(1, bb); let res = 0; for (let i = 0; i < f.px.length; i += 4) for (let c = 0; c < 3; c++) res += Math.abs(f.px[i + c] - A.px[i + c] - k * (B.px[i + c] - A.px[i + c]));
    if (k > 0.15 && k < 0.85 && res / boxOf(f) / 765 < gap * 0.35) { soft++; continue; }
    let a = 0, b = 0, w = 0, n = 0; const S = 8;
    for (let y = 0; y + S <= f.h; y += S) for (let x = 0; x + S <= f.w; x += S) {
      let da = 0, db = 0, lum = 0; for (let q = 0; q < S; q += 2) for (let p = 0; p < S; p += 2) { const i = ((y + q) * f.w + x + p) * 4; for (let c = 0; c < 3; c++) { da += Math.abs(f.px[i + c] - A.px[i + c]); db += Math.abs(f.px[i + c] - B.px[i + c]); lum += f.px[i + c]; } }
      da /= 48; db /= 48; lum /= 48; n++; if (Math.min(da, db) < 22) { if (da < db) a++; else b++; } else if (lum > 225) w++;
    }
    if (a > n * 0.12 && b + w > n * 0.12 && a + b + w > n * 0.8) { tiles++; continue; }
    // the old picture leaves sideways while the new one follows it: clearly closer than either picture standing still
    const rest = Math.min(pixelDiff(f, A), pixelDiff(f, B));
    for (const s of [-1, 1]) for (let q = 2; q <= 8; q++) {
      const off = Math.round(f.w * q / 10); let e = 0, m = 0;
      for (let y = 0; y < f.h; y += 3) for (let x = 0; x < f.w; x += 3) { const xa = x + s * off, src = xa >= 0 && xa < f.w ? A : B, xs = src === A ? xa : xa - s * f.w, i = (y * f.w + x) * 4, j = (y * f.w + xs) * 4; e += Math.abs(f.px[i] - src.px[j]) + Math.abs(f.px[i + 1] - src.px[j + 1]) + Math.abs(f.px[i + 2] - src.px[j + 2]); m++; }
      if (e / m / 765 < Math.min(gap * 0.4, rest * 0.55)) { slide++; dir = s; q = 9; }
    }
  }
  return soft >= 2 || (soft && soft === mids.length) ? { t: 'dissolve' } : tiles ? { t: 'tiles' } : slide ? { t: 'slide', d: dir } : { t: 'cut' };
}
/* camera move from A to B: zoom and drift (shares of the frame) that explain B best; moving people alone do not count */
function camera(A, B) {
  const g = f => f.grey || (f.grey = Float32Array.from({ length: boxOf(f) }, (_, k) => f.px[k * 4] * 0.3 + f.px[k * 4 + 1] * 0.6 + f.px[k * 4 + 2] * 0.1)), a = g(A), b = g(B), w = A.w, h = A.h;
  const err = (z, dx, dy) => {
    let e = 0, n = 0;
    for (let y = 8; y < h - 8; y += 2) for (let x = 8; x < w - 8; x += 2) {
      const sx = (x - w / 2 - dx) / z + w / 2, sy = (y - h / 2 - dy) / z + h / 2, x0 = Math.floor(sx), y0 = Math.floor(sy); if (x0 < 0 || y0 < 0 || x0 >= w - 1 || y0 >= h - 1) continue;
      const u = sx - x0, v = sy - y0, k = y0 * w + x0, s = (a[k] * (1 - u) + a[k + 1] * u) * (1 - v) + (a[k + w] * (1 - u) + a[k + w + 1] * u) * v;
      e += Math.min(40, Math.abs(s - b[y * w + x])); n++;
    }
    return e / Math.max(1, n);
  };
  const e0 = err(1, 0, 0); let best = [1, 0, 0], be = e0;
  for (const z of [0.92, 0.96, 1, 1.04, 1.08]) for (let R = z === 1 ? 22 : 6, dy = -R; dy <= R; dy += 2) for (let dx = -R; dx <= R; dx += 2) { const e = err(z, dx, dy); if (e < be) { be = e; best = [z, dx, dy]; } }
  for (const [sz, sd] of [[0.02, 1], [0.01, 0.5]]) { const [z, x, y] = best; for (const p of [-1, 0, 1]) for (const q of [-1, 0, 1]) for (const r of [-1, 0, 1]) { const c = [z + p * sz, x + q * sd, y + r * sd], e = err(...c); if (e < be) { be = e; best = c; } } }
  return e0 > 1.2 && be < e0 * 0.72 ? { z: best[0] - 1, x: best[1] / w, y: best[2] / h } : { z: 0, x: 0, y: 0 };
}
J.refBoard = windows => {
  const out = [];
  for (const fr of windows) {
    const ss = J.refShots(fr);
    ss.forEach((s, k) => {
      const n = s.b - s.a, mid = fr[Math.min(s.b - 1, s.a + Math.max(1, Math.round(n * 0.6)))];
      if (mid.amount < 0.004) return;                        // an empty moment
      const m = island(mid) ? 'fill' : seams(mid, mid.h > mid.w) ? 'split' : 'full', e = { m, t: 'cut', d: 1, z: 0, x: 0, y: 0 };
      if (k > 0 && m === 'full') {
        const p = ss[k - 1], ia = Math.max(p.a, s.a - 4), ib = Math.min(s.b - 1, s.a + 4);
        Object.assign(e, wayIn(fr[ia], fr.slice(ia + 1, ib), fr[ib]));
      }
      if (m === 'full' && n >= 6) {                          // away from both cuts, over up to a second
        const a = s.a + Math.min(4, n >> 2), b = Math.min(s.b - 2, a + RATE), sec = (b - a) / RATE;
        if (sec >= 0.3) {
          // a steady move is about half done at half time; a jump is a leftover of the cut, not a camera move
          const c = camera(fr[a], fr[b]), half = c.z || c.x || c.y ? camera(fr[a], fr[(a + b) >> 1]) : c;
          for (const q of ['z', 'x', 'y']) if (half[q] / c[q] > 0.2 && half[q] / c[q] < 0.8) e[q] = +(c[q] / sec).toFixed(3);
        }
      }
      out.push(e);
    });
  }
  return out.slice(0, 40);
};

/* small frames (in order, RATE per second) + a few reading-size frames -> profile */
J.refProfile = ({ windows, stills, hold, duration, width, height, crop }) => {
  const shots = []; let flashes = 0, secs = 0, turns = 0, pairs = 0; const moves = [];
  for (const fr of windows) {
    secs += fr.length / RATE;
    const ss = J.refShots(fr);
    for (let i = 1; i < fr.length - 2; i++) if (fr[i].lum > 0.55 && fr[i].lum > fr[i - 1].lum + 0.3 && Math.min(fr[i + 1].lum, fr[i + 2].lum) < fr[i].lum - 0.3) flashes++;
    ss.forEach((s, k) => {
      const mid = fr[Math.min(s.b - 1, s.a + Math.max(1, Math.round((s.b - s.a) * 0.6)))];
      const o = { len: (s.b - s.a) / RATE, whole: k > 0 && k < ss.length - 1, frame: mid, enter: k > 0 && s.b - s.a >= 6 && isFlat(mid) ? J.refEnter(fr.slice(s.a, s.a + 4), mid) : null };
      for (let i = s.a + 4; i < s.b - 3; i++) moves.push(isFlat(fr[i]) && isFlat(fr[i - 1]) ? shift(fr[i - 1], fr[i]) : clamp(pixelDiff(fr[i - 1], fr[i]) * 4.5));
      if (k > 0) { pairs++; if (cdist(shots[shots.length - 1].frame.bg, mid.bg) > 60) turns++; }
      shots.push(o);
    });
  }
  const whole = shots.filter(s => s.whole), used = whole.length >= 3 ? whole : shots;
  const lens = used.map(s => s.len);
  // with footage in between, the scenes with letters on a plain ground say more
  const flat = stills.filter(s => s.place), faces = stills.map(s => s.face).filter(f => f && f.weight > 0.045);
  return J.cleanReference({
    v: 1, duration, aspect: width / height, crop: !!crop, cuts: shots.length, secs,
    shot: median(lens), quick: lens.filter(l => l < 0.5).length / Math.max(1, lens.length),
    photo: stills.length ? 1 - flat.length / stills.length : shots.filter(s => !isFlat(s.frame)).length / Math.max(1, shots.length),
    scenes: scenesOf(flat.length > 1 ? flat : stills), turn: pairs ? turns / pairs : 0,
    places: flat.map(s => s.place), enters: shots.map(s => s.enter).filter(Boolean),
    move: mean(moves), flash: flashes / Math.max(1, secs) * 60, hold,
    fringe: mean(flat.map(s => s.fringe)), grain: median(stills.map(s => s.grain)), small: flat.length ? median(flat.map(s => s.small || 0)) : 0,
    weight: upper(faces.map(f => f.weight)), contrast: median(faces.map(f => f.contrast)), board: J.refBoard(windows),
  });
};
const hexOf = c => J.toHex(c[0], c[1], c[2]);
const chroma = c => Math.max(...c) - Math.min(...c);
/* up to four backgrounds with the text and accent colours seen on them, most used first */
function scenesOf(stills) {
  const G = [];
  for (const s of stills) {
    let g = G.find(x => cdist(x.bg, s.bg) < 44); if (!g) G.push(g = { bg: s.bg, n: 0, cols: [] });
    g.n++;
    for (const k of s.colours) { const e = g.cols.find(o => cdist(o.c, k.c) < 46); if (e) e.n += k.n; else g.cols.push({ c: k.c, n: k.n }); }
  }
  return G.sort((a, b) => b.n - a.n).slice(0, 4).map(g => {
    const bg = hexOf(g.bg), cols = g.cols.sort((a, b) => b.n - a.n), read = cols.filter(o => J.contrast(hexOf(o.c), bg) >= 3);
    // letters filled with many colours (a picture inside them) come down to the one that stands out most
    const all = read.reduce((a, o) => a + o.n, 0), strong = read.filter(o => o.n > all * 0.06).sort((a, b) => J.contrast(hexOf(b.c), bg) - J.contrast(hexOf(a.c), bg));
    const fg = (read[0] && read[0].n < all * 0.35 ? strong[0] : read[0]) || { c: J.lum(bg) < 0.5 ? [245, 245, 245] : [16, 16, 18] };
    const vivid = cols.filter(o => cdist(o.c, fg.c) > 90 && cdist(o.c, g.bg) > 70 && chroma(o.c) > 70).sort((a, b) => b.n * chroma(b.c) - a.n * chroma(a.c));
    const second = vivid.find(o => cdist(o.c, vivid[0].c) > 90);
    return { bg, fg: hexOf(fg.c), accent: vivid[0] ? hexOf(vivid[0].c) : chroma(fg.c) > 110 ? hexOf(fg.c) : null, accent2: second ? hexOf(second.c) : null, share: +(g.n / stills.length).toFixed(3) };
  });
}
/* a profile comes back from this browser's storage: keep only numbers and colours in range */
J.cleanReference = p => {
  if (!p || typeof p !== 'object' || p.v !== 1) return null;
  const num = (v, a, b, d = 0) => (Number.isFinite(+v) && v != null ? clamp(+v, a, b) : d), hex = c => (/^#[0-9a-f]{6}$/i.test(c || '') ? c.toUpperCase() : null);
  const vecs = (list, n) => (Array.isArray(list) ? list : []).filter(v => Array.isArray(v) && v.length === n && v.every(x => Number.isFinite(x))).slice(0, 60).map(v => v.map(x => clamp(x)));
  const scenes = (Array.isArray(p.scenes) ? p.scenes : []).slice(0, 4).map(s => ({ bg: hex(s && s.bg), fg: hex(s && s.fg), accent: hex(s && s.accent), accent2: hex(s && s.accent2), share: num(s && s.share, 0, 1) })).filter(s => s.bg && s.fg);
  if (!scenes.length) return null;
  return { v: 1, duration: num(p.duration, 0, 1e6), aspect: num(p.aspect, 0.2, 5, 16 / 9), crop: p.crop === true, cuts: num(p.cuts, 0, 1e4), secs: num(p.secs, 0, 1e4), shot: num(p.shot, 0.1, 60, 2), quick: num(p.quick, 0, 1), photo: num(p.photo, 0, 1),
    scenes, turn: num(p.turn, 0, 1), places: vecs(p.places, 8), enters: vecs(p.enters, 10), move: num(p.move, 0, 1), flash: num(p.flash, 0, 600), hold: [0, 8, 12].includes(p.hold) ? p.hold : null,
    fringe: num(p.fringe, 0, 1), grain: num(p.grain, 0, 50), small: num(p.small, 0, 500), weight: num(p.weight, 0, 1), contrast: num(p.contrast, 0, 20), board: J.cleanBoard(p.board) };
};

/* pictures per second the movement was drawn at, from samples 1/24 s apart: every one, every other, every third */
J.refHold = runs => {
  let same = 0, n = 0;
  for (const fr of runs) {
    const d = fr.slice(1).map((f, i) => pixelDiff(fr[i], f)), top = [...d].sort((a, b) => b - a)[Math.floor(d.length * 0.15)];
    if (!(top > 0.002)) continue;                          // nothing moves here
    n += d.length; same += d.filter(v => v < top * 0.12).length;
  }
  if (n < 12) return null;                                 // too little movement to tell
  const s = same / n;
  return s > 0.58 ? 8 : s > 0.36 ? 12 : 0;
};

/* a screen recording of a video: the part of the screen where the picture keeps changing, as shares [x, y, w, h].
   Rows / columns of buttons, captions and bars stay the same, so the tallest changing stretch is the video. null = use the whole frame */
J.refCrop = frames => {
  const { width: w, height: h } = frames[0], n = frames.length, live = new Uint8Array(w * h);
  for (let k = 0; k < live.length; k++) { let s = 0, q = 0; for (const f of frames) { const v = f.data[k * 4] * 0.3 + f.data[k * 4 + 1] * 0.6 + f.data[k * 4 + 2] * 0.1; s += v; q += v * v; } live[k] = Math.sqrt(Math.max(0, q / n - (s / n) ** 2)) > 14 ? 1 : 0; }
  const run = (len, at) => {                                 // longest stretch; a gap of one line does not end it
    let best = [0, 0], a = -1, miss = 0;
    for (let i = 0; i <= len; i++) { if (i < len && at(i)) { if (a < 0) a = i; miss = 0; } else if (a >= 0 && (++miss > 1 || i >= len)) { const e = i - miss + 1; if (e - a > best[1] - best[0]) best = [a, e]; a = -1; miss = 0; } }
    return best;
  };
  const share = (n, f) => { let c = 0; for (let i = 0; i < n; i++) c += f(i); return c / n; };
  const [y0, y1] = run(h, y => share(w, x => live[y * w + x]) > 0.5); if (y1 - y0 < h * 0.12) return null;
  const [x0, x1] = run(w, x => share(y1 - y0, y => live[(y0 + y) * w + x]) > 0.5); if (x1 - x0 < w * 0.3) return null;
  const area = (x1 - x0) * (y1 - y0) / (w * h); let still = 0, out = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (y < y0 || y >= y1 || x < x0 || x >= x1) { out++; if (!live[y * w + x]) still++; }
  if (area > 0.85 || still < out * 0.6) return null;         // the video fills the frame, or simply has a quiet edge
  return [x0 / w, y0 / h, (x1 - x0) / w, (y1 - y0) / h];
};

/* ---- reading the file ---- */
const REF_ERR = { open: 'open', short: 'short', stop: 'stop' };
J.REF_ERR = REF_ERR;
J.scanReference = async (file, { onProgress, signal } = {}) => {
  const url = URL.createObjectURL(file), v = document.createElement('video');
  v.muted = true; v.playsInline = true; v.preload = 'auto';
  const fail = k => { const e = new Error(k); e.ref = k; return e; };
  const until = (ev, ms, go) => new Promise((ok, no) => {
    const end = f => { clearTimeout(tm); v.removeEventListener(ev, yes); v.removeEventListener('error', bad); if (signal) signal.removeEventListener('abort', halt); f(); };
    const yes = () => end(ok), bad = () => end(() => no(fail(REF_ERR.open))), halt = () => end(() => no(fail(REF_ERR.stop))), tm = setTimeout(bad, ms);
    v.addEventListener(ev, yes); v.addEventListener('error', bad); if (signal) signal.addEventListener('abort', halt);
    go();
  });
  try {
    if (signal && signal.aborted) throw fail(REF_ERR.stop);
    await until('loadeddata', 30000, () => { v.src = url; v.load(); });
    const W = v.videoWidth, H = v.videoHeight; let D = v.duration;
    if (!(W > 0 && H > 0)) throw fail(REF_ERR.open);
    if (!isFinite(D)) { await until('durationchange', 15000, () => { v.currentTime = 1e7; }); D = v.duration; }   // recordings without a length in the header
    if (!isFinite(D)) throw fail(REF_ERR.open);
    if (D < 1.5) throw fail(REF_ERR.short);
    let box = [0, 0, W, H];
    const canvas = side => { const k = side / Math.max(box[2], box[3]), c = document.createElement('canvas'); c.width = Math.max(8, Math.round(box[2] * k)); c.height = Math.max(8, Math.round(box[3] * k)); const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; return { c, x }; };
    const grab = async (t, K) => {
      if (signal && signal.aborted) throw fail(REF_ERR.stop);
      t = clamp(t, 0, D - 0.02);
      if (Math.abs(v.currentTime - t) > 1e-4) await until('seeked', 20000, () => { v.currentTime = t; });
      K.x.drawImage(v, ...box, 0, 0, K.c.width, K.c.height);
      return K.x.getImageData(0, 0, K.c.width, K.c.height);
    };
    // up to 36 seconds are looked at: all of a short video, three stretches of a longer one
    const spans = D <= 36 ? [[0, D]] : [0.12, 0.45, 0.75].map(p => [D * p, D * p + 12]);
    const total = spans.reduce((a, [s, e]) => a + (e - s) * RATE, 0) + 24 + 36 + 16; let done = 0;
    const tick = () => { done++; if (onProgress) onProgress(clamp(done / total)); };
    const look = canvas(LOW), first = []; for (let i = 0; i < 16; i++) { first.push(await grab(D * (i + 0.5) / 16, look)); tick(); }
    const crop = J.refCrop(first);
    if (crop) box = [crop[0] * W, crop[1] * H, crop[2] * W, crop[3] * H];
    const low = canvas(LOW), big = canvas(Math.min(STILL, Math.max(box[2], box[3], LOW)));
    const windows = [];
    for (const [s, e] of spans) { const fr = []; for (let t = s + 0.01; t < e - 0.03; t += 1 / RATE) { fr.push(J.refFrame(await grab(t, low), t)); tick(); } windows.push(fr); }
    // one settled moment of up to 24 shots, spread over the video
    const at = windows.flatMap(fr => J.refShots(fr).filter(s => s.b - s.a >= 3).map(s => fr[Math.min(s.b - 1, s.a + Math.round((s.b - s.a) * 0.6))].t));
    const pick = at.length <= 24 ? at : Array.from({ length: 24 }, (_, i) => at[Math.floor(i * at.length / 24)]);
    if (!pick.length) pick.push(D / 2);
    const stills = []; for (const t of pick) { stills.push(J.refStill(await grab(t, big))); tick(); }
    const runs = []; for (const p of [0.25, 0.5, 0.8]) { const fr = [], s = windows[Math.min(windows.length - 1, Math.floor(p * windows.length))], t0 = s[Math.floor(s.length * (windows.length > 1 ? 0.5 : p))].t; for (let i = 0; i < 12; i++) { fr.push({ px: (await grab(t0 + (i + 0.5) / 24, low)).data }); tick(); } runs.push(fr); }
    const prof = J.refProfile({ windows, stills, hold: J.refHold(runs), duration: D, width: box[2], height: box[3], crop });
    if (!prof) throw fail(REF_ERR.open);
    if (onProgress) onProgress(1);
    return prof;
  } finally { v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url); }
};
})();
