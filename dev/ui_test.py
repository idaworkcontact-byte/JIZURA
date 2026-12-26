"""Regression checks of the editor UI in a real browser (undo, tap sync, fonts, playback, lyric edits, project files).
usage: python3 build.py && python3 dev/ui_test.py [page.html]      env JIZURA_BROWSER=chrome uses the installed Chrome"""
import asyncio, os, sys
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else os.path.join(ROOT, 'index.html')
LYR = 'あさひがのぼる/まちのうえ\nことばがほどける/よるのなか\nとおくでひかる/ほしのこえ\nもういちどだけ/うたおうか'
HELP = r"""
window.X = {
  $: id => document.getElementById(id), S: J.ui, wait: ms => new Promise(r => setTimeout(r, ms)),
  fire: (el, t) => el.dispatchEvent(new Event(t, { bubbles: true })),
  key: (code, o = {}) => (o.on || document.body).dispatchEvent(new KeyboardEvent('keydown', Object.assign({ code, key: code, bubbles: true, cancelable: true }, o))),
  async lyrics(t) { const el = X.$('lyrics'); el.focus(); el.value = t; X.fire(el, 'input'); await X.wait(420); el.blur(); },
  tone(sec) { const c = new OfflineAudioContext(1, sec * 8000, 8000); return c.createBuffer(1, sec * 8000, 8000); },
  song(sec) { X.S.audio = { name: 't', duration: sec, sampleRate: 8000, buffer: X.tone(sec), bpm: 120, beats: [], energy: new Float32Array(9), energyRate: 10, peaks: new Float32Array(1600) }; J.uiApi.replan(); },
};
"""
CASES = [
 ('reference video: a recorded clip changes colours and tempo, one step back undoes it', """async () => { const S = X.S, c = document.createElement('canvas'); c.width = 640; c.height = 360; const x = c.getContext('2d'), chunks = [];
    const rec = new MediaRecorder(c.captureStream(30), { mimeType: 'video/webm' }); rec.ondataavailable = e => chunks.push(e.data);
    let i = 0; const paint = () => { const n = Math.floor(i++ / 20); x.fillStyle = '#10307A'; x.fillRect(0, 0, 640, 360); x.fillStyle = '#FFE040'; x.fillRect(60 + n % 3 * 180, 60 + n % 2 * 140, 150, 90); };
    paint(); rec.start(); for (let k = 0; k < 100; k++) { paint(); await X.wait(33); } await new Promise(r => { rec.onstop = r; rec.stop(); });
    const before = S.project.style + JSON.stringify(S.project.colors), dt = new DataTransfer(); dt.items.add(new File(chunks, 'ref.webm', { type: 'video/webm' }));
    const el = document.querySelector('.rv-file'); el.files = dt.files; X.fire(el, 'change'); for (let k = 0; k < 300 && !S.project.colors.ref; k++) await X.wait(100);
    const C = S.project.colors, hue = h => J.toHsl(h)[0], ok = C.ref && Math.abs(hue(C.bg) - 222) < 14 && Math.abs(hue(C.fg) - 50) < 14 && S.plan.style.schemes.length === 1;
    J.uiApi.pause(); X.$('btnPrev').click(); J.uiApi.pause(); return ok && S.project.style + JSON.stringify(S.project.colors) === before; }"""),
 ('own footage: pictures carry the frame, settings stay in the project, removing them brings the lettering back', """async () => { const S = X.S, C = J.footage.clips, dt = new DataTransfer(), px = () => { const c = document.createElement('canvas'); c.width = 160; c.height = 90; new J.Renderer().frame(c.getContext('2d'), S.plan, J.footageScenes(S.plan)[0].cut.start + 0.3, { scale: 160 / S.plan.W }); return [...c.getContext('2d').getImageData(4, 4, 1, 1).data]; };
    for (const col of ['#ff0000', '#00ff00']) { const c = document.createElement('canvas'); c.width = 320; c.height = 180; const x = c.getContext('2d'); x.fillStyle = col; x.fillRect(0, 0, 320, 180); dt.items.add(new File([await new Promise(r => c.toBlob(r))], col.slice(1) + '.png', { type: 'image/png' })); }
    const el = document.querySelector('.ft-file'); el.files = dt.files; X.fire(el, 'change'); for (let k = 0; k < 100 && !(C.length === 2 && !el.disabled); k++) await X.wait(50);
    const sel = (k, v) => { const e = document.querySelector(`[data-ft="${k}"]`); e.value = v; X.fire(e, 'change'); }; sel('mode', 'caption'); sel('grade', 'none');
    const a = px(), kept = (await J.loadFootageList()).length === 2 && !!S.project.footage && !JSON.stringify(S.project).includes('ff0000'); document.querySelectorAll('.ft-host')[0].querySelectorAll('.ft-list button').forEach(() => document.querySelector('.ft-list button').click());
    await X.wait(100); return a[0] > 200 && a[1] < 60 && kept && C.length === 0 && !J.footageOn(S.plan); }"""),
 ('reference video: a file that is not a video is refused', """async () => { const S = X.S, b = JSON.stringify(S.project), dt = new DataTransfer(); dt.items.add(new File(['nope'], 'a.mp4', { type: 'video/mp4' }));
    const el = document.querySelector('.rv-file'); el.files = dt.files; X.fire(el, 'change'); await X.wait(800); return !document.querySelector('.rv-file').disabled && JSON.stringify(S.project) === b && !X.$('toast').hidden; }"""),
 ('reference video: locked lines, lyrics and line times are left alone', """async () => { const S = X.S, P = S.project; P.overrides = { 1: { lock: true } }; P.timing.lineTimes = { 1: 5 }; J.uiApi.replan(); const lock = JSON.stringify(P.overrides[1]);
    const prof = { v: 1, aspect: 1.78, shot: 0.5, scenes: [{ bg: '#101010', fg: '#FFFFFF', share: 1 }], places: [], enters: [], hold: 12 }, r = J.followReference(P, prof);
    return JSON.stringify(r.overrides[1]) === lock && !('lyrics' in r) && !('timing' in r) && J.followReference(P, { v: 1, scenes: [{ bg: 'red', fg: '<b>' }] }) === null; }"""),
 ('undo: typed cut time', """async () => { const S = X.S, i = document.querySelector('.cut-time'); i.value = '1.11'; X.fire(i, 'change');
    const a = !!S.project.overrides[0].cutTime; X.key('KeyZ', { ctrlKey: true }); return a && !(S.project.overrides[0] || {}).cutTime; }"""),
 ('undo: clearing the hand-set times', """async () => { const S = X.S; S.project.timing.lineTimes = { 0: 1, 1: 4 }; J.uiApi.replan(); X.$('btnResetTimes').click();
    X.key('KeyZ', { ctrlKey: true }); return S.project.timing.lineTimes[1] === 4; }"""),
 ('undo: last line length', """async () => { const S = X.S, i = document.querySelector('.last-dur'); i.value = '7'; X.fire(i, 'change'); const a = S.project.timing.lastDur === 7;
    X.key('KeyZ', { ctrlKey: true }); return a && !S.project.timing.lastDur; }"""),
 ('timeline: a fast drag keeps the line it started on', """async () => { const S = X.S, c = X.$('timeline'), r = c.getBoundingClientRect(), L = S.plan.lines[2];
    c.setPointerCapture = () => {}; const px = t => r.left + t / S.plan.duration * r.width, y = r.top + 3;
    const ev = (n, x) => c.dispatchEvent(new PointerEvent(n, { clientX: x, clientY: y, pointerId: 1, bubbles: true, shiftKey: true }));
    ev('pointerdown', px(L.start)); ev('pointermove', px(L.start + 0.5)); ev('pointerup', px(L.start + 0.5)); await X.wait(120);
    const T = S.project.timing.lineTimes; return !('-1' in T) && Math.abs(T[2] - L.start - 0.5) < 0.1; }"""),
 ('tap sync: a held key counts once', """async () => { const S = X.S; X.$('btnTap').click(); await X.wait(150); X.key('Space'); for (let k = 0; k < 6; k++) X.key('Space', { repeat: true });
    const n = S.tap ? S.tap.i : -1; if (S.tap) X.key('Escape'); return n === 1; }"""),
 ('playback: starts after the end of the song without jumping back', """async () => { const S = X.S; X.song(3); J.uiApi.seek(6); X.$('btnPlay').click(); await X.wait(350); const t = S.t; J.uiApi.pause(); return t > 5.9 && t < 8; }"""),
 ('playback: the song is not looped at its end', """async () => { const S = X.S; X.song(1); J.uiApi.seek(0.2); X.$('btnPlay').click(); await X.wait(1700); const t = S.t; J.uiApi.pause(); return t > 1.2; }"""),
 ('PC font: can be exported and survives a reload', """async () => { const S = X.S; X.$('localFont').value = '游明朝 Demibold'; X.$('btnAddFont').click(); await X.wait(60);
    const lost = J.missingUserFonts(Object.values(S.project.fonts)); J.uiApi.flushSave(); const k = S.project.fonts.display;
    delete J.FONTS[k]; const f = new File([JSON.stringify(S.project)], 'a.json'); const dt = new DataTransfer(); dt.items.add(f);
    X.$('fileProject').files = dt.files; X.fire(X.$('fileProject'), 'change'); await X.wait(300);
    return !lost.length && S.project.fonts.display === k && J.FONTS[k].family === '"游明朝 Demibold"' && !J.missingUserFonts([k]).length; }"""),
 ('lyrics: a new first line keeps the settings of the others', """async () => { const S = X.S; S.project.overrides = { 1: { cuts: 3 } }; S.project.timing.lineTimes = { 1: 5, 2: 9 }; S.project.exportRange = { from: 1, to: 2 }; J.uiApi.replan();
    await X.lyrics('あたらしいぎょう\\n' + S.project.lyrics); const P = S.project;
    return !!P.overrides[2] && P.overrides[2].cuts === 3 && !P.overrides[1] && P.timing.lineTimes[2] === 5 && P.timing.lineTimes[3] === 9 && P.exportRange.from === 2 && P.exportRange.to === 3; }"""),
 ('lyrics: a removed line takes only its own settings, and undo brings them back', """async () => { const S = X.S, L0 = S.project.lyrics; S.project.overrides = { 0: { cuts: 2 }, 2: { cuts: 3 } }; J.uiApi.replan();
    await X.lyrics(L0.split('\\n').slice(1).join('\\n')); const a = S.project.overrides[1] && S.project.overrides[1].cuts === 3 && !S.project.overrides[0];
    X.$('btnUndoEdit').click(); const o = S.project.overrides; return !!a && S.project.lyrics === L0 && o[0].cuts === 2 && o[2].cuts === 3; }"""),
 ('lyrics: rewording a line keeps its settings', """async () => { const S = X.S; S.project.overrides = { 1: { cuts: 3 } }; J.uiApi.replan(); const r = S.project.lyrics.split('\\n'); r[1] = 'まったくちがう'; await X.lyrics(r.join('\\n'));
    return S.project.overrides[1].cuts === 3; }"""),
 ('LRC: seconds never round up to 60', """async () => !/:60/.test(J.lrcText(Object.assign(J.defaultProject(), { lyrics: 'a\\nb', timing: { lineTimes: { 0: 1, 1: 59.997 } } }))) && !/:60/.test(J.srtToLyrics('1\\n00:00:59,997 --> 00:01:03,000\\nあ').lyrics)"""),
 ('LRC: word time tags are not lyrics', """async () => J.parseLyrics('[00:01.00]<00:01.00>よあけ <00:01.80>のいろ').lines[0].text === 'よあけ のいろ'"""),
 ('LRC: [offset] moves the times when a file is loaded', """async () => { const S = X.S; window.confirm = () => true; const dt = new DataTransfer(); dt.items.add(new File(['[offset:500]\\n[00:02.00]あ\\n[00:04.00]い'], 'a.lrc'));
    X.$('fileLrc').files = dt.files; X.fire(X.$('fileLrc'), 'change'); await X.wait(300); return Math.abs(S.plan.lines[0].lrc - 1.5) < 1e-6 && Math.abs(S.plan.lines[1].lrc - 3.5) < 1e-6; }"""),
 ('LRC: a GBK file (Chinese) and a Shift_JIS file (Japanese) are both readable', """async () => { const S = X.S; window.confirm = () => true;
    const load = async hex => { const dt = new DataTransfer(); dt.items.add(new File([Uint8Array.from(hex.match(/../g), h => parseInt(h, 16))], 'a.lrc'));
      X.$('fileLrc').files = dt.files; X.fire(X.$('fileLrc'), 'change'); await X.wait(300); return S.plan.lines[0].text; };
    return await load('5b30303a30312e30305dd4c2c1c1b4fab1edced2b5c4d0c4') === '月亮代表我的心' && await load('5b30303a30312e30305d96e996be82af82cc8bf3') === '夜明けの空'; }"""),
 ('project file: unknown values fall back instead of breaking the page', """async () => { const S = X.S; const dt = new DataTransfer(); dt.items.add(new File([JSON.stringify({ lyrics: 'あ\\nい', style: 'nope', aspect: 'x', fps: 'a', res: null, seed: 'q', title: 5, fx: { motion: 'z' } })], 'a.json'));
    X.$('fileProject').files = dt.files; X.fire(X.$('fileProject'), 'change'); await X.wait(300); const P = S.project;
    return P.lyrics === 'あ\\nい' && !!J.STYLES[P.style] && P.aspect === '16:9' && P.fps === 24 && P.res === 1080 && Number.isInteger(P.seed) && isFinite(P.fx.motion) && S.plan.lines.length === 2; }"""),
 ('project file: another kind of JSON is refused', """async () => { const S = X.S, L0 = S.project.lyrics; const dt = new DataTransfer(); dt.items.add(new File(['{"cuts":[],"generator":"JIZURA","version":2}'], 'a_ae.json'));
    X.$('fileProject').files = dt.files; X.fire(X.$('fileProject'), 'change'); await X.wait(300); return S.project.lyrics === L0; }"""),
 ('keys: arrows on a slider do not move the playhead', """async () => { const S = X.S; J.uiApi.seek(2); X.key('ArrowRight', { on: X.$('vol') }); return S.t === 2; }"""),
]
async def main():
    bad = 0
    async with async_playwright() as p:
        b = await p.chromium.launch(channel=os.environ.get('JIZURA_BROWSER') or None, args=['--autoplay-policy=no-user-gesture-required'])
        for name, js in CASES:
            cx = await b.new_context(viewport={'width': 1440, 'height': 900}); pg = await cx.new_page(); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.route('**/*', lambda r: r.continue_() if r.request.url.startswith('file:') else r.abort())
            await pg.add_init_script("try{localStorage.setItem('jizura.tourDone','1');localStorage.setItem('jizura.mode','pro')}catch(e){}")
            await pg.goto('file://' + PAGE); await pg.wait_for_timeout(300); await pg.evaluate(HELP)
            await pg.evaluate("async t => { X.S.project.lyrics = t; X.$('lyrics').value = t; J.uiApi.replan(); }", LYR)
            try: ok = await pg.evaluate(js)
            except Exception as e: ok = False; errs.append(str(e)[:200])
            if not ok or errs: bad += 1
            print('ok  ' if ok and not errs else 'FAIL', name, *(errs[:2]))
            await cx.close()
        await b.close()
    print('all ok' if not bad else f'{bad} failed'); sys.exit(1 if bad else 0)
asyncio.run(main())
