/* Measures every layout and entrance with the same eyes that read a reference video (src/08c_reference.js)
   and writes src/08d_reference_parts.js, so "参考動画に寄せる" can pick the parts that look closest.
   Run it again after adding layouts / entrances or changing refStill / refEnter:
     python3 build.py --dev && node tools/build_reference_table.js      (needs Playwright + Chromium) */
const { chromium } = require('playwright'), fs = require('fs'), http = require('http'), path = require('path');
const ROOT = path.join(__dirname, '..'), PAGES = 4;
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(ROOT, 'dev/www', path.basename(q.url)), (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': q.url.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(d); }));
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const proxy = process.env.HTTPS_PROXY;                    // the faces come from Google Fonts
  const browser = await chromium.launch(proxy ? { proxy: { server: proxy, bypass: '127.0.0.1' } } : {});
  const work = await Promise.all(Array.from({ length: PAGES }, async (_, n) => {
    const page = await browser.newPage(); await page.goto(`http://127.0.0.1:${srv.address().port}/test.html`);
    return page.evaluate(async ({ n, PAGES }) => {
      const out = { layout: {}, enter: {}, bad: [] }, TEXTS = ['夜明けの色', '君の声が遠くで鳴った'];
      const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; return [c, x]; };
      const plan = (text, aspect, ov) => {
        const P = Object.assign(J.defaultProject(), { lyrics: text, aspect, seed: 7 });
        Object.assign(P.fx, { decor: 0, glitch: 0, chroma: 0, texture: 0, bgSwitch: 0, motion: 0.6, flash: false, hud: 'off', koma: 0, onTwos: false });
        P.overrides = { 0: Object.assign({ cuts: 1, exit: 'cut', hold: 'still', treat: 'none', bg: 'none', cam: 'push', decor: [] }, ov) };
        return J.plan(P, null);
      };
      await J.ensureFonts(TEXTS.join('') + '0123456789', null);
      const R = new J.Renderer(), enc = v => v.map(x => String(Math.min(99, Math.round(x * 99))).padStart(2, '0')).join('');
      const mine = g => J.order(g).filter(k => !(J.registry(g)[k] || {}).special).filter((k, i) => i % PAGES === n);
      for (const k of mine('layout')) {
        const v = [];
        for (const [aspect, w, h] of [['16:9', 960, 540], ['9:16', 540, 960]]) for (const text of TEXTS) {
          try { const p = plan(text, aspect, { layout: k, enter: 'cut' }), c = p.cuts.find(c => c.line === 0), [, x] = mk(w, h); if (c.layout !== k) continue; R.frame(x, p, c.start + Math.max(c.inDur + 0.1, c.dur * 0.6), { scale: w / p.W, noHud: true }); const s = J.refStill(x.getImageData(0, 0, w, h)); if (s.place) v.push((aspect === '9:16' ? 'p' : 'l') + enc(s.place)); } catch (e) { out.bad.push(k + ' ' + e.message); }
        }
        if (v.length) out.layout[k] = v.join('');
      }
      const [big, bx] = mk(960, 540), [, lx] = mk(128, 72);
      for (const k of mine('enter')) {
        try {
          const p = plan(TEXTS[1], '16:9', { layout: 'center', enter: k }), c = p.cuts.find(c => c.line === 0);
          const at = t => { R.frame(bx, p, t, { scale: 960 / p.W, noHud: true }); lx.drawImage(big, 0, 0, 128, 72); return J.refFrame(lx.getImageData(0, 0, 128, 72), t); };
          const e = J.refEnter([0.05, 0.15, 0.25, 0.35].map(d => at(c.start + d)), at(c.start + c.dur * 0.6)); if (e) out.enter[k] = enc(e);
        } catch (e) { out.bad.push(k + ' ' + e.message); }
      }
      return out;
    }, { n, PAGES });
  }));
  await browser.close(); srv.close();
  const all = g => Object.fromEntries(work.flatMap(w => Object.entries(w[g])).sort((a, b) => (a[0] < b[0] ? -1 : 1)));
  const lay = all('layout'), ent = all('enter');
  const js = `/* made by tools/build_reference_table.js — do not edit by hand.
   How each layout sits on the frame (l = 16:9, p = 9:16, then 8 numbers of two digits) and how each entrance comes in (10 numbers),
   measured the way a reference video is (src/08c_reference.js) */
window.J.REF_PARTS = {
layout: ${JSON.stringify(lay)},
enter: ${JSON.stringify(ent)},
};
`;
  fs.writeFileSync(path.join(ROOT, 'src/08d_reference_parts.js'), js);
  console.log(Object.keys(lay).length, 'layouts', Object.keys(ent).length, 'entrances', js.length, 'bytes', work.flatMap(w => w.bad).slice(0, 10));
})();
