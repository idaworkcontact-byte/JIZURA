/* ============================================================
   JIZURA — 人の切り抜き: finds the people in a photo or a video and clears everything else.
   Runs entirely in the browser with MediaPipe's selfie multiclass model. The files are in vendor/mediapipe/ next to the page
   (about 38 MB) and are fetched from there the first time they are needed — nothing is sent anywhere.
   MediaPipe is pinned to 0.10.21: the 1.x releases report usage to Google.
   ============================================================ */
(() => {
'use strict';
const N = 256;                                             // the model looks at 256 x 256 pixels
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const base = () => new URL((document.documentElement.lang === 'ja' ? '' : '../') + 'vendor/mediapipe/', location.href).href;

let seg = null, pose = null, kit = null;
const loadKit = () => kit || (kit = (async () => { const at = base(), M = await import(at + 'vision_bundle.mjs'); return { at, M, files: await M.FilesetResolver.forVisionTasks(at + 'wasm') }; })().catch(e => { kit = null; throw e; }));
const noModel = e => { const err = new Error(e && e.message ? e.message : String(e)); err.code = 'model'; throw err; };
/* skeletons, for src/09d_target.js */
J.loadPose = () => pose || (pose = loadKit().then(({ at, M, files }) => M.PoseLandmarker.createFromOptions(files, {
  baseOptions: { modelAssetPath: at + 'pose_landmarker_lite.task', delegate: 'CPU' },
  runningMode: 'IMAGE', numPoses: 6, minPoseDetectionConfidence: 0.4, minPosePresenceConfidence: 0.4,
})).catch(e => { pose = null; noModel(e); }));
/* whatever lies under a point, for src/09e_thing.js */
let hand = null;
J.loadTouch = () => hand || (hand = loadKit().then(({ at, M, files }) => M.InteractiveSegmenter.createFromOptions(files, {
  baseOptions: { modelAssetPath: at + 'magic_touch.tflite', delegate: 'CPU' }, outputConfidenceMasks: true, outputCategoryMask: false,
})).catch(e => { hand = null; noModel(e); }));
J.loadMatte = () => seg || (seg = (async () => {
  const { at, M, files } = await loadKit();
  return M.ImageSegmenter.createFromOptions(files, {
    baseOptions: { modelAssetPath: at + 'selfie_multiclass_256x256.tflite', delegate: 'CPU' },
    runningMode: 'IMAGE', outputConfidenceMasks: true, outputCategoryMask: false,
  });
})().catch(e => { seg = null; noModel(e); }));

/* how much each pixel of one part of the picture belongs to a person (N x N, 0..1) */
let eye = null;
const look = (S, src, q) => {
  if (!eye) eye = mk(N, N).getContext('2d', { willReadFrequently: true });
  const kx = N / q.w, ky = N / q.h;
  eye.fillStyle = '#808080'; eye.fillRect(0, 0, N, N); eye.imageSmoothingQuality = 'high';
  eye.drawImage(src, -q.x * kx, -q.y * ky, src.width * kx, src.height * ky);
  const r = S.segment(eye.canvas), m = r.confidenceMasks[0].getAsFloat32Array(), o = new Float32Array(N * N);
  for (let i = 0; i < o.length; i++) o[i] = 1 - m[i];      // mask 0 is the background
  r.close();
  return o;
};
/* keep the largest body and anything at least an eighth of its size; → their box, or null */
J.keepBodies = (a, w, h, th = 0.5) => {
  const id = new Int32Array(w * h), st = new Int32Array(w * h), comps = [null];
  for (let s = 0; s < a.length; s++) {
    if (id[s] || a[s] <= th) continue;
    const c = { n: 0, x0: w, y0: h, x1: 0, y1: 0 }, k = comps.push(c) - 1; let sp = 0; st[sp++] = s; id[s] = k;
    while (sp) {
      const i = st[--sp], x = i % w, y = (i - x) / w;
      c.n++; if (x < c.x0) c.x0 = x; if (x > c.x1) c.x1 = x; if (y < c.y0) c.y0 = y; if (y > c.y1) c.y1 = y;
      if (x > 0 && !id[i - 1] && a[i - 1] > th) { id[i - 1] = k; st[sp++] = i - 1; }
      if (x < w - 1 && !id[i + 1] && a[i + 1] > th) { id[i + 1] = k; st[sp++] = i + 1; }
      if (y > 0 && !id[i - w] && a[i - w] > th) { id[i - w] = k; st[sp++] = i - w; }
      if (y < h - 1 && !id[i + w] && a[i + w] > th) { id[i + w] = k; st[sp++] = i + w; }
    }
  }
  let top = 0; for (const c of comps) if (c && c.n > top) top = c.n;
  if (top < w * h * 0.004) return null;
  const b = { x0: w, y0: h, x1: -1, y1: -1 };
  for (const c of comps) if (c && c.n >= top / 8) { b.x0 = Math.min(b.x0, c.x0); b.y0 = Math.min(b.y0, c.y0); b.x1 = Math.max(b.x1, c.x1); b.y1 = Math.max(b.y1, c.y1); }
  for (let i = 0; i < a.length; i++) if (id[i] && comps[id[i]].n < top / 8) a[i] = 0;
  return b;
};
/* box blur with a running sum, (2r+1)² */
const blur = (a, w, h, r) => {
  const t = new Float32Array(a.length), o = new Float32Array(a.length);
  for (let y = 0; y < h; y++) {
    const R = y * w; let s = 0, n = 0;
    for (let x = 0; x < Math.min(r, w); x++) { s += a[R + x]; n++; }
    for (let x = 0; x < w; x++) { if (x + r < w) { s += a[R + x + r]; n++; } if (x - r > 0) { s -= a[R + x - r - 1]; n--; } t[R + x] = s / n; }
  }
  const s = new Float32Array(w); let n = 0;
  for (let y = 0; y < Math.min(r, h); y++) { for (let x = 0; x < w; x++) s[x] += t[y * w + x]; n++; }
  for (let y = 0; y < h; y++) {
    if (y + r < h) { const R = (y + r) * w; for (let x = 0; x < w; x++) s[x] += t[R + x]; n++; }
    if (y - r > 0) { const R = (y - r - 1) * w; for (let x = 0; x < w; x++) s[x] -= t[R + x]; n--; }
    const R = y * w; for (let x = 0; x < w; x++) o[R + x] = s[x] / n;
  }
  return o;
};
/* guided filter: pulls the coarse edge of the mask onto the edges of the picture */
const snapEdges = (m, g, w, h, r, eps) => {
  const n = m.length, gm = new Float32Array(n), gg = new Float32Array(n);
  for (let i = 0; i < n; i++) { gm[i] = g[i] * m[i]; gg[i] = g[i] * g[i]; }
  const mg = blur(g, w, h, r), mm = blur(m, w, h, r), a = blur(gm, w, h, r), v = blur(gg, w, h, r), b = new Float32Array(n);
  for (let i = 0; i < n; i++) { a[i] = (a[i] - mg[i] * mm[i]) / (v[i] - mg[i] * mg[i] + eps); b[i] = mm[i] - a[i] * mg[i]; }
  const A = blur(a, w, h, r), B = blur(b, w, h, r);
  for (let i = 0; i < n; i++) B[i] += A[i] * g[i];
  return B;
};
/* ---------------- きれいに切り抜く: BiRefNet lite on the graphics chip (WebGPU) ----------------
   Much better limbs and edges than the model above, but 90 MB and only where the browser offers WebGPU with 16-bit floats.
   Files: vendor/birefnet/. It cuts out whatever stands out, so the model above still says which parts are people. */
const F = 1024;
J.canCutFine = async () => { try { const a = navigator.gpu && await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }); return !!a && a.features.has('shader-f16'); } catch (e) { return false; } };
let fine = null;
J.loadFineMatte = () => fine || (fine = (async () => {
  if (!await J.canCutFine()) throw new Error('no WebGPU');
  const at = new URL('../birefnet/', base()).href, get = async f => { const r = await fetch(at + f); if (!r.ok) throw new Error(f + ' ' + r.status); return r; };
  const [M, bin, manifest] = await Promise.all([import(at + 'index.js'), get('model.f16.bin').then(r => r.arrayBuffer()), get('manifest.f16.json').then(r => r.json())]);
  return M.BackgroundRemover.load('birefnet_lite', { backend: 'webgpu', dtype: 'f16', weights: { bin, manifest } });
})().catch(e => { fine = null; throw e; }));
/* clears everything in a (F x F) that is not connected to a person in who (N x N) */
J.onlyPeople = (a, who, n = F, nw = N) => {
  const seen = new Uint8Array(n * n), st = []; let any = false;
  for (let y = 0; y < n; y++) for (let x = 0, r = Math.floor(y * nw / n) * nw; x < n; x++) { const i = y * n + x; if (a[i] > 0.4 && who[r + Math.floor(x * nw / n)] > 0.5) { seen[i] = 1; st.push(i); any = true; } }
  const go = i => { if (!seen[i] && a[i] > 0.04) { seen[i] = 1; st.push(i); } };
  while (st.length) { const i = st.pop(), x = i % n; if (x > 0) go(i - 1); if (x < n - 1) go(i + 1); if (i >= n) go(i - n); if (i < n * (n - 1)) go(i + n); }
  for (let i = 0; i < a.length; i++) if (!seen[i]) a[i] = 0;
  return any;
};
/* the area x0, y0, rw x rh of src → { m, w, h } how much each pixel belongs to a person, or null */
const lookFine = async (R, S, src, x0, y0, rw, rh, T) => {
  const long = Math.max(rw, rh), q = { x: x0 + rw / 2 - long / 2, y: y0 + rh / 2 - long / 2, w: long, h: long }, k = F / long, c = mk(F, F), x = c.getContext('2d');
  x.fillStyle = '#808080'; x.fillRect(0, 0, F, F); x.imageSmoothingQuality = 'high'; x.drawImage(src, x0, y0, rw, rh, (x0 - q.x) * k, (y0 - q.y) * k, rw * k, rh * k);
  const im = await createImageBitmap(c); let a; try { a = (await R.alpha(im, q)).data; } finally { im.close(); }
  const who = look(S, src, q);
  if (!T && !J.onlyPeople(a, who)) return null;
  const w = Math.max(1, Math.round(rw * k)), h = Math.max(1, Math.round(rh * k)), ox = Math.min(F - w, Math.round((x0 - q.x) * k)), oy = Math.min(F - h, Math.round((y0 - q.y) * k)), m = new Float32Array(w * h);
  for (let y = 0; y < h; y++) m.set(a.subarray((y + oy) * F + ox, (y + oy) * F + ox + w), y * w);
  return { m, w, h, who, q };
};
/* the same with the small model: one square around them, or two overlapping ones along a tall / wide figure */
const lookTwice = (S, src, x0, y0, rw, rh) => {
  const long = Math.max(rw, rh), short = Math.min(rw, rh), tall = rh >= rw, two = long > short * 1.3, side = two ? Math.max(short, long * 0.62) : long;
  const looks = (two ? [0, long - side] : [0]).map(o => { const q = { x: tall ? x0 + rw / 2 - side / 2 : x0 + o, y: tall ? y0 + o : y0 + rh / 2 - side / 2, w: side, h: side }; q.m = look(S, src, q); return q; });
  const k = Math.min(1, 640 / long), w = Math.max(1, Math.round(rw * k)), h = Math.max(1, Math.round(rh * k)), m = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const X = x0 + (x + 0.5) / w * rw, Y = y0 + (y + 0.5) / h * rh; let s = 0, n = 0;
    for (const q of looks) {
      const u = (X - q.x) / q.w * N - 0.5, v = (Y - q.y) / q.h * N - 0.5; if (u < -0.5 || v < -0.5 || u > N - 0.5 || v > N - 0.5) continue;
      const a = J.clamp(Math.floor(u), 0, N - 2), b = J.clamp(Math.floor(v), 0, N - 2), p = J.clamp(u - a), r = J.clamp(v - b), i = b * N + a;
      const val = (q.m[i] * (1 - p) + q.m[i + 1] * p) * (1 - r) + (q.m[i + N] * (1 - p) + q.m[i + N + 1] * p) * r;
      const e = two ? (tall ? v : u) : N / 2, c = 0.02 + Math.min(1, Math.max(0, Math.min(e, N - e)) / 60);   // trust the middle of each look
      s += val * c; n += c;
    }
    m[y * w + x] = n ? s / n : 0;
  }
  return { m, w, h };
};
/* cuts the shape m (w x h, the part x0, y0, rw x rh of src) out of the picture */
const lift = (src, m, w, h, x0, y0, rw, rh, body, sharp) => {
  // snap to the picture's own edges
  const small = mk(w, h), sx = small.getContext('2d', { willReadFrequently: true }); sx.drawImage(src, x0, y0, rw, rh, 0, 0, w, h);
  const id = sx.getImageData(0, 0, w, h), d = id.data, g = new Float32Array(w * h);
  for (let i = 0; i < g.length; i++) g[i] = (d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114) / 255;
  const al = sharp ? null : snapEdges(m, g, w, h, Math.max(2, Math.round(Math.max(w, h) / 170)), 1e-4);          // the careful one is already sharp
  for (let i = 0; i < g.length; i++) d[i * 4 + 3] = m[i] < 0.02 ? 0 : 255 * (sharp ? m[i] : J.clamp((al[i] - 0.38) / 0.3));
  sx.putImageData(id, 0, 0);
  const out = mk(rw, rh), ox = out.getContext('2d');
  ox.drawImage(src, -x0, -y0); ox.globalCompositeOperation = 'destination-in'; ox.imageSmoothingQuality = 'high'; ox.drawImage(small, 0, 0, rw, rh);
  let cx = 0, cn = 0; for (let i = 0; i < m.length; i++) if (m[i] > 0.5) { cx += i % w; cn++; }
  return { canvas: out, x: x0, y: y0, cx: x0 + (cn ? cx / cn + 0.5 : w / 2) / w * rw,
    body: { x: x0 + body.x0 / w * rw, y: y0 + body.y0 / h * rh, w: (body.x1 + 1 - body.x0) / w * rw, h: (body.y1 + 1 - body.y0) / h * rh } };
};
/* src: a canvas. → { canvas, x, y } the people alone, cropped, and where that crop sits in src; null when nobody is found.
   last: where they were in the video's previous drawing — saves the first look, unless they moved out of that area.
   R: the model from J.loadFineMatte, for the careful version. T: { me, others } from src/09d_target.js, to keep one person only */
J.cutPeople = async (src, last = null, R = null, T = null) => {
  const S = await J.loadMatte(), W = src.width, H = src.height;
  // 1. where are they? — the whole picture at once
  let B = T ? T.me.box : last;
  if (!B) { const f = J.keepBodies(look(S, src, { x: 0, y: 0, w: W, h: H }), N, N); if (!f) return null; B = { x: f.x0 / N * W, y: f.y0 / N * H, w: (f.x1 + 1 - f.x0) / N * W, h: (f.y1 + 1 - f.y0) / N * H }; }
  const px = B.x, py = B.y, pw = B.w, ph = B.h, pad = Math.max(pw, ph) * (T ? 0.05 : last ? 0.12 : 0.07);
  const x0 = Math.max(0, Math.floor(px - pad)), y0 = Math.max(0, Math.floor(py - pad)), x1 = Math.min(W, Math.ceil(px + pw + pad)), y1 = Math.min(H, Math.ceil(py + ph + pad)), rw = x1 - x0, rh = y1 - y0;
  // 2. look closer
  let close = R && rw > 0 && rh > 0 ? await lookFine(R, S, src, x0, y0, rw, rh, T) : null, sharp = !!close;
  if (T) {
    if (!(rw > 0 && rh > 0)) return null;
    const only = c => J.onlyTarget(c.m, c.w, c.h, x0, y0, rw, rh, T, c.who, c.q, N);
    if (!close || !only(close)) { close = lookTwice(S, src, x0, y0, rw, rh); sharp = false; if (!only(close)) return null; }     // the careful model preferred something else
  } else if (!R) close = lookTwice(S, src, x0, y0, rw, rh);
  if (!close) return last ? J.cutPeople(src, null, R) : null;
  const { m, w, h } = close;
  const body = J.keepBodies(m, w, h, 0.35);
  if (last && !T && (!body || (body.x0 < 2 && x0 > 0) || (body.y0 < 2 && y0 > 0) || (body.x1 > w - 3 && x1 < W) || (body.y1 > h - 3 && y1 < H))) return J.cutPeople(src, null, R);   // left the area: look again
  if (!body) return null;
  return lift(src, m, w, h, x0, y0, rw, rh, body, sharp);
};

/* ---------------- video → a paper card for every drawing ---------------- */
J.MATTE_SEC = 20; J.MATTE_FPS = 12;                        // the first 20 seconds, 12 drawings a second (コマ打ち)
const until = (el, ok, bad = 'error', ms = 20000) => new Promise((res, rej) => {
  const end = f => v => { clearTimeout(tm); el.removeEventListener(ok, yes); el.removeEventListener(bad, no); f(v); };
  const yes = end(res), no = end(() => rej(new Error('video'))), tm = setTimeout(no, ms);
  el.addEventListener(ok, yes); el.addEventListener(bad, no);
});
/* the drawings of a video: show(i) puts number i on the canvas cv */
const openVideo = J.openVideo = async file => {
  const url = URL.createObjectURL(file), v = document.createElement('video'), close = () => { v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url); };
  v.muted = true; v.playsInline = true; v.preload = 'auto';
  try {
    const ready = until(v, 'loadeddata'); v.src = url; v.load(); await ready;
    if (!isFinite(v.duration)) { const s = until(v, 'seeked'); v.currentTime = 1e7; await s; }     // browser recordings carry no length
    const len = isFinite(v.duration) && v.duration > 0 ? v.duration : v.currentTime, dur = Math.min(J.MATTE_SEC, len);
    if (!(v.videoWidth > 0) || !(dur > 0)) throw new Error('video');
    const n = Math.max(1, Math.floor(dur * J.MATTE_FPS)), k = Math.min(1, 1920 / Math.max(v.videoWidth, v.videoHeight)), cv = mk(v.videoWidth * k, v.videoHeight * k), x = cv.getContext('2d');
    const show = async i => {
      const t = Math.min((i + 0.5) / J.MATTE_FPS, Math.max(0, len - 0.02));
      if (Math.abs(v.currentTime - t) > 1e-3) { const done = until(v, 'seeked'); v.currentTime = t; await done; }
      x.clearRect(0, 0, cv.width, cv.height); x.drawImage(v, 0, 0, cv.width, cv.height);
    };
    return { n, cv, len, show, close };
  } catch (e) { close(); throw e; }
};
/* who is in the video? Looks at a few drawings. → { i, bodies, alone, picture } of the one that shows the most people best; null without any */
J.findPeopleInVideo = async (file, { stop = () => false } = {}) => {
  const V = await openVideo(file);
  try {
    let best = null, most = 0;
    for (let j = 0; j < 9; j++) {
      const i = Math.min(V.n - 1, Math.floor((j + 0.5) / 9 * V.n)); await V.show(i); if (stop()) throw new Error('stopped');
      const bodies = await J.findBodies(V.cv); if (!bodies.length) continue;
      const inside = b => b.p.filter(q => q[2] > 0.5 && q[0] > 0 && q[1] > 0 && q[0] < V.cv.width && q[1] < V.cv.height).length / 33, score = bodies.length * 10 + bodies.reduce((s, b) => s + inside(b), 0) / bodies.length;
      most = Math.max(most, bodies.length);
      if (!best || score > best.score) { const p = mk(V.cv.width, V.cv.height); p.getContext('2d').drawImage(V.cv, 0, 0); best = { score, i, bodies, picture: p }; }
      await new Promise(r => setTimeout(r, 0));
    }
    return best && Object.assign(best, { alone: most === 1 });
  } finally { V.close(); }
};
/* → { fps, frames: [{ img, x, y, w, h } | null], trimmed } (x from the middle of the body, y from the top of the video); null when nobody is found.
   target: { i, body, alone } — only this person (see J.findPeopleInVideo). stop() → true ends it early (throws 'stopped') */
J.cutVideo = async (file, { onProgress = () => {}, stop = () => false, small = false, R = null, target = null } = {}) => {
  const halt = () => { if (stop()) throw new Error('stopped'); };
  const V = await openVideo(file);
  try {
    const { n, cv, len } = V;
    halt(); onProgress(0); await (target && target.point ? J.loadTouch() : J.loadMatte()); halt();
    const raw = new Array(n).fill(null); let done = 0;
    const most = (small ? 18e6 : 45e6) / n;                // pixels one drawing may keep: they all stay in memory
    const cut = (i, r) => {
      if (r) {
        const w = r.canvas.width, h = r.canvas.height, s = Math.min(1, Math.sqrt(most / (w * h))), c = mk(w * s, h * s), cx = c.getContext('2d'); cx.imageSmoothingQuality = 'high'; cx.drawImage(r.canvas, 0, 0, c.width, c.height);
        raw[i] = { img: c, x: r.x, y: r.y, w, h, cx: r.cx };
      }
      onProgress(++done / all); return new Promise(r2 => setTimeout(r2, 0));
    };
    // things that must not come along are followed first; then every drawing knows where they are
    const not = target && target.not || [], all = n * (1 + not.length), held = not.map(() => new Array(n).fill(null)), E = 256;
    for (const [j, t] of not.entries()) for (const [from, by] of [[t.i, 1], [t.i - 1, -1]]) {
      await J.loadTouch(); await V.show(t.i); const thing = await J.makeThing(cv, t.point); if (!thing) break;
      for (let i = from; i >= 0 && i < n; i += by) {
        await V.show(i); halt(); const a = await thing.next(cv);
        if (a) { const o = new Uint8ClampedArray(E * E), k = a.n / E; for (let y = 0; y < E; y++) for (let x = 0; x < E; x++) o[y * E + x] = a.m[Math.floor(y * k) * a.n + Math.floor(x * k)] * 255; held[j][i] = { o, q: a.q }; }
        onProgress(++done / all); await new Promise(r => setTimeout(r, 0));
      }
    }
    const offAt = i => {
      let c = null;
      for (const h of held) if (h[i]) { if (!c) c = mk(cv.width, cv.height); const t = mk(E, E), x = t.getContext('2d'), d = x.createImageData(E, E); for (let k = 0; k < E * E; k++) d.data[k * 4 + 3] = h[i].o[k]; x.putImageData(d, 0, 0); const y = c.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(t, h[i].q.x, h[i].q.y, h[i].q.w, h[i].q.w); }
      return c;
    };
    const without = (r, off) => { if (r && off) { const x = r.canvas.getContext('2d'); x.globalCompositeOperation = 'destination-out'; x.drawImage(off, -r.x, -r.y); x.globalCompositeOperation = 'source-over'; } return r; };
    if (target && target.point) {                          // a thing: from the drawing where it was tapped to the end, then back to the start
      for (const [from, by] of [[target.i, 1], [target.i - 1, -1]]) {
        await V.show(target.i); const thing = await J.makeThing(cv, target.point); if (!thing) return null;
        for (let i = from; i >= 0 && i < n; i += by) {
          await V.show(i); halt(); const off = offAt(i), t = await thing.next(cv, off); let r = null;
          if (t) {
            const body = J.keepBodies(t.m, t.n, t.n, 0.35), x0 = Math.max(0, Math.floor(t.q.x)), y0 = Math.max(0, Math.floor(t.q.y)), x1 = Math.min(cv.width, Math.ceil(t.q.x + t.q.w)), y1 = Math.min(cv.height, Math.ceil(t.q.y + t.q.w));
            if (body && x1 > x0 && y1 > y0) {              // only the part of the square that lies in the picture
              const k = t.n / t.q.w, w = Math.max(2, Math.round((x1 - x0) * k)), h = Math.max(2, Math.round((y1 - y0) * k)), ox = Math.max(0, Math.round((x0 - t.q.x) * k)), oy = Math.max(0, Math.round((y0 - t.q.y) * k)), m = new Float32Array(w * h);
              for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) m[y * w + x] = t.m[Math.min(t.n - 1, y + oy) * t.n + Math.min(t.n - 1, x + ox)];
              r = lift(cv, m, w, h, x0, y0, x1 - x0, y1 - y0, { x0: 0, y0: 0, x1: w - 1, y1: h - 1 }, false);
              without(r, off);
            }
          }
          await cut(i, r);
        }
      }
    } else if (target) {
      const shots = [];                                    // the room without people, when the camera stands still
      for (let j = 0; j < 24; j++) { await V.show(Math.min(n - 1, Math.floor((j + 0.5) / 24 * n))); halt(); const c = mk(cv.width / 2, cv.height / 2); c.getContext('2d').drawImage(cv, 0, 0, c.width, c.height); shots.push({ c, bodies: await J.findBodies(c) }); await new Promise(r => setTimeout(r, 0)); }
      const room = J.makeRoom(shots.filter(s => s.bodies.length));
      // one person: from the drawing where they were chosen to the end, then back to the start
      for (const [from, by] of [[target.i, 1], [target.i - 1, -1]]) {
        await V.show(target.i); const track = J.makeTracker(cv, target.body, !target.alone); let last = null;
        for (let i = from; i >= 0 && i < n; i += by) {
          await V.show(i); halt();
          const T = await track.next(cv); let r = null;
          if (T.me && room) T.room = room(cv);
          if (T.me) r = await J.cutPeople(cv, null, R, T);
          else if (target.alone && !T.others.length) r = await J.cutPeople(cv, last, R);          // too close to the camera for a skeleton
          last = r && r.body; await cut(i, without(r, offAt(i)));
        }
      }
    } else {
      let last = null;
      for (let i = 0; i < n; i++) { await V.show(i); halt(); const r = await J.cutPeople(cv, i % 12 ? last : null, R); last = r && r.body; await cut(i, r); }
    }
    if (raw.filter(Boolean).length < n * 0.1) return null;
    // the stick stays behind the body: every drawing is centred on it (smoothed over a third of a second)
    const at = raw.map((f, i) => { let a = 0, c = 0; for (let j = Math.max(0, i - 2); j <= Math.min(n - 1, i + 2); j++) if (raw[j]) { a += raw[j].cx; c++; } return c ? a / c : 0; });
    const frames = raw.map((f, i) => f && { img: f.img, x: f.x - at[i], y: f.y, w: f.w, h: f.h });
    return { fps: J.MATTE_FPS, frames, trimmed: len > J.MATTE_SEC + 0.1 };
  } finally { V.close(); }
};
/* the finished drawings as compressed pictures, to keep them in this browser — and back */
J.packClip = async c => ({ fps: c.fps, frames: await Promise.all(c.frames.map(async f => f && { x: f.x, y: f.y, w: f.w, h: f.h, b: await new Promise(r => f.img.toBlob(r, 'image/webp', 0.9)) })) });
J.unpackClip = async p => ({ fps: p.fps, frames: await Promise.all(p.frames.map(async f => f && { x: f.x, y: f.y, w: f.w, h: f.h, img: await createImageBitmap(f.b) })) });
})();
