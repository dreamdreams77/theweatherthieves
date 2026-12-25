// The way a real phone plays it: rendering ON, opening ON, 360-412 px screens. A player who only taps the scene must get through the intro and walk.
const { chromium, devices } = require('playwright'); const { sleep, check, results } = require('./lib.cjs');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
  for (const [w, h] of [[360, 666], [412, 760]]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, userAgent: devices['Pixel 7'].userAgent }), p = await c.newPage(), errs = [];
    p.on('pageerror', (e) => errs.push(e.message)); await p.goto((process.env.QA_URL || 'http://localhost:4173/').split('?')[0] + '?nosw=1'); await p.waitForFunction(() => window.__game && __game.state === 'title', null, { timeout: 90000 });
    const g = (f, a) => p.evaluate(f, a); await p.tap('#begin'); await p.waitForFunction(() => __game.state === 'opening', null, { timeout: 20000 }); await sleep(1500); await p.touchscreen.tap(w / 2, h * 0.4); await p.waitForFunction(() => __game.ui.dlg.active, null, { timeout: 20000 });
    const ui = await g(() => ({ stick: getComputedStyle(document.querySelector('#stick')).visibility, use: getComputedStyle(document.querySelector('#bUse')).visibility, tip: document.querySelector('#dNext').textContent }));
    check(`${w}px: controls step aside and the box says how to continue`, ui.stick === 'hidden' && ui.use === 'hidden' && /tap anywhere/i.test(ui.tip), JSON.stringify(ui));
    const i0 = await g(() => __game.ui.dlg.i); for (let k = 0; k < 4; k++) { await p.touchscreen.tap(w / 2, h * 0.35); await sleep(350); } check(`${w}px: tapping the scene (not the box) advances the story`, (await g(() => __game.ui.dlg.i)) > i0);
    await p.tap('#dSkip'); await p.waitForFunction(() => __game.state === 'play' && !__game.player.locked, null, { timeout: 15000 }).catch(() => {}); check(`${w}px: Skip ends the intro and hands over control`, await g(() => __game.state === 'play' && !__game.player.locked && getComputedStyle(document.querySelector('#stick')).visibility === 'visible'));
    const q = await g(() => { const r = document.querySelector('#stick').getBoundingClientRect(), hit = (x, y) => document.elementFromPoint(x, y)?.closest('#stick') != null; return { x: r.x + r.width / 2, y: r.y + r.height / 2, all: [0.12, 0.5, 0.8].every((k) => hit(r.x + r.width * k, r.y + r.height / 2)), p: __game.player.pos.toArray() }; });
    check(`${w}px: nothing covers the joystick`, q.all); const cd = await c.newCDPSession(p), T = (type, x, y) => cd.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    await T('touchStart', q.x, q.y); await T('touchMove', q.x, q.y - 20); await T('touchMove', q.x, q.y - 45); await p.waitForFunction((a) => Math.hypot(__game.player.pos.x - a[0], __game.player.pos.z - a[2]) > 1, q.p, { timeout: 15000 }).catch(() => {}); await T('touchEnd');
    const d = await g((a) => Math.hypot(__game.player.pos.x - a[0], __game.player.pos.z - a[2]), q.p); check(`${w}px: the joystick walks Juno`, d > 1, d.toFixed(2) + ' m'); check(`${w}px: no page errors`, !errs.length, errs[0]); await c.close();
  }
  const bad = results.filter((x) => !x.ok); console.log(bad.length ? 'RESULT: ' + bad.length + ' FAILED' : 'RESULT: ALL ' + results.length + ' CHECKS PASSED'); await b.close(); process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error('TEST CRASH', e); process.exit(2); });
