/* ============================================================
   JIZURA — 対象の人だけ: follows one person through a video and keeps only them.
   MediaPipe's pose model (vendor/mediapipe/pose_landmarker_lite.task) gives every person a skeleton. The skeleton says
   who is who from one drawing to the next — whatever the background does — and which pixels are too far from the body to
   belong to it (a chair behind the arm, somebody else next to them).
   ============================================================ */
(() => {
'use strict';
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/* a skeleton: { p: 33 × [x, y, visibility], u: the length of the torso, c: its middle, box } in pixels of the canvas */
J.makeBody = p => {
  const sh = mid(p[11], p[12]), hip = mid(p[23], p[24]);
  const u = Math.max(4, dist(sh, hip), dist(p[11], p[12]) * 1.25, (dist(p[23], p[25]) + dist(p[24], p[26])) * 0.55);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const q of p) { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); }
  return { p, u, c: mid(sh, hip), box: { x: x0 - u * 0.3, y: y0 - u * 0.5, w: x1 - x0 + u * 0.6, h: y1 - y0 + u * 0.75 } };
};
/* how far apart two skeletons are, in torsos */
const apart = (a, b) => { let s = 0; for (const i of [0, 11, 12, 23, 24, 25, 26]) s += dist(a.p[i], b.p[i]); return s / 7 / Math.max(a.u, b.u); };

/* everybody in the canvas (or in the part q of it) */
J.findBodies = async (src, q = null) => {
  const L = await J.loadPose(), W = src.width, H = src.height; let c = src, x0 = 0, y0 = 0;
  if (q) { x0 = Math.max(0, Math.floor(q.x)); y0 = Math.max(0, Math.floor(q.y)); c = mk(Math.min(W, q.x + q.w) - x0, Math.min(H, q.y + q.h) - y0); c.getContext('2d').drawImage(src, -x0, -y0); }
  const r = L.detect(c), all = r.landmarks.map(l => J.makeBody(l.map(k => [k.x * c.width + x0, k.y * c.height + y0, k.visibility == null ? 1 : k.visibility]))), out = [];
  if (r.close) r.close();
  const seen = b => b.p.reduce((s, k) => s + k[2], 0);
  for (const b of all.sort((a, d) => seen(d) - seen(a))) if (!out.some(o => apart(o, b) < 0.45)) out.push(b);     // the model may report one person twice
  return out;
};
/* the colours of the clothes, to tell people apart after they crossed: 4 × 4 × 4 bins of the upper body and of the thighs */
const looksOf = (src, b) => {
  const c = mk(16, 32), x = c.getContext('2d', { willReadFrequently: true }), o = new Float32Array(128), P = b.p;
  const part = (pts, half) => {
    const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]), pad = b.u * 0.06, a = Math.min(...xs) - pad, t = Math.min(...ys), w = Math.max(...xs) - a + pad, h = Math.max(1, Math.max(...ys) - t);
    x.clearRect(0, 0, 16, 32); x.drawImage(src, a, t, w, h, 0, 0, 16, 32); const d = x.getImageData(0, 0, 16, 32).data; let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) { o[half + (d[i] >> 6) * 16 + (d[i + 1] >> 6) * 4 + (d[i + 2] >> 6)]++; n++; }
    for (let i = half; i < half + 64; i++) o[i] /= n || 1;
  };
  part([P[11], P[12], P[23], P[24]], 0); part([P[23], P[24], P[25], P[26]], 64);
  return o;
};
/* how typical a colour is of somebody's clothes, 0..1 */
const wears = (o, r, g, b) => { const i = (r >> 6) * 16 + (g >> 6) * 4 + (b >> 6); return Math.max(o[i], o[64 + i]); };
const moved = (b, x, y) => J.makeBody(b.p.map(q => [q[0] + x, q[1] + y, q[2]]));
const alike = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += Math.min(a[i], b[i]); return s / 2; };       // 0..1

/* follows one person. first: their skeleton in the drawing where they were chosen; crowd: there are other people in the video */
J.makeTracker = (src, first, crowd = true) => {
  let at = first, v = [0, 0], lost = 0, rest = []; const looks = looksOf(src, first);        // rest: the other people, remembered while somebody hides them
  return {
    /* → { me: the skeleton or null, others: [...] } */
    async next(src2) {
      let all = await J.findBodies(src2);
      const pick = () => {
        let best = null, cost = Infinity;
        for (const b of all) {
          const go = [at.c[0] + v[0], at.c[1] + v[1]], far = Math.min(dist(b.c, go), dist(b.c, at.c)) / Math.max(at.u, b.u), same = alike(looksOf(src2, b), looks), size = Math.abs(Math.log(b.u / at.u));
          if (rest.some(o => { if (o.seen < 2 || alike(o.looks, looks) > 0.75) return false; const d = dist(b.c, [o.at.c[0] + o.v[0], o.at.c[1] + o.v[1]]) / b.u, l = alike(looksOf(src2, b), o.looks); return d < 1.5 && d + (1 - l) * 1.6 < far + (1 - same) * 1.6; })) continue;          // rather the one next to them
          if (far > 1.1 + lost * 0.25 || size > 0.6 + lost * 0.05 || same < (lost > 2 ? 0.45 : 0.2)) continue;
          const k = far + (1 - same) * 1.6 + size * 0.7; if (k < cost) { cost = k; best = b; }
        }
        return best;
      };
      let me = pick();
      if (!me) {                                           // small or half hidden: look again, closer
        const B = at.box, p = at.u * 0.8, near = await J.findBodies(src2, { x: B.x + v[0] - p, y: B.y + v[1] - p, w: B.w + p * 2, h: B.h + p * 2 });
        for (const b of near) if (!all.some(o => apart(o, b) < 0.45)) all.push(b);
        me = pick();
      }
      if (me) {
        const k = lost + 1; v = [0, 1].map(i => J.clamp((me.c[i] - at.c[i]) / k, -at.u * 0.6, at.u * 0.6) * 0.6 + v[i] * 0.2);
        const mine = looksOf(src2, me); if (!all.some(o => o !== me && dist(o.c, me.c) < me.u * 1.5)) for (let i = 0; i < looks.length; i++) looks[i] = looks[i] * 0.95 + mine[i] * 0.05;     // the light changes
        at = me; lost = 0;
      } else { lost++; v = [v[0] * 0.6, v[1] * 0.6]; }
      if (me && crowd) for (const side of [-1, 1]) {       // the model likes to overlook whoever is half behind somebody: look beside them as well
        const far = me.u * 3.2, x = side < 0 ? me.c[0] - me.u * 0.2 - far : me.c[0] + me.u * 0.2;
        if (all.some(b => b !== me && (b.c[0] - me.c[0]) * side > 0 && Math.abs(b.c[0] - me.c[0]) < far) || x > src2.width - me.u * 0.5 || x + far < me.u * 0.5) continue;
        for (const b of await J.findBodies(src2, { x, y: me.box.y - me.u * 0.4, w: far, h: me.box.h + me.u * 0.8 })) {
          const own = alike(looksOf(src2, b), looks), d = dist(b.c, me.c) / me.u;          // half a view of the person themselves is easily taken for one more
          if (!all.some(o => apart(o, b) < 0.45) && b.u > me.u * 0.45 && b.u < me.u * 2 && (own < 0.6 ? d > 0.35 : d > 1.6)) all.push(b);
        }
      }
      const left = all.filter(b => b !== me && !(me && apart(b, me) < 0.45)), next = [];
      for (const o of rest) {
        const go = [o.at.c[0] + o.v[0], o.at.c[1] + o.v[1]], j = left.map((b, i) => [dist(b.c, go) / b.u, i]).filter(q => q[0] < 1.2).sort((a, b) => a[0] - b[0])[0];
        if (j) { const b = left.splice(j[1], 1)[0], k = o.gone + 1; next.push({ at: b, v: [0, 1].map(i => J.clamp((b.c[i] - o.at.c[i]) / k, -b.u, b.u) * 0.6 + o.v[i] * 0.4), gone: 0, seen: o.seen + 1, looks: o.looks }); }
        else if (o.gone < 8 && o.seen > 1) next.push(Object.assign({}, o, { at: moved(o.at, o.v[0], o.v[1]), gone: o.gone + 1 }));
      }
      for (const b of left) next.push({ at: b, v: [0, 0], gone: 0, seen: 1, looks: looksOf(src2, b) });
      rest = next;
      // somebody who was not seen this time only counts while they pass right by
      const near = rest.filter(o => !o.gone || dist(o.at.c, at.c) < at.u * 2);
      return { me, looks, src: src2, others: near.map(o => o.at), dress: near.map(o => o.looks) };
    },
  };
};

/* what the room looks like without anybody: the middle value of every pixel over the drawings where nobody stands in front of it.
   shots: [{ c: canvas, bodies }]. → same(canvas): a small map, 1 where the drawing shows just the room, 0 where something is in front of it, about 0.5 unknown; null when the camera moves */
J.makeRoom = shots => {
  if (shots.length < 5) return null;
  const W = shots[0].c.width, H = shots[0].c.height, k = 480 / Math.max(W, H), w = Math.max(2, Math.round(W * k)), h = Math.max(2, Math.round(H * k)), n = w * h;
  const cx = mk(w, h).getContext('2d', { willReadFrequently: true });
  const read = c => { cx.imageSmoothingQuality = 'high'; cx.drawImage(c, 0, 0, w, h); return cx.getImageData(0, 0, w, h).data; };
  const pics = shots.map(s => {
    const d = new Uint8ClampedArray(read(s.c));
    for (const b of s.bodies) {                            // keep people out of it (alpha 0)
      const X0 = Math.max(0, Math.floor((b.box.x - b.u * 0.2) * k)), X1 = Math.min(w, Math.ceil((b.box.x + b.box.w + b.u * 0.2) * k)), Y0 = Math.max(0, Math.floor((b.box.y - b.u * 0.2) * k)), Y1 = Math.min(h, Math.ceil((b.box.y + b.box.h + b.u * 0.2) * k));
      for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) d[(y * w + x) * 4 + 3] = 0;
    }
    return d;
  });
  const room = new Float32Array(n * 3), known = new Uint8Array(n), v = [];
  const middle = () => { for (let i = 0; i < n; i++) { for (let c = 0; c < 3; c++) { v.length = 0; for (const d of pics) if (d[i * 4 + 3]) v.push(d[i * 4 + c]); if (v.length < 3) break; v.sort((a, b) => a - b); room[i * 3 + c] = v[v.length >> 1]; if (c === 2) known[i] = 1; } } };
  middle();
  /* the camera's brightness drifts: one gain for each colour */
  const gain = d => [0, 1, 2].map(c => { const q = []; for (let i = 0; i < n; i += 7) if (known[i] && d[i * 4 + 3] && room[i * 3 + c] > 24 && d[i * 4 + c] > 12 && d[i * 4 + c] < 245) q.push(d[i * 4 + c] / room[i * 3 + c]); q.sort((a, b) => a - b); return q.length > 50 ? J.clamp(q[q.length >> 1], 0.6, 1.6) : 1; });
  let off = 0, all = 0;
  for (const d of pics) { const g = gain(d); for (let i = 0; i < n; i += 5) if (known[i] && d[i * 4 + 3]) { all++; if (Math.max(...[0, 1, 2].map(c => Math.abs(d[i * 4 + c] / g[c] - room[i * 3 + c]))) > 16) off++; } }
  if (!all || off / all > 0.12) return null;               // the picture changes everywhere: a moving camera
  return c => {
    const d = read(c), g = gain(d), s = new Float32Array(n).fill(0.5), o = new Float32Array(n).fill(0.5);          // 0.5: never seen empty
    for (let i = 0; i < n; i++) if (known[i]) s[i] = J.clamp((20 - Math.max(Math.abs(d[i * 4] / g[0] - room[i * 3]), Math.abs(d[i * 4 + 1] / g[1] - room[i * 3 + 1]), Math.abs(d[i * 4 + 2] / g[2] - room[i * 3 + 2]))) / 10);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; o[i] = (s[i] * 2 + s[i - 1] + s[i + 1] + s[i - w] + s[i + w] + (s[i - w - 1] + s[i - w + 1] + s[i + w - 1] + s[i + w + 1]) * 0.5) / 8; }
    return { s: o, w, h, k: w / c.width };
  };
};

/* limbs and how thick they may be in clothes, in torsos */
const LIMBS = [[11, 13, .25], [13, 15, .21], [15, 19, .17], [12, 14, .25], [14, 16, .21], [16, 20, .17], [23, 25, .29], [25, 27, .26], [27, 31, .17], [27, 29, .17], [24, 26, .29], [26, 28, .26], [28, 32, .17], [28, 30, .17], [11, 23, .3], [12, 24, .3], [11, 12, .27], [23, 24, .3]];
/* 0 on the bones … 1 at the edge of the clothes … more: outside. On a grid of gw × gh over the area x0, y0, rw × rh */
const reach = (b, x0, y0, rw, rh, gw, gh) => {
  const o = new Float32Array(gw * gh).fill(9), P = b.p, u = b.u, kx = rw / gw, ky = rh / gh;
  const line = (a, c, r) => {
    const dx = c[0] - a[0], dy = c[1] - a[1], l = dx * dx + dy * dy || 1, R = r * u, m = R * 3;
    const X0 = Math.max(0, Math.floor((Math.min(a[0], c[0]) - m - x0) / kx)), X1 = Math.min(gw - 1, Math.ceil((Math.max(a[0], c[0]) + m - x0) / kx)), Y0 = Math.max(0, Math.floor((Math.min(a[1], c[1]) - m - y0) / ky)), Y1 = Math.min(gh - 1, Math.ceil((Math.max(a[1], c[1]) + m - y0) / ky));
    for (let gy = Y0; gy <= Y1; gy++) for (let gx = X0; gx <= X1; gx++) {
      const x = x0 + (gx + 0.5) * kx - a[0], y = y0 + (gy + 0.5) * ky - a[1], t = J.clamp((x * dx + y * dy) / l), e = Math.hypot(x - dx * t, y - dy * t) / R, i = gy * gw + gx;
      if (e < o[i]) o[i] = e;
    }
  };
  for (const [a, c, r] of LIMBS) line(P[a], P[c], r);
  const sh = mid(P[11], P[12]), hip = mid(P[23], P[24]), ears = mid(P[7], P[8]), up = [ears[0] + (ears[0] - sh[0]) * 0.35, ears[1] + (ears[1] - sh[1]) * 0.35];
  line(sh, hip, .34); line(sh, ears, .2); line(P[0], ears, .3); line(ears, up, .34);                // body, neck, face, hair or a hat
  return o;
};
/* m (w × h, the area x0, y0, rw × rh): keeps what belongs to T.me. who (nw × nw over the square q): the people model's own opinion.
   → false when hardly anything of the person was in m */
J.onlyTarget = (m, w, h, x0, y0, rw, rh, T, who, q, nw) => {
  const gw = Math.max(2, Math.round(w / 3)), gh = Math.max(2, Math.round(h / 3)), mine = reach(T.me, x0, y0, rw, rh, gw, gh);
  const low = b => Math.max(b.p[27][1], b.p[28][1], b.p[23][1]);
  const near = T.others.map((b, i) => [b, T.dress && T.dress[i]]).filter(([b]) => b.box.x < x0 + rw && b.box.x + b.box.w > x0 && b.box.y < y0 + rh && b.box.y + b.box.h > y0).map(([b, dress]) => ({ dress, r: reach(b, x0, y0, rw, rh, gw, gh), front: low(b) > low(T.me) + T.me.u * 0.05 ? -0.12 : 0.12 }));
  const f = new Float32Array(gw * gh); let pic = null;     // where two people meet, the colour of the clothes helps to tell them apart
  if (near.some(o => o.dress)) { const x = mk(gw, gh).getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(T.src, x0, y0, rw, rh, 0, 0, gw, gh); pic = x.getImageData(0, 0, gw, gh).data; }
  for (let y = 0, i = 0; y < gh; y++) for (let x = 0; x < gw; x++, i++) {
    let p = 1;
    if (who) { const a = Math.floor((x0 + (x + 0.5) / gw * rw - q.x) / q.w * nw), b = Math.floor((y0 + (y + 0.5) / gh * rh - q.y) / q.h * nw); p = a >= 0 && b >= 0 && a < nw && b < nw ? who[b * nw + a] : 0; }
    let edge = 1.02 + 0.75 * J.clamp((p - 0.35) / 0.4);  // loose clothes and hair may stick out, where the people model agrees that it is a person
    if (T.room) {                                          // looks like the empty room: not them, unless the people model is sure or it is right on the bones
      const a = Math.min(T.room.w - 1, Math.max(0, Math.floor((x0 + (x + 0.5) / gw * rw) * T.room.k))), b = Math.min(T.room.h - 1, Math.max(0, Math.floor((y0 + (y + 0.5) / gh * rh) * T.room.k)));
      const same = J.clamp((T.room.s[b * T.room.w + a] - 0.55) / 0.3), fresh = J.clamp((0.3 - T.room.s[b * T.room.w + a]) / 0.2);
      edge -= same * Math.max(0, edge - (0.5 + 0.55 * J.clamp((p - 0.3) / 0.4))); edge += fresh * Math.max(0, 2.1 - edge);          // something new right next to them is them: a leg that swings faster than the skeleton follows
    }
    let k = J.clamp((edge - mine[i]) / 0.12 + 0.5);
    for (const o of near) if (o.r[i] < 1.9) {
      const c = pic && o.dress ? J.clamp((wears(T.looks, pic[i * 4], pic[i * 4 + 1], pic[i * 4 + 2]) - wears(o.dress, pic[i * 4], pic[i * 4 + 1], pic[i * 4 + 2])) * 3, -1, 1) : 0;
      k = Math.min(k, J.clamp(0.5 + (o.r[i] + o.front + c * 0.7 - mine[i]) * 4));
    }              // nearer to somebody else; on a tie the one standing in front has it
    f[i] = k;
  }
  // small gaps and specks in that decision are noise: smooth it over a few pixels
  const g = Float32Array.from(f), R = Math.max(1, Math.round(T.me.u * 0.035 / rw * gw));
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { let s = 0, n = 0; for (let b = Math.max(0, y - R); b <= Math.min(gh - 1, y + R); b++) for (let a = Math.max(0, x - R); a <= Math.min(gw - 1, x + R); a++) { s += g[b * gw + a]; n++; } f[y * gw + x] = J.clamp((s / n - 0.35) / 0.3); }
  let trunk = 0, core = 0, had = 0; const st = [], seen = new Uint8Array(w * h);
  for (let y = 0, i = 0; y < h; y++) {
    const v = J.clamp((y + 0.5) / h * gh - 0.5, 0, gh - 1), b = Math.min(gh - 2, Math.floor(v)), r = v - b;
    for (let x = 0; x < w; x++, i++) {
      const u = J.clamp((x + 0.5) / w * gw - 0.5, 0, gw - 1), a = Math.min(gw - 2, Math.floor(u)), s = u - a, j = b * gw + a;
      const k = (f[j] * (1 - s) + f[j + 1] * s) * (1 - r) + (f[j + gw] * (1 - s) + f[j + gw + 1] * s) * r;
      m[i] *= k;
      if (mine[j] < 0.5) trunk++;
      if (mine[j] < 0.5 && k > 0.6) { core++; if (m[i] > 0.4) { had++; seen[i] = 1; st.push(i); } }
    }
  }
  // crumbs that no longer hang on the body
  const go = i => { if (!seen[i] && m[i] > 0.1) { seen[i] = 1; st.push(i); } };
  while (st.length) { const i = st.pop(), x = i % w; if (x > 0) go(i - 1); if (x < w - 1) go(i + 1); if (i >= w) go(i - w); if (i < w * (h - 1)) go(i + w); }
  for (let i = 0; i < m.length; i++) if (!seen[i]) m[i] = 0;
  return core > trunk * 0.4 && had > core * 0.45;          // mostly hidden behind somebody: better to keep the drawing before
};
})();
