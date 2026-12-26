/* ============================================================
   JIZURA — 選んだ物だけ: follows anything that was tapped (an animal, a costume, a car …) through a video.
   MediaPipe's interactive model (vendor/mediapipe/magic_touch.tflite) cuts out whatever lies under a point. From one drawing to
   the next the shape is moved along with the picture, and new points are chosen well inside it.
   ============================================================ */
(() => {
'use strict';
const G = 128, SEE = 512;                                  // the shape that is carried along; what the model looks at
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const pixels = (src, q, n) => { const x = mk(n, n).getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(src, -q.x * n / q.w, -q.y * n / q.w, src.width * n / q.w, src.height * n / q.w); return x; };
/* what lies under the point p of src, seen in the square q → SEE × SEE, 0..1 */
const touch = (L, seen, q, p) => {
  let o = null; L.segment(seen, { keypoint: { x: J.clamp((p[0] - q.x) / q.w, 0.002, 0.998), y: J.clamp((p[1] - q.y) / q.w, 0.002, 0.998) } }, r => {
    const M = r.confidenceMasks[r.confidenceMasks.length - 1], a = M.getAsFloat32Array(), w = M.width, h = M.height; o = new Float32Array(SEE * SEE);
    for (let y = 0, i = 0; y < SEE; y++) for (let x = 0; x < SEE; x++) o[i++] = a[Math.floor(y * h / SEE) * w + Math.floor(x * w / SEE)];
  });
  return o;
};
/* only what hangs together with the points */
const joined = (m, n, starts, th) => {
  const on = new Uint8Array(n * n), st = [], go = i => { if (!on[i] && m[i] > th) { on[i] = 1; st.push(i); } };
  for (const i of starts) go(i);
  while (st.length) { const i = st.pop(), x = i % n; if (x) go(i - 1); if (x < n - 1) go(i + 1); if (i >= n) go(i - n); if (i < n * n - n) go(i + n); }
  return on;
};
/* how deep inside the shape every cell lies, in cells */
const depth = (s, n) => {
  const d = new Float32Array(n * n);
  for (let i = 0; i < d.length; i++) d[i] = s[i] > 0.5 ? 1e3 : 0;
  for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) if (d[i]) d[i] = Math.min(d[i], (x ? d[i - 1] : 0) + 1, (y ? d[i - n] : 0) + 1, (x && y ? d[i - n - 1] : 0) + 1.4, (y && x < n - 1 ? d[i - n + 1] : 0) + 1.4);
  for (let y = n - 1, i = n * n - 1; y >= 0; y--) for (let x = n - 1; x >= 0; x--, i--) if (d[i]) d[i] = Math.min(d[i], (x < n - 1 ? d[i + 1] : 0) + 1, (y < n - 1 ? d[i + n] : 0) + 1, (x < n - 1 && y < n - 1 ? d[i + n + 1] : 0) + 1.4, (y < n - 1 && x ? d[i + n - 1] : 0) + 1.4);
  return d;
};
/* a few points well inside, far from each other */
const inside = (s, n, count) => {
  const d = depth(s, n), out = [];
  for (let k = 0; k < count; k++) {
    let best = -1, top = 1.5;
    for (let i = 0; i < d.length; i++) { if (!d[i]) continue; let v = d[i]; const x = i % n, y = (i - x) / n; for (const p of out) v = Math.min(v, Math.hypot(x - p[0], y - p[1]) * 0.45); if (v > top) { top = v; best = i; } }
    if (best < 0) break; out.push([best % n, Math.floor(best / n)]);
  }
  return out;
};
const bin = (d, i) => (d[i * 4] >> 5) * 64 + (d[i * 4 + 1] >> 5) * 8 + (d[i * 4 + 2] >> 5);
const boxOf = (s, n, q) => { let x0 = n, y0 = n, x1 = -1, y1 = -1, c = 0; for (let i = 0; i < s.length; i++) if (s[i] > 0.5) { const x = i % n, y = (i - x) / n; c++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } const k = q.w / n; return c ? { x: q.x + x0 * k, y: q.y + y0 * k, w: (x1 + 1 - x0) * k, h: (y1 + 1 - y0) * k, area: c * k * k } : null; };
const around = (b, f) => { const w = Math.max(48, Math.max(b.w, b.h) * f); return { x: b.x + b.w / 2 - w / 2, y: b.y + b.h / 2 - w / 2, w }; };
const shrink = m => { const o = new Float32Array(G * G), k = SEE / G; for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) { let s = 0; for (let b = 0; b < k; b++) for (let a = 0; a < k; a++) s += m[(y * k + b) * SEE + x * k + a]; o[y * G + x] = s / k / k; } return o; };

/* the thing at the point p. → { next(canvas), box } ; next → { m, n, q: the square } or null */
J.makeThing = async (src, p) => {
  const L = await J.loadTouch(), W = src.width, H = src.height, starts = q => [Math.floor(J.clamp((p[1] - q.y) / q.w, 0, 0.999) * SEE) * SEE + Math.floor(J.clamp((p[0] - q.x) / q.w, 0, 0.999) * SEE)];
  let q = { x: 0, y: 0, w: Math.max(W, H) }, m = null, box = null;
  for (const f of [1, 1.5, 1.5]) {                         // the whole picture, then closer
    if (box) q = around(box, f);
    const a = touch(L, pixels(src, q, SEE).canvas, q, p), on = joined(a, SEE, starts(q), 0.4); for (let i = 0; i < a.length; i++) if (!on[i]) a[i] = 0;
    const b = boxOf(a, SEE, q); if (!b || b.area < W * H * 0.0004) break; m = a; box = b;
  }
  if (!m) return null;
  let at = { s: shrink(m), q, box }, v = [0, 0], lost = 0, area = box.area; const mine = new Float32Array(512), rest = new Float32Array(512);
  /* the colours of the thing and of what surrounds it */
  const learn = (c, a, k) => {
    const d = pixels(c, a.q, G).getImageData(0, 0, G, G).data, A = new Float32Array(512), B = new Float32Array(512); let na = 0, nb = 0;
    for (let i = 0; i < G * G; i++) { if (d[i * 4 + 3] < 128) continue; if (a.s[i] > 0.8) { A[bin(d, i)]++; na++; } else if (a.s[i] < 0.1) { B[bin(d, i)]++; nb++; } }
    for (let i = 0; i < 512; i++) { mine[i] += (A[i] / (na || 1) - mine[i]) * k; rest[i] += (B[i] / (nb || 1) - rest[i]) * k; }
  };
  learn(src, at, 1);
  /* how the picture moved under the shape: the best match of a small copy, first roughly, then finer */
  let old = null;
  const small = 64, view = c => { const d = pixels(c, around(at.box, 2.2), small * 2).getImageData(0, 0, small * 2, small * 2).data, o = new Float32Array(small * small * 4 * 3); for (let i = 0; i < small * small * 4; i++) { o[i * 3] = d[i * 4]; o[i * 3 + 1] = d[i * 4 + 1]; o[i * 3 + 2] = d[i * 4 + 2]; } return o; };
  old = view(src);
  const move = c => {
    const now = view(c), n = small * 2, V = around(at.box, 2.2), k = V.w / n, cells = [];
    for (let y = 0; y < n; y += 2) for (let x = 0; x < n; x += 2) { const a = Math.floor((V.x + (x + 0.5) * k - at.q.x) / at.q.w * G), b = Math.floor((V.y + (y + 0.5) * k - at.q.y) / at.q.w * G); if (a >= 0 && b >= 0 && a < G && b < G && at.s[b * G + a] > 0.5) cells.push([x, y]); }
    const off = (dx, dy) => { let s = 0, c2 = 0; for (const [x, y] of cells) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= n || Y >= n) continue; const i = (y * n + x) * 3, j = (Y * n + X) * 3; s += Math.min(90, Math.abs(old[i] - now[j]) + Math.abs(old[i + 1] - now[j + 1]) + Math.abs(old[i + 2] - now[j + 2])); c2++; } return c2 > cells.length * 0.5 ? s / c2 + Math.hypot(dx - v[0] / k, dy - v[1] / k) * 0.12 : Infinity; };
    let best = [0, 0], cost = off(0, 0);
    for (const [r, st] of [[24, 3], [3, 1]]) { const [a, b] = best; for (let y = -r; y <= r; y += st) for (let x = -r; x <= r; x += st) { const e = off(a + x, b + y); if (e < cost) { cost = e; best = [a + x, b + y]; } } }
    return [best[0] * k, best[1] * k];
  };
  return {
    shape: { m, n: SEE, q },
    async next(c) {
      const d = lost ? [v[0], v[1]] : move(c), was = { s: at.s, q: { x: at.q.x + d[0], y: at.q.y + d[1], w: at.q.w } }, B = { x: at.box.x + d[0], y: at.box.y + d[1], w: at.box.w, h: at.box.h };
      const q = around(B, 1.5 + Math.min(lost, 5) * 0.15), pic = pixels(c, q, SEE), px = pixels(c, q, G).getImageData(0, 0, G, G).data;
      // the old shape in the new square
      const s = new Float32Array(G * G), own = new Float32Array(G * G);
      for (let y = 0, i = 0; y < G; y++) for (let x = 0; x < G; x++, i++) {
        const a = Math.floor((q.x + (x + 0.5) / G * q.w - was.q.x) / was.q.w * G), b = Math.floor((q.y + (y + 0.5) / G * q.w - was.q.y) / was.q.w * G), X = q.x + (x + 0.5) / G * q.w, Y = q.y + (y + 0.5) / G * q.w;
        s[i] = a >= 0 && b >= 0 && a < G && b < G && X > 0 && Y > 0 && X < W && Y < H ? was.s[b * G + a] : 0;
        const k = bin(px, i); own[i] = (mine[k] + 1e-4) / (mine[k] + rest[k] + 2e-4);
      }
      const pts = inside(s.map((x, i) => x * (own[i] > 0.35 ? 1 : 0.4)), G, 3); if (!pts.length) pts.push(...inside(s, G, 1)); if (!pts.length) { lost++; return null; }
      const all = [];
      for (const [x, y] of pts) {
        const a = touch(L, pic.canvas, q, [q.x + (x + 0.5) / G * q.w, q.y + (y + 0.5) / G * q.w]), g = shrink(a); let both = 0, any = 0, like = 0, n = 0;
        for (let i = 0; i < g.length; i++) { const A = g[i] > 0.5, C = s[i] > 0.5; if (A && C) both++; if (A || C) any++; if (A) { like += own[i]; n++; } }
        all.push({ a, fit: any ? both / any * (0.4 + 0.6 * like / (n || 1)) : 0, iou: any ? both / any : 0 });
        await new Promise(r => setTimeout(r, 0));
        if (all.length === 1 && all[0].iou > 0.86) break;          // as expected: no need to ask again
      }
      all.sort((a, b) => b.fit - a.fit); const top = all[0], use = all.filter(a => a.fit > top.fit * 0.75);
      if (top.iou < (lost ? 0.25 : 0.35)) { lost++; v = [v[0] * 0.7, v[1] * 0.7]; return null; }
      const m = new Float32Array(SEE * SEE);
      if (use.length === 3) for (let i = 0; i < m.length; i++) { const x = use[0].a[i], y = use[1].a[i], z = use[2].a[i]; m[i] = Math.max(Math.min(x, y), Math.min(Math.max(x, y), z)); }          // one of three may be wrong
      else m.set(top.a);
      // where the shape already was, any of them will do: a point on the head may bring only the head
      const had = depth(s, G);
      if (all.length > 1) for (let y = 0, i = 0; y < SEE; y++) for (let x = 0; x < SEE; x++, i++) { const j = Math.floor(y * G / SEE) * G + Math.floor(x * G / SEE); if (had[j] > 1.5 && own[j] > 0.3) for (const o of all) if (o.a[i] > m[i]) m[i] = o.a[i]; }
      // something new that sticks to it and has the colours of the surroundings is not it
      const out = depth(s.map(x => 1 - x), G), keep = new Float32Array(G * G);
      for (let i = 0; i < keep.length; i++) keep[i] = J.clamp(1.15 - J.clamp((out[i] - 2) / 3) * J.clamp((0.7 - own[i]) / 0.3) * 1.15 - J.clamp((out[i] - 14) / 6));
      const R = SEE / G;
      for (let y = 0, i = 0; y < SEE; y++) for (let x = 0; x < SEE; x++, i++) {
        const u = J.clamp((x + 0.5) / R - 0.5, 0, G - 1.001), w = J.clamp((y + 0.5) / R - 0.5, 0, G - 1.001), a = Math.floor(u), b = Math.floor(w), e = u - a, f = w - b, j = b * G + a;
        m[i] *= J.clamp((keep[j] * (1 - e) + keep[j + 1] * e) * (1 - f) + (keep[j + G] * (1 - e) + keep[j + G + 1] * e) * f);
      }
      const on = joined(m, SEE, pts.map(([x, y]) => Math.floor((y + 0.5) * R) * SEE + Math.floor((x + 0.5) * R)), 0.3); for (let i = 0; i < m.length; i++) if (!on[i]) m[i] = 0;
      const g = shrink(m), b = boxOf(g, G, q);
      if (!b || b.area < area * 0.3 || b.area > area * 2.2) { lost++; return null; }
      area += (b.area - area) * 0.5; v = [0, 1].map(i => d[i] * 0.7 + v[i] * 0.3); lost = 0; at = { s: g, q, box: b }; old = view(c); learn(c, at, 0.08);
      return { m, n: SEE, q };
    },
  };
};
})();
