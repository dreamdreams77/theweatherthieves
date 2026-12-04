// Home hub test: the Weather Garden (chapter 1) + Tinker Bench upgrades. Real keyboard / mouse / touch events only;
// page state is READ to decide what to do. The save is seeded through localStorage before load (like a returning player).
// Run against your own preview: QA_URL='http://localhost:4182/?norender=1' node qa/hub.cjs
const { sleep, launch, check, results, shot } = require('./lib.cjs');
const URL = process.env.QA_URL || 'http://localhost:4173/?norender=1';
const KEY = 'weather-thieves-progress-v1';
const MEM = ['cottage', 'pond', 'ring', 'rise', 'rainbow', 'c2a', 'c2b', 'c2c', 'c3a', 'c3b', 'c4a', 'c4b'];
const OUT = 'qa/shots/';
async function seed(page, save) { await page.evaluate(([k, s]) => { localStorage.clear(); localStorage.setItem(k, JSON.stringify(s)); }, [KEY, save]); await page.reload(); await page.waitForFunction(() => window.__game && window.__game.state === 'title', null, { timeout: 120000 }); }
(async () => {
  const { browser, page, logs } = await launch({ w: 1280, h: 720, url: URL });
  const ev = (f, a) => page.evaluate(f, a);
  // 12 memories + 4 chapters (12) + one gold trial (3) = 27 Sparks
  await seed(page, { chapter: 1, unlocked: 4, done: [1, 2, 3, 4], memories: MEM, trials: { 1: { time: 60, medal: 'gold' } }, flags: { openingSeen: true } });
  const S = () => ev(() => { const g = __game; return { p: g.player.pos.toArray(), yaw: g.rig.yaw, held: g.tools.held?.id || null, tool: g.tools.tool, dlg: g.ui.dlg.active }; });
  const keys = new Set();
  const setKeys = async (want) => { for (const k of [...keys]) if (!want.has(k)) { await page.keyboard.up(k); keys.delete(k); } for (const k of want) if (!keys.has(k)) { await page.keyboard.down(k); keys.add(k); } };
  const flush = async () => { for (let i = 0; i < 40; i++) { if (!(await ev(() => __game.ui.dlg.active))) return i; await page.keyboard.press('Enter'); await sleep(120); } return 40; };
  const press = async (k) => { await page.keyboard.press(k); await sleep(80); };
  const proj = (pt) => ev((p) => { const g = __game, V = g.camera.position.constructor; const v = new V(...p).project(g.camera); return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (-v.y * 0.5 + 0.5) * innerHeight, vis: v.z < 1 && Math.abs(v.x) < 0.92 && Math.abs(v.y) < 0.85 }; }, pt);
  const faceCamera = async (pt) => { for (let i = 0; i < 16; i++) { const s = await proj(pt); if (s.vis) return s; const st = await S(); const want = Math.atan2(-(pt[0] - st.p[0]), -(pt[2] - st.p[2])); const d = Math.atan2(Math.sin(want - st.yaw), Math.cos(want - st.yaw));
      await page.mouse.move(640, 360); await page.mouse.down({ button: 'right' }); await page.mouse.move(640 - (Math.abs(d) > 0.9 ? Math.sign(d) * 90 : Math.sign(d) * 30), 360, { steps: 4 }); await page.mouse.up({ button: 'right' }); await sleep(150); } return proj(pt); };
  const walkTo = async (x, z, tol = 1.2, timeout = 40000) => { const t0 = Date.now(); let last = null, lastT = Date.now(); while (Date.now() - t0 < timeout) { if (await ev(() => __game.ui.dlg.active)) { await setKeys(new Set()); await flush(); }
      const st = await S(), dx = x - st.p[0], dz = z - st.p[2], d = Math.hypot(dx, dz); if (d < tol) { await setKeys(new Set()); return true; }
      const fx = -Math.sin(st.yaw), fz = -Math.cos(st.yaw), rx = Math.cos(st.yaw), rz = -Math.sin(st.yaw), f = (dx * fx + dz * fz) / d, r = (dx * rx + dz * rz) / d; const want = new Set(); if (f > 0.35) want.add('KeyW'); if (f < -0.35) want.add('KeyS'); if (r > 0.35) want.add('KeyD'); if (r < -0.35) want.add('KeyA');
      if (last && Math.hypot(st.p[0] - last[0], st.p[2] - last[2]) < 0.25 && Date.now() - lastT > 1500) { want.add('Space'); lastT = Date.now(); last = null; } else if (!last || Date.now() - lastT > 1500) { last = st.p; lastT = Date.now(); }
      await setKeys(want); await sleep(60); } await setKeys(new Set()); return false; };
  // live measurements of the real mechanics (read only: the frost probe runs frostAt on a copy of the live frost cone)
  const frostReach = () => ev(() => { const W = __game.weather, f = W.frost, O = f.origin.clone(); let reach = 0; for (let d = 0.5; d < 20; d += 0.25) { const v = W.frostAt.call({ frost: { ...f, power: 1 } }, O.clone().addScaledVector(f.dir, d)); if (v > 0) reach = d; } return { range: f.range, tan: f.tan, reach }; });
  const holdTool = async (key, read, ms = 700) => { await press(key); await page.mouse.move(640, 470); await page.mouse.down(); await sleep(ms); const r = await read(); await page.mouse.up(); await sleep(200); return r; };
  const gust = () => ev(() => ({ strength: +__game.weather.gust.strength.toFixed(2), range: +__game.weather.gust.range.toFixed(2), active: __game.weather.gust.active }));
  const frostNow = () => ev(() => __game.weather.frost.active);

  // ---- 1. begin, walk from the spawn to the Weather Garden with real keys
  await page.click('#begin'); await sleep(400); await flush();
  const gd = await ev(() => { const g = __game.world.garden; return { entry: g.entry.toArray(), gate: g.gate.toArray(), bench: g.benchPos.toArray(), stages: g.stages }; });
  check('garden stages follow the save (chapters 1-4 done → all five shining)', Object.values(gd.stages || {}).every((v) => v === 2), JSON.stringify(gd.stages));
  let ok = true; for (const [x, z] of [[6, 3], [9.3, -0.6], [13, -1.6], [gd.entry[0], gd.entry[2]], [gd.gate[0], gd.gate[2]], [gd.bench[0] - 2.1, gd.bench[2] + 0.3]]) ok = (await walkTo(x, z)) && ok;
  const st0 = await S(); check('walked on foot across the garden bridge to the Tinker Bench', ok && Math.hypot(st0.p[0] - gd.bench[0], st0.p[2] - gd.bench[2]) < 3.3, st0.p.map((v) => v.toFixed(1)).join(','));
  const lit = await ev(() => __game.world.garden.items.map((o) => +o.lit.toFixed(2))); check('all five garden keepsakes are lit', lit.every((v) => v > 0.9), lit.join(','));
  await shot(page, OUT + 'hub-garden.png');

  // ---- 2. measure the tools before any upgrade (real key + mouse use)
  const f0 = await holdTool('Digit5', frostReach); const w0 = await holdTool('Digit3', gust);
  check('baseline frost cone (range 10 m)', f0.range === 10 && f0.reach > 9 && f0.reach <= 10, JSON.stringify(f0));
  check('baseline gust (strength 17, range 15 m)', w0.active && w0.strength === 17 && w0.range === 15, JSON.stringify(w0));
  await press('Digit1'); let held = null; for (let i = 0; i < 5 && !held; i++) { await flush(); const c = await faceCamera(await ev(() => __game.world.fenCloud.pos.toArray())); await page.mouse.move(c.x, c.y); await sleep(200); await page.mouse.down(); await sleep(70); await page.mouse.up(); await sleep(400); held = (await S()).held; }
  await flush(); const fp0 = await ev(() => __game.tools.held?.footprint); check('picked up Drizzle with a real click (to measure rain footprint)', held === 'fen', 'held=' + held + ' fp=' + fp0?.toFixed(3));

  // ---- 3. open the bench with F, buy with real clicks + keyboard
  if (Math.hypot((await S()).p[0] - gd.bench[0], (await S()).p[2] - gd.bench[2]) > 3) await walkTo(gd.bench[0] - 2.1, gd.bench[2] + 0.3, 0.8);
  await press('KeyF'); await sleep(300);
  check('F at the bench opens the Tinker Bench overlay', await ev(() => !document.getElementById('bench').classList.contains('hidden') && __game.hub.open));
  const sp = () => ev(() => +document.getElementById('bnN').textContent);
  check('Sparks = 12 memories + 12 chapters + 3 gold medal = 27', (await sp()) === 27, 'shown ' + (await sp()));
  await page.screenshot({ path: OUT + 'hub-bench-desktop.png', timeout: 120000 });
  const lv = () => ev(() => JSON.parse(localStorage.getItem('weather-thieves-progress-v1')).upgrades || {});
  const same = (a, b) => ['cloud', 'rain', 'wind', 'sun', 'frost'].every((k) => (a[k] || 0) === (b[k] || 0));
  const buy = async (t, l) => { await page.click(`.bnRow[data-tool="${t}"] .bnBuy[data-lv="${l}"]`); await sleep(150); };
  await buy('rain', 1); await buy('wind', 1); await buy('frost', 1); await buy('frost', 2);
  check('real clicks bought Rain 1, Wind 1, Frost 1+2 (10 Sparks)', same(await lv(), { rain: 1, wind: 1, frost: 2 }) && (await sp()) === 17, JSON.stringify(await lv()) + ' sparks ' + (await sp()));
  // keyboard: focus walks to the first buy button (Cloud 1) with the arrow keys, Enter buys it
  await ev(() => document.activeElement?.blur()); await press('ArrowDown'); const foc = await ev(() => document.activeElement?.dataset?.tool + document.activeElement?.dataset?.lv); await press('Enter');
  check('keyboard (arrow + Enter) buys Cloud 1', foc === 'cloud1' && (await lv()).cloud === 1 && (await sp()) === 15, 'focused ' + foc + ' sparks ' + (await sp()));
  const pips = await ev(() => [...document.querySelectorAll('#toolbar .tool .pips')].map((p) => p.querySelectorAll('i.on').length).join(''));
  check('toolbar pips show the new levels (cloud rain wind sun frost)', pips === '11102', pips);
  check('sticker "First Tinker" unlocked by the first upgrade', await ev(() => __game.stickers.has('tink-1') && !__game.stickers.has('tink-all')));
  await press('Escape'); await sleep(200); check('Esc closes the bench and play resumes', await ev(() => document.getElementById('bench').classList.contains('hidden') && !__game.hub.open && !__game.paused));

  // ---- 4. the mechanics really changed
  await page.waitForFunction(() => __game.tools.held?.fpMul !== 1, null, { timeout: 5000 }).catch(() => {}); const fp1 = await ev(() => __game.tools.held?.footprint); check('Rain 1: carried cloud rains on a 12% wider footprint', fp1 / fp0 > 1.1 && fp1 / fp0 < 1.14, (fp1 / fp0).toFixed(3) + ' ' + JSON.stringify(await ev(() => { const c = __game.tools.held; return c && { id: c.id, held: c.held, fpMul: c.fpMul, st: c.stretch, fx: __game.hub.fx.foot, state: __game.state, bench: __game.benchOpen, paused: __game.paused }; })));
  check('Cloud 1: carry reach 30 m', await ev(() => __game.hub.fx.reach === 4));
  for (let i = 0; i < 4 && (await S()).held; i++) { await page.mouse.move(640, 600); await sleep(100); await page.mouse.down(); await sleep(70); await page.mouse.up(); await sleep(300); }
  const f1 = await holdTool('Digit5', frostReach); const w1 = await holdTool('Digit3', gust);
  check('Frost 2: frost breath reaches 13 m in a wider cone', f1.range === 13 && f1.tan === 0.48 && f1.reach > 12 && f1.reach > f0.reach + 2.5, JSON.stringify(f1));
  check('Wind 1: gusts 12% stronger (19.04), range unchanged', w1.active && w1.strength === 19.04 && w1.range === 15, JSON.stringify(w1));

  // ---- 5. spend the rest; a purchase you can't afford is refused
  await press('KeyF'); await sleep(250); if (!(await ev(() => __game.hub.open))) { await walkTo(gd.bench[0] - 2.1, gd.bench[2] + 0.3, 0.8); await press('KeyF'); await sleep(250); }
  await buy('sun', 1); await buy('cloud', 2); await buy('rain', 2); await buy('wind', 2);
  check('bought Sun 1, Cloud 2, Rain 2, Wind 2 → 1 Spark left', (await sp()) === 1 && same(await lv(), { rain: 2, wind: 2, frost: 2, cloud: 2, sun: 1 }), 'sparks ' + (await sp()) + ' ' + JSON.stringify(await lv()));
  check('sticker "Well Equipped" (every tool level 1)', await ev(() => __game.stickers.has('tink-all') && !__game.stickers.has('tink-max')));
  await buy('sun', 2); const msg = await ev(() => document.getElementById('bnMsg').textContent);
  check('Sun 2 (4 Sparks) with 1 Spark is refused', (await lv()).sun === 1 && (await sp()) === 1 && /Not enough/.test(msg), msg);
  await page.screenshot({ path: OUT + 'hub-bench-desktop-bought.png', timeout: 120000 }); await press('Escape'); await sleep(150);

  // ---- 6. persists after reload; pause-menu entry works anywhere
  await page.reload(); await page.waitForFunction(() => window.__game && window.__game.state === 'title', null, { timeout: 120000 });
  const up = await ev(() => ({ ...__game.hub && JSON.parse(localStorage.getItem('weather-thieves-progress-v1')).upgrades })); check('upgrades persist after reload', same(up, { rain: 2, wind: 2, frost: 2, cloud: 2, sun: 1 }) && (await ev(() => __game.hub.fx.gust === 1.2 && __game.hub.fx.frostRange === 13)), JSON.stringify(up));
  check('pips restored on the toolbar after reload', (await ev(() => [...document.querySelectorAll('#toolbar .tool .pips')].map((p) => p.querySelectorAll('i.on').length).join(''))) === '22212');
  await page.click('#begin'); await sleep(400); await flush();
  await press('Escape'); await sleep(200); await page.click('#pBench'); await sleep(250);
  check('pause menu → Tinker Bench button opens the bench', await ev(() => __game.hub.open && document.getElementById('pause').classList.contains('hidden')));
  await press('Escape'); await sleep(200); check('closing it returns to the pause menu', await ev(() => !__game.hub.open && __game.paused)); await press('Escape'); await sleep(150);
  check('no console errors (desktop)', logs.length === 0, logs.slice(0, 3).join(' | '));

  // ---- 7. phone: portrait + landscape, real touch through CDP
  for (const [w, h, tag] of [[390, 844, 'portrait'], [844, 390, 'landscape']]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }); const pg = await ctx.newPage(); const plog = [];
    pg.on('console', (m) => { if (m.type() === 'error' && !/Blocked call to navigator\.vibrate/.test(m.text())) plog.push(m.text()); }); // Chrome's no-user-gesture vibrate intervention (sticker toast at load) is not a page error pg.on('pageerror', (e) => plog.push('PAGEERROR ' + e.message));
    await pg.goto(URL); await pg.waitForFunction(() => window.__game && window.__game.state === 'title', null, { timeout: 120000 });
    await seed(pg, { chapter: 1, done: [1], memories: ['cottage', 'pond', 'ring'], flags: { openingSeen: true } }); // 3 + 3 = 6 Sparks
    const cdp = await ctx.newCDPSession(pg); const tap = async (sel) => { const r = await pg.evaluate((s) => { const e = document.querySelector(s); e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, sel); const pt = [{ x: r.x, y: r.y, id: 1 }]; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt }); await sleep(60); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(200); };
    await tap('#begin'); await sleep(500); for (let i = 0; i < 40 && (await pg.evaluate(() => __game.ui.dlg.active)); i++) await tap('#dlg');
    await tap('#pauseBtn'); await tap('#pBench');
    check(`[${tag}] touch: pause → Tinker Bench opens`, await pg.evaluate(() => __game.hub.open));
    const fit = await pg.evaluate(() => { const c = document.querySelector('#bench .bnCard').getBoundingClientRect(); return c.left >= 0 && c.right <= innerWidth + 0.5 && c.top >= 0 && c.bottom <= innerHeight + 0.5 && document.documentElement.scrollWidth <= innerWidth; });
    check(`[${tag}] overlay fits the screen (no sideways scroll)`, fit);
    await pg.screenshot({ path: OUT + `hub-phone-${tag}.png`, timeout: 120000 });
    await tap('.bnRow[data-tool="wind"] .bnBuy[data-lv="1"]'); await tap('.bnRow[data-tool="wind"] .bnBuy[data-lv="2"]');
    const L = await pg.evaluate(() => ({ wind: __game.hub && JSON.parse(localStorage.getItem('weather-thieves-progress-v1')).upgrades.wind, sp: +document.getElementById('bnN').textContent }));
    check(`[${tag}] touch buys Wind 1 + 2 (6 Sparks)`, L.wind === 2 && L.sp === 0, JSON.stringify(L));
    await tap('.bnRow[data-tool="rain"] .bnBuy[data-lv="1"]');
    check(`[${tag}] touch purchase without Sparks is refused`, await pg.evaluate(() => !(JSON.parse(localStorage.getItem('weather-thieves-progress-v1')).upgrades.rain) && /Not enough/.test(document.getElementById('bnMsg').textContent)));
    const pp = await pg.evaluate(() => [...document.querySelectorAll('#toolbar .tool .pips')].map((p) => p.querySelectorAll('i.on').length).join(''));
    await tap('#bnClose'); check(`[${tag}] close returns to pause; toolbar pips show Wind 2`, (await pg.evaluate(() => !__game.hub.open && __game.paused)) && pp === '00200', pp);
    await tap('#pResume'); await shot(pg, OUT + `hub-phone-${tag}-pips.png`);
    check(`[${tag}] no console errors`, plog.length === 0, plog.slice(0, 3).join(' | ')); await ctx.close();
  }
  const bad = results.filter((r) => !r.ok); console.log(bad.length ? 'RESULT: ' + bad.length + ' FAILED' : 'RESULT: ALL ' + results.length + ' CHECKS PASSED');
  await browser.close(); process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error('TEST CRASH', e); process.exit(2); });
