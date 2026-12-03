// Chapter 2's weather-combination puzzle (the Sleeping Bell: hail) and its challenge island (Hailstone Hollow: fog → hail → blizzard)
// played with REAL TOUCH ONLY via the thumb bot (joystick, camera drags, USE / +/- / tool buttons). Page state is only read.
// QA_URL='http://localhost:4184/?norender=1' node qa/combos-touch.cjs
const { sleep, launch, check, results, shot } = require('./lib.cjs');
const { thumb } = require('./thumb.cjs');
(async () => {
  const t0 = Date.now();
  const { browser, ctx, page, logs } = await launch({ mobile: true, w: 844, h: 390 });
  await page.evaluate(() => localStorage.setItem('weather-thieves-progress-v1', JSON.stringify({ chapter: 2, unlocked: 2, done: [1], memories: [], flags: {} })));
  await page.reload(); await page.waitForFunction(() => window.__game && __game.state === 'title', null, { timeout: 120000 });
  const log = (...a) => console.log('  ·', ((Date.now() - t0) / 1000).toFixed(0) + 's', ...a.map((x) => (typeof x === 'object' ? JSON.stringify(x) : x)));
  const T = await thumb(page, ctx), ev = T.ev;
  await T.tapSel('#begin'); await page.waitForFunction(() => __game.chapterNo === 2 && __game.state !== 'loading' && !document.getElementById('chapterCard').classList.contains('show'), null, { timeout: 90000 }); await sleep(800); await T.flush();
  check('Continue drops a touch player into chapter 2', await ev(() => __game.chapterNo === 2 && __game.state === 'play'));
  await T.calibrate();
  const X = (f) => ev(f);
  const bell = await X(() => { const o = __game.extras.combo; return { base: o.base.toArray(), pos: o.pos.toArray(), glint: o.glintAt.toArray() }; });
  // 1. the Sleeping Bell: gust Pitter (Wind) so he drizzles, then breathe Frost through the drizzle -> hail
  const vs = await T.viewSpot(bell.base, 4, 7); log('bell view spot', vs); await T.walkTo(vs[0], vs[1], 1.0);
  for (let k = 0; k < 5 && !(await X(() => __game.extras.combo.done)); k++) {
    await T.tool(2); await T.holdUse(await T.surf(bell.base), () => __game.extras.combo.pitter.dripT > 0, 5000);
    await T.tool(4); await T.holdUse(await T.surf(bell.base), () => __game.extras.combo.done, 8000); log('bell try', k, await X(() => ({ p: +__game.extras.combo.p.toFixed(2), drip: +__game.extras.combo.pitter.dripT.toFixed(1), tried: __game.extras.combo.tried })));
  }
  check('touch: Wind makes Pitter drizzle and Frost through it (hail) cracks the dome', await X(() => __game.extras.combo.done && !__game.extras.combo.v.dome.visible));
  await sleep(600); await shot(page, 'qa/shots/combo-touch-bell.png');
  await T.walkTo(bell.glint[0], bell.glint[2], 0.6, 15000);
  check('touch: walking into the memory glint collects it', await T.until(() => __game.extras.glints.every((g) => g.got) && JSON.parse(localStorage.getItem('weather-thieves-progress-v1')).memories.includes('combo2'), 4000));
  // 2. the bridge appeared: walk across it with the joystick
  const br = await X(() => { const x = __game.extras; return { on: x.bridgeOn, a: x.bridgeA.toArray(), b: x.bridgeB.toArray(), q: [x.isl.x, x.isl.y, x.isl.z], totems: x.isle.totems.map((t) => t.pos.toArray()) }; });
  check('touch: the bridge to Hailstone Hollow is up', br.on);
  const back = [br.a[0] + (br.a[0] - br.b[0]) * 0.25, br.a[2] + (br.a[2] - br.b[2]) * 0.25]; await T.walkTo(back[0], back[1], 1.2, 20000); await T.walkTo(br.a[0], br.a[2], 1.0, 15000); await T.walkTo(br.b[0], br.b[2], 1.0, 30000);
  const ti = br.totems; await T.walkTo((br.q[0] + br.b[0]) / 2, (br.q[2] + br.b[2]) / 2, 1.2, 15000);
  check('touch: joystick walk over the bridge onto the island', await X(() => __game.terrain.islands.find((i) => i.heightAt(__game.player.pos.x, __game.player.pos.z) > -Infinity)?.id === 'isle2'));
  // 3. stone 1 — fog: carry Fen's cloud, stretch it with +, hold it low over the stone
  const S = () => X(() => __game.extras.isleState().s);
  const spot = async (i) => { const v = await T.viewSpot(ti[i], 3.5, 6, true); if (v) await T.walkTo(v[0], v[1], 1.0, 15000); };
  await spot(0); check('touch: grab Fen’s cloud', await T.grabCloud('fen')); await T.holdBtn('#bPlus', 2600); await T.aimAt(await T.surf(ti[0]));
  check('touch: stone 1 (fog) wakes', await T.until(() => __game.extras.isleState().s >= 1, 25000)); log('after fog', await S());
  await T.tool(0); await T.tapSel('#bUse'); await sleep(300); await T.tapSel('#bMinus').catch(() => {}); await sleep(200);
  // 4. stone 2 — hail via the island's own Pitter
  await spot(1);
  for (let k = 0; k < 5 && (await S()) < 2; k++) { await T.tool(2); await T.holdUse(await T.surf(ti[1]), () => __game.extras.isle.totems[1].pitter.dripT > 0, 5000); await T.tool(4); await T.holdUse(await T.surf(ti[1]), () => __game.extras.isleState().s >= 2, 8000); log('hail try', k, await X(() => ({ p: +__game.extras.isle.totems[1].p.toFixed(2), tried: __game.extras.isle.totems[1].tried }))); }
  check('touch: stone 2 (hail) wakes', (await S()) >= 2);
  // 5. stone 3 — blizzard: carry a cloud, Frost (snow), then Wind while the snow still falls
  await spot(2); const fenc = await X(() => __game.world.fenCloud.pos.toArray()); log('fen cloud', fenc); check('touch: grab Fen’s cloud again', await T.grabCloud('fen'));
  for (let k = 0; k < 5 && (await S()) < 3; k++) { await T.tool(4); await T.holdUse(await T.surf(ti[2]), () => false, 1700); await T.tool(2); await T.holdUse(await T.surf(ti[2]), () => __game.extras.isleState().s >= 3, 3600); log('blizzard try', k, await X(() => ({ p: +__game.extras.isle.totems[2].p.toFixed(2), f: __game.extras.isle.totems[2].f && { snow: +__game.extras.isle.totems[2].f.snow.toFixed(2), gust: +__game.extras.isle.totems[2].f.gust.toFixed(1) } }))); }
  check('touch: stone 3 (blizzard) wakes — Hailstone Hollow complete', await X(() => !!__game.extras.isleState().done));
  await T.tool(0); await T.tapSel('#bUse'); await sleep(1500);
  await shot(page, 'qa/shots/challenge-touch-isle2.png');
  const c = await X(() => __game.extras.isle.Q.toArray()); await T.walkTo(c[0] + 1.2, c[2] + 0.4, 0.5, 12000);
  const fin = await T.until(() => { const d = JSON.parse(localStorage.getItem('weather-thieves-progress-v1')); return d.memories.includes('isle2') && d.stickers.includes('isle-2'); }, 6000);
  check('touch: chest memory collected + "Hailstone Hollow" sticker unlocked', fin, JSON.stringify(await X(() => { const d = JSON.parse(localStorage.getItem('weather-thieves-progress-v1')); return { m: d.memories, s: d.stickers.filter((x) => /isle|combo/.test(x)) }; })));
  console.log('combo + challenge island by touch took', ((Date.now() - t0) / 1000).toFixed(0), 's real time');
  check('no console errors', logs.length === 0, logs.slice(0, 3).join(' | '));
  const bad = results.filter((x) => !x.ok); console.log(bad.length ? 'RESULT: ' + bad.length + ' FAILED' : 'RESULT: ALL ' + results.length + ' CHECKS PASSED'); await browser.close(); process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error('TEST CRASH', e); process.exit(2); });
