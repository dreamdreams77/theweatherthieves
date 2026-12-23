// Side quests: talk (F / tap Fen / Talk button), quest targets spawn, each solved with its weather through the real tools, turn in, rewards.
const { sleep, launch, check, results, shot } = require('./lib.cjs');
(async () => {
  let { browser, page, logs } = await launch({ w: 1000, h: 560 });
  const ev = (f, a) => page.evaluate(f, a);
  const flush = async () => { for (let i = 0; i < 60; i++) { if (!(await ev(() => __game.ui.dlg.active))) return; await page.keyboard.press('Enter'); await sleep(110); } };
  await ev(() => localStorage.setItem('weather-thieves-progress-v1', JSON.stringify({ chapter: 1, unlocked: 4, done: [], memories: [], flags: { openingSeen: true } })));
  await page.reload(); await page.waitForFunction(() => window.__game && __game.state === 'title', null, { timeout: 120000 }); await page.click('#begin'); await sleep(500); await flush();
  const goCh = async (n) => { if (n > 1) { await ev((n) => __game.loadChapter(n), n); await page.waitForFunction((n) => __game.chapterNo === n && __game.state !== 'loading' && !document.getElementById('chapterCard').classList.contains('show'), n, { timeout: 90000 }); await sleep(600); await flush(); } };
  const near = (who) => ev((who) => { const g = __game, o = who === 'fen' ? g.companion : g.world.npcs.find((n) => n.id === who); if (who === 'fen') { const fx = -6, fz = 12; o.pos.set(fx, g.terrain.topAt(fx, fz), fz); } const x = o.pos.x + 1.6, z = o.pos.z + 1.2; g.player.pos.set(x, g.terrain.topAt(x, z) + 0.05, z); g.player.vel.set(0, 0, 0); g.sim(0.3); }, who);
  const talk = async (who) => { await flush(); await near(who); await page.keyboard.press('KeyF'); await sleep(300); await flush(); await sleep(200); };
  const st = (id) => ev((id) => (__game.quests.data[id] || null), id);
  const solve = async (id) => { const info = await ev((id) => { const g = __game; return g.quests.targets.filter((t) => t.q.id === id).map((t) => ({ p: t.pos.toArray(), k: t.kind })); }, id);
    for (let i = 0; i < info.length; i++) { const { p, k } = info[i];
      await ev(([p, k]) => { const g = __game, T = g.tools, V = g.camera.position.constructor; const gv = g.quests.giverObj(g.quests.targets.find((t) => t.pos.x === p[0] && t.pos.z === p[2]).q).pos, dd = Math.hypot(gv.x - p[0], gv.z - p[2]) || 1; let sx = p[0] + (gv.x - p[0]) / dd * 3.2, sz = p[2] + (gv.z - p[2]) / dd * 3.2;
        if (k === 'sun') { const m = g.world.mirror || g.world.mirrors[0]; sx = m.pos.x + 2; sz = m.pos.z + 2; }
        g.player.pos.set(sx, g.terrain.topAt(sx, sz) + 0.05, sz); g.player.vel.set(0, 0, 0);
        if (k === 'rain' || k === 'snow' || k === 'charge') { if (!T.held) { const c = g.weather.clouds.filter((c) => !c.fixed && (k !== 'rain' || true)).sort((a, b) => a.pos.distanceTo(g.player.pos) - b.pos.distanceTo(g.player.pos))[0]; T.grab(c); } T.held.moisture = 1; T.held.pos.set(p[0], p[1] + 4.5, p[2]); }
        else if (T.held) T.drop();
        g.debugAim = { point: new V(p[0], k === 'charge' ? p[1] - 2.4 : p[1] - 0.7, p[2]), hit: null, hitType: null, ground: true }; g.sim(0.2); }, [p, k]);
      await flush(); if (k === 'sun') { /* a cloud drifting over the mirror blocks the sun: the game must say so, then the player moves it */ const sh = await ev(() => { const m = __game.world.mirror || __game.world.mirrors[0]; return m.shaded ? m.shaded.name : null; }); if (sh) { await page.keyboard.press('Digit4'); await page.mouse.move(500, 280); await page.mouse.down(); await sleep(400); await page.mouse.up(); check('a shaded mirror tells the player which cloud is in the way', (await ev(() => document.getElementById('toast').textContent)).includes(sh + ' is shading'), sh); await ev(() => { const m = __game.world.mirror || __game.world.mirrors[0]; for (let i = 0; i < 4 && m.shaded; i++) { m.shaded.pos.x += 16; m.shaded.anchor = null; __game.sim(0.3); } }); } }
      const key = { rain: 'Digit2', wind: 'Digit3', sun: 'Digit4', frost: 'Digit5', snow: 'Digit5', charge: 'Digit1' }[k]; await page.keyboard.press(key); await sleep(100);
      if (k === 'charge') { await page.keyboard.down('KeyQ'); await page.waitForFunction(() => (__game.tools.held?.charge || 0) > 0.9, null, { timeout: 20000 }).catch(() => {}); await page.keyboard.up('KeyQ'); await page.waitForFunction(([id, i]) => __game.quests.targets.filter((t) => t.q.id === id)[i]?.done, [id, i], { timeout: 25000 }).catch(() => {}); }
      else { for (let r = 0; r < 3; r++) { await page.mouse.move(500, 280); await page.mouse.down(); await page.waitForFunction(([id, i]) => __game.quests.targets.filter((t) => t.q.id === id)[i]?.done || __game.ui.dlg.active, [id, i], { timeout: 30000 }).catch(() => {}); await page.mouse.up(); if (!(await ev(() => __game.ui.dlg.active))) break; if (process.env.DBG) console.log('  dlg during', id, JSON.stringify(await ev(() => __game.ui.dlg.lines.map((l) => (l.who || '') + ': ' + l.text.slice(0, 50))))); await flush(); } if (process.env.DBG) console.log('  after hold', id, i, JSON.stringify(await ev(([id, i]) => { const g = __game, t = g.quests.targets.filter((t) => t.q.id === id)[i], r = (v) => v.toArray().map((x) => +x.toFixed(1)); return { p: t && +t.p.toFixed(2), me: r(g.player.pos), tool: g.tools.tool, sunAt: t && +g.weather.sunAt(t.pos, t.radius).toFixed(2), beams: g.weather.beams.map((b) => [r(b.o), r(b.d), +b.power.toFixed(2)]), st: g.state }; }, [id, i]))); }
      await ev(() => (__game.debugAim = null)); }
    await ev(() => { if (__game.tools.held) __game.tools.drop(); }); return ev((id) => __game.quests.targets.filter((t) => t.q.id === id).every((t) => t.done), id); };
  const CH = { 1: ['fen-boxes'], 2: ['granny-pie', 'pib-bunting', 'tock-gears'], 3: ['twins-snowman', 'flicker-samples', 'granny-spring'], 4: ['gus-fans', 'flicker-lamps', 'tock-oil'] };
  const GIVER = await ev(() => Object.fromEntries((window.__QUESTS = null) || []));
  for (const n of [1, 2, 3, 4]) { await goCh(n);
    const marks = await ev(() => [...__game.quests.markers.values()].filter((m) => m.mk.visible).length); check(`chapter ${n}: quest givers wear a “!” marker`, marks === CH[n].length, String(marks));
    for (const id of CH[n]) { const giver = await ev((id) => __game.quests.forChapter(__game.chapterNo).find((q) => q.id === id).giver, id);
      await talk(giver); const a = await ev((id) => ({ st: __game.quests.data[id], n: __game.quests.targets.filter((t) => t.q.id === id).length, want: __game.quests.forChapter(__game.chapterNo).find((q) => q.id === id).n, track: document.getElementById('questTrack')?.textContent }), id);
      const ok1 = a.st === 'active' && a.n === a.want && /\d\/\d/.test(a.track || '');
      const solved = await solve(id); await talk(giver); const done = (await st(id)) === 'done';
      check(`${id}: accept → ${a.want} target(s) → solved with weather → turned in`, ok1 && solved && done, JSON.stringify({ ...a, solved, done }));
      if (id === 'granny-pie') await shot(page, 'qa/shots/quest-pie.png'); }
  }
  await page.keyboard.press('Escape'); await sleep(300);
  const pm = await ev(() => ({ rows: document.querySelectorAll('#pQuests .qrow').length, done: document.querySelectorAll('#pQuests .qrow.done').length }));
  check('pause menu lists every quest by chapter, all ticked', pm.rows === 10 && pm.done === 10, JSON.stringify(pm)); await shot(page, 'qa/shots/quest-log.png');
  const stick = await ev(() => JSON.parse(localStorage.getItem('weather-thieves-progress-v1')).stickers || []);
  check('quest stickers unlocked (first, 5, all)', ['quest-1', 'quest-5', 'quest-all'].every((s) => stick.includes(s)), JSON.stringify(stick.filter((s) => s.startsWith('quest'))));
  await page.reload(); await page.waitForFunction(() => window.__game && __game.state === 'title', null, { timeout: 120000 });
  check('quest progress survives a reload', await ev(() => Object.values(JSON.parse(localStorage.getItem('weather-thieves-progress-v1')).quests).filter((v) => v === 'done').length === 10));
  check('no console errors (desktop)', logs.length === 0, logs.slice(0, 3).join(' | ')); await browser.close();
  // --- phone: tap Fen to get his quest, Talk button with an NPC
  ({ browser, page, logs } = await launch({ mobile: true, w: 844, h: 390 }));
  await page.evaluate(() => localStorage.setItem('weather-thieves-progress-v1', JSON.stringify({ chapter: 1, unlocked: 4, done: [], memories: [], flags: { openingSeen: true } })));
  await page.reload(); await page.waitForFunction(() => window.__game && __game.state === 'title', null, { timeout: 120000 });
  await page.tap('#begin'); await sleep(500); for (let i = 0; i < 60 && (await page.evaluate(() => __game.ui.dlg.active)); i++) { await page.tap('#dlg'); await sleep(120); }
  await page.evaluate(() => { const g = __game, c = g.companion; c.pos.set(-6, g.terrain.topAt(-6, 12), 12); g.player.pos.set(-4.5, g.terrain.topAt(-4.5, 13) + 0.05, 13); g.sim(0.2); });
  await page.tap('#bTalk'); await sleep(400); for (let i = 0; i < 20 && (await page.evaluate(() => __game.ui.dlg.active)); i++) { await page.tap('#dlg'); await sleep(140); }
  check('phone: Talk button next to Fen starts his quest', (await page.evaluate(() => __game.quests.data['fen-boxes'])) === 'active');
  await page.evaluate(() => __game.loadChapter(2)); await page.waitForFunction(() => __game.chapterNo === 2 && __game.state !== 'loading' && !document.getElementById('chapterCard').classList.contains('show'), null, { timeout: 90000 }); await sleep(500); for (let i = 0; i < 60 && (await page.evaluate(() => __game.ui.dlg.active)); i++) { await page.tap('#dlg'); await sleep(120); }
  await page.evaluate(() => { const g = __game, o = g.world.npcs.find((n) => n.id === 'granny'); g.player.pos.set(o.pos.x + 1.5, g.terrain.topAt(o.pos.x + 1.5, o.pos.z) + 0.05, o.pos.z); g.sim(0.3); });
  await page.tap('#bTalk'); await sleep(400); for (let i = 0; i < 20 && (await page.evaluate(() => __game.ui.dlg.active)); i++) { await page.tap('#dlg'); await sleep(140); }
  check('phone: Talk button with Granny starts the pie quest', (await page.evaluate(() => __game.quests.data['granny-pie'])) === 'active');
  await shot(page, 'qa/shots/quest-phone.png');
  check('no console errors (phone)', logs.length === 0, logs.slice(0, 3).join(' | '));
  const bad = results.filter((x) => !x.ok); console.log(bad.length ? 'RESULT: ' + bad.length + ' FAILED' : 'RESULT: ALL ' + results.length + ' CHECKS PASSED'); await browser.close(); process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error("TEST CRASH", e.stack || e); process.exit(2); });
