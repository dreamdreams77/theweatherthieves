// Weather-combination puzzles + challenge islands (state-driven: drives the real update loop with simulated aim, like qa/ch2.cjs).
// For every chapter: the combo puzzle refuses each single ingredient, opens with the combination, grants memory + almanac + bridge,
// then the challenge island's stones are woken in order (rewards: memory + sticker). Then: reload persistence, and the bridge
// appearing for a player who simply finished the chapter. Real-touch coverage lives in qa/combos-touch.cjs.
// QA_URL='http://localhost:4184/?norender=1' node qa/combos.cjs
const { launch, sleep, check, results, shot } = require('./lib.cjs');
const KEY = 'weather-thieves-progress-v1';
const HELPERS = () => {
  const g = __game, V = g.camera.position.constructor; const H = (window.QH = {});
  H.nd = () => { g.ui.dlg.lines = []; if (g.ui.dlg.active) g.ui.endDialogue(); g.state = 'play'; g.player.locked = false; g.cinematic = false; g.shot(null); };
  H.gy = (x, z, y = 60) => g.terrain.groundAt(x, z, y)?.y ?? 0;
  H.stand = (p, dx, dz) => { const x = p.x + dx, z = p.z + dz; g.player.pos.set(x, H.gy(x, z, p.y + 4), z); g.player.vel.set(0, 0, 0); g.player.safe?.copy(g.player.pos); };
  H.aim = (p, dy = 0) => { g.debugAim = { point: new V(p.x, H.gy(p.x, p.z, p.y + 1) + dy, p.z), hit: null, hitType: null, ground: true }; };
  H.hold = (tool, p, secs) => { H.nd(); g.tools.select(tool); H.aim(p); g.input.down = true; g.sim(secs); g.input.down = false; g.sim(0.15); };
  H.cloud = () => g.weather.clouds.filter((c) => !c.fixed && !c.personal).sort((a, b) => a.pos.distanceTo(g.player.pos) - b.pos.distanceTo(g.player.pos))[0];
  H.grab = (c) => { if (g.tools.held !== c) g.tools.grab(c); H.nd(); c.moisture = 1; return c; };
  H.drop = () => { g.tools.drop(); g.sim(0.1); };
  H.fenAway = () => { const fc = g.world.fenCloud; if (!fc) return; fc.owner = null; fc.pos.set(g.player.pos.x + 70, g.player.pos.y + 30, g.player.pos.z + 70); fc.vel.set(0, 0, 0); };
  H.rain = (p, secs) => { const c = H.grab(H.cloud()); c.stretchT = 1; g.tools.select(1); H.aim(p); g.sim(1.2); H.hold(1, p, secs); return c; };
  H.sunAim = (p, secs = 3) => H.hold(3, p, secs);
  H.frost = (p, secs) => { H.drop(); H.hold(4, p, secs); };
  H.fog = (p, secs = 4) => { const c = H.grab(H.cloud()); c.stretchT = 2.0; g.tools.select(0); H.aim(p); g.sim(secs); return c; };
  H.charged = (p, secs = 4) => { const c = H.grab(H.cloud()); c.stretchT = 0.6; g.tools.select(0); H.aim(p); g.sim(secs); return c; };
  H.blizzard = (p) => { const c = H.grab(H.cloud()); c.stretchT = 1; g.tools.select(0); H.aim(p); g.sim(1.2); H.nd(); g.tools.select(4); H.aim(p); g.input.down = true; g.sim(1.4); g.tools.select(2); g.sim(2.6); g.input.down = false; g.sim(0.2); H.drop(); };
  H.ex = () => g.extras; H.S = () => JSON.parse(JSON.stringify(g.extras.S));
  H.walkGlint = (id) => { const gl = g.extras.glints.find((q) => q.id === id); if (!gl) return false; if (gl.got) return true; H.nd(); g.player.pos.set(gl.pos.x, gl.pos.y - 0.9, gl.pos.z); g.player.vel.set(0, 0, 0); g.sim(0.3); return !!gl.got; };
  H.view = (look, from) => { g.debugAim = null; g.shot({ pos: new V(...from), look: new V(...look) }, 999); g.state = 'play'; g.sim(0.6); };
  return true;
};
const loadCh = async (page, n) => {
  await page.evaluate((n) => { __game.ui.dlg.lines = []; if (__game.ui.dlg.active) __game.ui.endDialogue(); __game.loadChapter(n); }, n);
  await page.waitForFunction((n) => __game.chapterNo === n && __game.state !== 'loading' && !document.getElementById('chapterCard').classList.contains('show'), n, { timeout: 90000 }); await sleep(250);
  await page.evaluate(HELPERS); await page.evaluate(() => { QH.nd(); __game.sim(0.5); QH.nd(); });
};
// each step: which single ingredients to try, how to make the combo; returns diagnostics
const COMBO = {
  1: async (page) => page.evaluate(() => { const g = __game, X = g.extras, o = X.combo, w = g.world, out = {}; w.gertrude.pos.set(-80, 30, -80); w.gertrude.vel.set(0, 0, 0); // (Gertrude was blown off the mirror earlier in the story)
    QH.stand(o.base, 3, 3); QH.fenAway(); out.lockedBridge = !X.bridgeOn && !X.bridge.surface.enabled && g.terrain.groundAt(X.bridgeA.x * 0.5 + X.bridgeB.x * 0.5, X.bridgeA.z * 0.5 + X.bridgeB.z * 0.5, 30) == null;
    QH.rain(o.base, 6); QH.drop(); g.sim(1); out.rainOnly = { done: o.done, p: +o.p.toFixed(2), tried: { ...o.tried } };
    QH.stand(w.mirror.pos, 3, 2); QH.sunAim(o.base, 3); g.sim(3); out.sunOnly = { done: o.done, p: +o.p.toFixed(2), sun: +(o.f?.sun || 0).toFixed(2), tried: { ...o.tried } };
    QH.stand(o.base, 3, 3); QH.rain(o.base, 5); out.after = { done: o.done, p: +o.p.toFixed(2), f: o.f && { rain: +o.f.rain.toFixed(2), sun: +o.f.sun.toFixed(2) } }; QH.drop(); return out; }),
  2: async (page) => page.evaluate(() => { const g = __game, X = g.extras, o = X.combo, out = {}; QH.stand(o.base, 3.5, 3.5); QH.fenAway(); out.lockedBridge = !X.bridgeOn && !X.bridge.surface.enabled;
    QH.frost(o.pos, 5); g.sim(1); out.frostOnly = { done: o.done, p: +o.p.toFixed(2), tried: { ...o.tried } };
    QH.hold(2, o.base, 1.5); g.sim(4); out.windOnly = { done: o.done, p: +o.p.toFixed(2), drip: +o.pitter.dripT.toFixed(1), rain: +(o.f?.rain || 0).toFixed(2), tried: { ...o.tried } };
    QH.hold(2, o.base, 1.2); QH.frost(o.pos, 5); out.after = { done: o.done, p: +o.p.toFixed(2), dome: o.v.dome.visible }; return out; }),
  3: async (page) => page.evaluate(() => { const g = __game, X = g.extras, o = X.combo, out = {}; QH.stand(o.E2, -Math.cos(X.spot.a - 0.6) * 1.5, -Math.sin(X.spot.a - 0.6) * 1.5); QH.fenAway(); out.lockedBridge = !X.bridgeOn;
    out.slabsHidden = !o.v.slabs.visible; QH.frost(o.pos, 4); g.sim(1); out.frostOnly = { done: o.done, p: +o.p.toFixed(2), tried: { ...o.tried } };
    const c = QH.fog(o.pos, 5); out.fogOnly = { done: o.done, p: +o.p.toFixed(2), slabsVisible: o.v.slabs.visible, op: +o.v.slabs.material.opacity.toFixed(2), tried: { ...o.tried } };
    out.walkBefore = g.terrain.groundAt(o.discs[2].x, o.discs[2].z, o.discs[2].y + 1)?.y ?? null;
    QH.frost(o.pos, 5); out.after = { done: o.done, p: +o.p.toFixed(2) }; c.stretchT = 1; out.walkAfter = +(g.terrain.groundAt(o.discs[2].x, o.discs[2].z, o.discs[2].y + 1)?.y ?? -99).toFixed(2); out.discY = +o.discs[2].y.toFixed(2); return out; }),
  4: async (page) => page.evaluate(() => { const g = __game, X = g.extras, o = X.combo, out = {}; QH.stand(o.base, 3.5, 3); QH.fenAway(); out.lockedBridge = !X.bridgeOn;
    QH.rain(o.base, 5); QH.drop(); g.sim(1); out.rainOnly = { done: o.done, p: +o.p.toFixed(2), tried: { ...o.tried } };
    const c = QH.charged(o.base, 5); out.chargeOnly = { done: o.done, p: +o.p.toFixed(2), charge: +c.charge.toFixed(2), tried: { ...o.tried } };
    g.tools.select(1); QH.hold(1, o.base, 5); out.after = { done: o.done, p: +o.p.toFixed(2), charge: +c.charge.toFixed(2) }; c.stretchT = 1; QH.drop(); return out; }),
};
const LOCK_DO = {
  fog: (o) => { const c = QH.fog(o.pos, 4); c.stretchT = 1; QH.drop(); },
  sunshower: (o) => { const g = __game, m = g.extras.mirrors[0]; QH.stand(m.pos, 1.5, 1.5); QH.sunAim(o.pos, 3); g.sim(2); QH.stand(o.pos, 3, 3); QH.rain(o.pos, 4); QH.drop(); },
  wetfreeze: (o) => { QH.rain(o.pos, 2.5); QH.frost(o.pos, 4); },
  hail: (o) => { QH.hold(2, o.pos, 1.5); QH.frost(o.pos, 4); },
  blizzard: (o) => { QH.blizzard(o.pos); },
  rime: (o) => { const c = QH.fog(o.pos, 4); QH.frost(o.pos, 4); c.stretchT = 1; },
  charge: (o) => { const c = QH.charged(o.pos, 5); c.stretchT = 1; QH.drop(); },
  storm: (o) => { const c = QH.charged(o.pos, 3); QH.hold(1, o.pos, 4); c.stretchT = 1; QH.drop(); },
};
(async () => {
  const { browser, page, logs } = await launch({ w: 900, h: 520 });
  await page.evaluate((k) => localStorage.setItem(k, JSON.stringify({ chapter: 1, unlocked: 4, done: [], memories: [], flags: {} })), KEY); await page.reload(); await page.waitForFunction(() => window.__game && __game.state === 'title', null, { timeout: 120000 });
  await page.click('#begin'); await sleep(400);
  for (const n of [1, 2, 3, 4]) {
    await loadCh(page, n);
    const r = await COMBO[n](page); console.log('combo', n, JSON.stringify(r));
    const singles = Object.entries(r).filter(([k]) => /Only$/.test(k)).map(([, v]) => v);
    check(`ch${n} combo puzzle: bridge to the challenge island is hidden before it is solved`, r.lockedBridge);
    check(`ch${n} combo puzzle: each single ingredient alone does NOT solve it`, singles.length === 2 && singles.every((s) => !s.done && s.p < 0.5), JSON.stringify(singles));
    check(`ch${n} combo puzzle: the single ingredients were really applied (puzzle felt them)`, singles.every((s) => Object.keys(s.tried).length >= 1), JSON.stringify(singles.map((s) => s.tried)));
    check(`ch${n} combo puzzle: solved with the weather combination`, r.after.done, JSON.stringify(r.after));
    if (n === 3) check('ch3 rime: fog alone reveals the ghost steps; after Frost they are solid ground', r.slabsHidden && r.fogOnly.slabsVisible && r.walkBefore === null && Math.abs(r.walkAfter - r.discY) < 0.05, JSON.stringify(r));
    if (n === 2) check('ch2 hail: gusting Pitter makes him drizzle on the bell', r.windOnly.drip > 0 && r.windOnly.rain > 0.08, JSON.stringify(r.windOnly));
    const rw = await page.evaluate((n) => { const g = __game, X = g.extras, id = X.def.combo.mem; g.sim(0.5); const out = { combo: !!X.S.combo[n], bridge: X.bridgeOn && X.bridge.group.visible && X.bridge.surface.enabled, almanac: JSON.parse(localStorage.getItem('weather-thieves-progress-v1')).almanac || [], glint: !!X.glints.find((q) => q.id === id) };
      const m = X.bridgeA.clone().lerp(X.bridgeB, 0.5); out.bridgeWalk = (g.terrain.groundAt(m.x, m.z, m.y + 2)?.surf || {}).isBridge === true; out.collected = QH.walkGlint(id); out.memory = JSON.parse(localStorage.getItem('weather-thieves-progress-v1')).memories.includes(id); return out; }, n);
    const alm = { 1: 'rainbow', 2: 'hail', 3: 'rime', 4: 'storm' }[n];
    check(`ch${n} combo rewards: saved, bridge appears + is walkable, almanac "${alm}", memory glint collected`, rw.combo && rw.bridge && rw.bridgeWalk && rw.almanac.includes(alm) && rw.glint && rw.collected && rw.memory, JSON.stringify(rw));
    // screenshot of the solved combo puzzle
    await page.evaluate(() => { const X = __game.extras, o = X.combo, p = o.kind === 'rime' ? o.pos : o.base, a = X.spot.a; QH.stand(o.base, -Math.cos(a) * 4 - Math.sin(a) * 2, -Math.sin(a) * 4 + Math.cos(a) * 2); QH.view([p.x, p.y + 1.6, p.z], [p.x - Math.cos(a) * 8 + Math.sin(a) * 4, p.y + 5, p.z - Math.sin(a) * 8 - Math.cos(a) * 4]); });
    await shot(page, `qa/shots/combo-ch${n}.png`);
    // --- challenge island: walk the bridge onto it, then wake the stones in order
    const isl = await page.evaluate(() => { const g = __game, X = g.extras; QH.nd(); g.debugAim = null; const b = X.bridgeB; g.player.pos.set(X.bridgeA.x, X.bridgeA.y + 0.3, X.bridgeA.z); g.player.vel.set(0, 0, 0);
      // walk along the bridge with the real movement code (input.move points at the island)
      const dir = new g.camera.position.constructor(b.x - X.bridgeA.x, 0, b.z - X.bridgeA.z).normalize(); let minY = 99; for (let i = 0; i < 150 && Math.hypot(g.player.pos.x - X.isl.x, g.player.pos.z - X.isl.z) > X.isl.r - 1.5; i++) { g.rig.yaw = Math.atan2(-dir.x, -dir.z); g.player.pos.addScaledVector(dir, 0.18); g.sim(1 / 30); minY = Math.min(minY, g.player.pos.y - X.bridgeB.y); }
      return { onIsle: g.terrain.islands.find((i) => i.heightAt(g.player.pos.x, g.player.pos.z) > -Infinity)?.id, dy: +minY.toFixed(1), steps: X.def.isle.locks }; });
    check(`ch${n} challenge island: reached over the bridge`, isl.onIsle === 'isle' + n && isl.dy > -3, JSON.stringify(isl));
    const steps = isl.steps; const order = [];
    // trying the 2nd stone first does nothing (stones wake in order)
    const outOfOrder = await page.evaluate(([fn]) => { const X = __game.extras, t = X.isle.totems[1], I = X.isl, L = Math.hypot(I.x - t.pos.x, I.z - t.pos.z); QH.stand(t.pos, (I.x - t.pos.x) / L * 3.4, (I.z - t.pos.z) / L * 3.4); new Function('o', 'return (' + fn + ')(o)')(t); return { s: X.isleState().s, p: t.p }; }, [LOCK_DO[steps[1]].toString()]);
    check(`ch${n} challenge island: stones only wake in order`, outOfOrder.s === 0 && outOfOrder.p === 0, JSON.stringify(outOfOrder));
    for (let i = 0; i < steps.length; i++) {
      const s = await page.evaluate(([i, fn]) => { const g = __game, X = g.extras, t = X.isle.totems[i]; { const I = X.isl, L = Math.hypot(I.x - t.pos.x, I.z - t.pos.z); QH.stand(t.pos, (I.x - t.pos.x) / L * 3.4, (I.z - t.pos.z) / L * 3.4); } QH.fenAway(); new Function('o', 'return (' + fn + ')(o)')(t); g.sim(0.3); return { s: X.isleState().s, p: +t.p.toFixed(2), f: t.f && Object.fromEntries(Object.entries(t.f).map(([k, v]) => [k, typeof v === 'number' ? +v.toFixed(2) : v])), hint: g.narr.hintFor?.() }; }, [i, LOCK_DO[steps[i]].toString()]);
      order.push(s.s); if (s.s !== i + 1) console.log('   stone', i, steps[i], JSON.stringify(s));
    }
    check(`ch${n} challenge island: all ${steps.length} stones woken in order (${steps.join(' → ')})`, order.join() === steps.map((_, i) => i + 1).join(), order.join());
    const ir = await page.evaluate((n) => { const g = __game, X = g.extras, id = X.def.isle.mem; g.sim(1.5); const d = JSON.parse(localStorage.getItem('weather-thieves-progress-v1')); const out = { done: !!X.isleState().done, open: +X.isle.open.toFixed(2), glint: !!X.glints.find((q) => q.id === id) }; out.collected = QH.walkGlint(id); g.sim(0.3); const d2 = JSON.parse(localStorage.getItem('weather-thieves-progress-v1')); out.memory = d2.memories.includes(id); out.sticker = (d2.stickers || []).includes('isle-' + n); return out; }, n);
    check(`ch${n} challenge island rewards: chest opens, memory glint collected, sticker "isle-${n}" unlocked`, ir.done && ir.open > 0.8 && ir.glint && ir.collected && ir.memory && ir.sticker, JSON.stringify(ir));
    await page.evaluate(() => { const X = __game.extras, Q = X.isle.Q, b = X.bridgeB; QH.view([Q.x, Q.y + 1.5, Q.z], [b.x + (b.x - Q.x) * 1.2, Q.y + 8, b.z + (b.z - Q.z) * 1.2]); });
    await shot(page, `qa/shots/challenge-ch${n}.png`);
  }
  const fin = await page.evaluate(() => JSON.parse(localStorage.getItem('weather-thieves-progress-v1')));
  check('all-combo + all-islands stickers unlocked', fin.stickers.includes('combo-all') && fin.stickers.includes('isle-all'), JSON.stringify(fin.stickers.filter((s) => /isle|combo/.test(s))));
  check('almanac has the two new combinations (Rime, Thunderstorm)', fin.almanac.includes('rime') && fin.almanac.includes('storm'), JSON.stringify(fin.almanac));
  // --- persistence: reload, revisit every chapter
  await page.reload(); await page.waitForFunction(() => window.__game && __game.state === 'title', null, { timeout: 120000 }); await page.click('#begin'); await sleep(400);
  for (const n of [1, 2, 3, 4]) {
    await loadCh(page, n);
    const p = await page.evaluate((n) => { const X = __game.extras; return { combo: X.combo.done, bridge: X.bridgeOn && X.bridge.surface.enabled, isle: !!X.isleState().done, lit: X.isle.totems.every((t) => t.v.mats[0].emissiveIntensity > 1), glints: X.glints.length, dome: X.combo.v.dome?.visible, discs: X.combo.discs?.every((d) => d.enabled) }; }, n);
    check(`ch${n} after reload: combo solved, bridge up, island stones lit, no duplicate rewards`, p.combo && p.bridge && p.isle && p.lit && p.glints === 0 && p.dome !== true && p.discs !== false, JSON.stringify(p));
  }
  // --- a player who just finished the chapters (no combo puzzles) also gets the bridges
  await page.evaluate((k) => localStorage.setItem(k, JSON.stringify({ chapter: 4, unlocked: 4, done: [1, 2, 3], memories: [], flags: {} })), KEY); await page.reload(); await page.waitForFunction(() => window.__game && __game.state === 'title', null, { timeout: 120000 }); await page.click('#begin'); await sleep(400);
  for (const n of [2, 4]) { await loadCh(page, n); const b = await page.evaluate(() => { const X = __game.extras; return { on: X.bridgeOn, combo: X.combo.done }; }); check(`ch${n}: bridge ${n === 2 ? 'is up because the chapter is complete' : 'stays hidden: chapter not complete, combo unsolved'}`, n === 2 ? b.on && !b.combo : !b.on, JSON.stringify(b)); }
  // finishing the chapter live (Progress.complete, as the chapter finale does) raises the bridge
  const lv = await page.evaluate(() => { const g = __game, X = g.extras, before = X.bridgeOn; X.P.complete(4); QH.nd(); g.sim(0.4); return { before, after: X.bridgeOn && X.bridge.surface.enabled }; });
  check('finishing chapter 4 raises its bridge live', !lv.before && lv.after, JSON.stringify(lv));
  check('no console errors', logs.length === 0, logs.slice(0, 3).join(' | '));
  const bad = results.filter((x) => !x.ok); console.log(bad.length ? 'RESULT: ' + bad.length + ' FAILED' : 'RESULT: ALL ' + results.length + ' CHECKS PASSED'); await browser.close(); process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error('TEST CRASH', e); process.exit(2); });
