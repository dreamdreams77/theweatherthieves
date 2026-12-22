// Story test: chapter-end beats (ch1-3) play and chain into the end card, the chapter 4 reveal scene + Ophelia's motive dialogue,
// the epilogue (cinematic -> greet friends -> Ophelia & Fen -> credits -> free play), replay from the pause menu, a phone-portrait
// tap-skip, and plain ?norender=1 runs skipping every scene. Usage: QA_URL='http://localhost:4183/?norender=1' node qa/story.cjs
// (&story=1 is appended here to ask for the scenes in headless mode).
const { launch, sleep, check, results } = require('./lib.cjs');
const BASE = process.env.QA_URL || 'http://localhost:4173/?norender=1';
const URL_STORY = BASE + (BASE.includes('?') ? '&' : '?') + 'story=1';
(async () => {
  const allLogs = [];
  const S = (page) => page.evaluate(() => { const g = __game, s = g.storyScene; return { state: g.state, ch: g.chapterNo, scene: s ? s.opts.kind : null, t: s ? +s.t.toFixed(2) : -1, cap: document.querySelector('#storyScene .st-cap.show')?.textContent || '', el: !!document.getElementById('storyScene'), end: !document.getElementById('end').classList.contains('hidden'), endBtn: document.getElementById('endNext').textContent, endBtnVis: getComputedStyle(document.getElementById('endNext')).display !== 'none', dlg: g.ui.dlg.active, dlgText: g.ui.dlg.active ? g.ui.dlg.text : '', locked: g.player.locked, result: g.storyResult || null, done: [...(window.__progressDone || [])] }; });
  const done = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('weather-thieves-progress-v1') || '{}').done || []);
  // freeze the sim while the (slow, software-GL) screenshot is taken
  const snap = async (page, file) => { await page.evaluate(() => { __game.paused = true; __game.renderOnce(); __game.renderOnce(); }); await page.screenshot({ path: file, timeout: 120000 }); await page.evaluate(() => { __game.paused = false; }); console.log('shot', file); };
  const flushDlg = (page, max = 80) => page.evaluate((m) => { const g = __game; const seen = []; for (let i = 0; i < m && g.ui.dlg.active; i++) { if (g.ui.dlg.text && seen[seen.length - 1] !== g.ui.dlg.text) seen.push(g.ui.dlg.text); g.ui.advance(); g.ui.advance(); g.sim(0.05); } return seen; }, max);
  const waitScene = (page, kind, ms = 20000) => page.waitForFunction((k) => __game.storyScene && __game.storyScene.opts.kind === k, kind, { timeout: ms });
  const waitNoScene = (page, ms = 15000) => page.waitForFunction(() => !__game.storyScene, null, { timeout: ms });
  const loadCh = async (page, n) => { await page.evaluate((nn) => { const g = __game; g.ui.dlg.lines = []; g.ui.endDialogue(); document.getElementById('end').classList.add('hidden'); g.loadChapter(nn); }, n); await page.waitForFunction((nn) => __game.chapterNo === nn && __game.state !== 'loading' && !document.getElementById('chapterCard').classList.contains('show'), n, { timeout: 60000 }); for (let i = 0; i < 6; i++) { await sleep(250); await flushDlg(page); } };

  // ===================================================================== main run (desktop, &story=1)
  const { browser, page, logs } = await launch({ url: URL_STORY, w: 1280, h: 720 });
  await page.click('#begin'); await sleep(400); await flushDlg(page); await page.evaluate(() => __game.sim(0.5));
  check('opening stays off (story=1 does not imply opening=1)', !(await page.evaluate(() => !!__game.opening)));

  // ---- chapter 1: Sunny's finale -> the watcher on the kite -> end card
  await page.evaluate(() => { const g = __game, f = g.narr.flags; Object.assign(f, { grabbed: true, p1: true, visitedB: true, melted: true, visitedC: true, plates: true, p3: true, visitedD: true }); g.narr.startFinale(); g.sim(5); });
  for (let i = 0; i < 30 && !(await page.evaluate(() => !!__game.storyScene)); i++) { await flushDlg(page, 10); await sleep(150); }
  let s = await S(page); check('ch1: finale dialogue chains into the end-of-chapter scene (not the card yet)', s.scene === 'end1' && !s.end && s.state === 'story' && s.locked, JSON.stringify(s));
  await page.evaluate(() => __game.sim(5.2)); s = await S(page); check('ch1 scene: kite-rider caption', /kite sewn from patches/.test(s.cap), s.cap); await snap(page, 'qa/shots/story-ch1-watcher.png');
  await page.evaluate(() => __game.sim(4.0)); s = await S(page); check('ch1 scene: Fen speaks (speaker tag)', /^Fen/.test(s.cap), s.cap); await snap(page, 'qa/shots/story-ch1-fen.png');
  await page.click('#storyScene .st-skip'); await waitNoScene(page); await sleep(1100); s = await S(page);
  check('ch1: Skip -> end card visible, play state, unlocked', s.end && s.state === 'play' && !s.locked && !s.el && s.result === 'end1:skipped', JSON.stringify(s));
  check('ch1: Progress records chapter 1 done', (await done(page)).includes(1));

  // ---- chapter 2: the Dry Cloud's finale -> note in a jar -> end card (let it play out by itself)
  await loadCh(page, 2);
  const idle2 = await page.evaluate(() => __game.narr.fenIdle.some((l) => /weathervane/.test(l))); check('ch2: Fen backstory seeded into idle lines', idle2);
  await page.evaluate(() => { __game.narr.freeDryCloud(); }); await sleep(2900);
  for (let i = 0; i < 30 && !(await page.evaluate(() => !!__game.storyScene)); i++) { await flushDlg(page, 10); await sleep(150); }
  s = await S(page); check('ch2: end-of-chapter scene starts after the finale', s.scene === 'end2' && !s.end, JSON.stringify(s));
  await page.evaluate(() => __game.sim(5.4)); s = await S(page); check('ch2 scene: the note signed "O." is shown', /O\.”/.test(s.cap), s.cap); await snap(page, 'qa/shots/story-ch2-note.png');
  await page.evaluate(() => __game.sim(12)); await waitNoScene(page); await sleep(500); s = await S(page);
  check('ch2: scene plays to the end by itself -> end card', s.end && s.state === 'play' && s.result === 'end2:played', JSON.stringify(s)); check('ch2: Progress done', (await done(page)).includes(2));

  // ---- chapter 3: The Quiet -> footprints + kite-cape scrap -> end card (skipped with Enter)
  await loadCh(page, 3);
  await page.evaluate(() => { __game.narr.freeSpirit(); }); await sleep(2900);
  for (let i = 0; i < 30 && !(await page.evaluate(() => !!__game.storyScene)); i++) { await flushDlg(page, 10); await sleep(150); }
  s = await S(page); check('ch3: end-of-chapter scene starts after the finale', s.scene === 'end3', JSON.stringify(s));
  await page.evaluate(() => __game.sim(5.0)); s = await S(page); check('ch3 scene: Fen recognises the Hushholm patch', /Hushholm wave/.test(s.cap), s.cap); await snap(page, 'qa/shots/story-ch3-scrap.png');
  await page.keyboard.press('Enter'); await waitNoScene(page); await sleep(500); s = await S(page);
  check('ch3: Enter skips -> end card, not paused', s.end && s.state === 'play' && !(await page.evaluate(() => __game.paused)), JSON.stringify(s)); check('ch3: Progress done', (await done(page)).includes(3));

  // ---- chapter 4: Engine Door -> reveal scene -> Ophelia's motive -> finale -> "Epilogue" end card
  await loadCh(page, 4);
  await page.evaluate(() => { const g = __game; g.narr.flags.latched = 3; g.narr.openDoor(); });
  await waitScene(page, 'reveal', 10000); await page.evaluate(() => __game.sim(5.2)); s = await S(page);
  check('ch4: reveal scene plays (letterbox caption)', s.scene === 'reveal' && /patched kite-cape/.test(s.cap), s.cap); await snap(page, 'qa/shots/story-ch4-reveal.png');
  await page.mouse.click(640, 360); await waitNoScene(page); await sleep(400);
  s = await S(page); check('ch4: tap/click skips the reveal into the dialogue', s.dlg, JSON.stringify(s));
  await page.evaluate(() => { const g = __game; for (let i = 0; i < 4 && g.ui.dlg.active; i++) { g.ui.advance(); g.ui.advance(); } g.ui.advance(); });
  await page.evaluate(() => __game.sim(0.6)); await snap(page, 'qa/shots/story-ch4-motive.png');
  const rev = await flushDlg(page); const revAll = rev.join(' | ');
  check('ch4: Ophelia explains her motive (Hushholm, the Long Gale, keeping weather safe)', /Hushholm/.test(revAll) && /Long Gale/.test(revAll) && /keeping it safe/i.test(revAll), rev.length + ' lines');
  check('ch4: Fen confesses (apprentice, Drizzle, sorry)', /apprentice/.test(revAll) && /Drizzle/.test(revAll) && /sorry/i.test(revAll));
  check('ch4: reveal flag set', await page.evaluate(() => __game.narr.flags.revealed));
  await page.evaluate(() => __game.narr.finishGame()); await sleep(2900); const fin = await flushDlg(page);
  check('ch4: Ophelia joins (finale)', /Together\. Yes/.test(fin.join(' ')) && /sorry/i.test(fin.join(' ')));
  await sleep(300); s = await S(page); check('ch4: end card "The End" with an Epilogue button, chapter 4 done', s.end && s.endBtnVis && /Epilogue/.test(s.endBtn) && (await done(page)).includes(4), JSON.stringify(s));
  await snap(page, 'qa/shots/story-ch4-endcard.png');

  // ---- epilogue
  await sleep(1600); await page.click('#endNext');
  await waitScene(page, 'epilogue', 30000); s = await S(page); check('epilogue: travels home (chapter 1) and starts the cinematic', s.ch === 1 && s.scene === 'epilogue', JSON.stringify(s));
  await page.evaluate(() => __game.sim(9.4)); s = await S(page); await snap(page, 'qa/shots/story-epilogue-home.png');
  check('epilogue cinematic: captions + colour returning', /sunshine|Rain to the village/i.test(s.cap) && (await page.evaluate(() => __game.restore)) > 0.6, s.cap);
  await page.evaluate(() => __game.sim(7.5)); await waitNoScene(page); await sleep(400);
  const e1 = await page.evaluate(() => { const g = __game, E = g.epilogue; return { phase: E?.phase, npcs: E?.npcs.length, obj: document.getElementById('objText').textContent, pill: !!document.getElementById('epiCredits'), state: g.state, restore: g.restore }; });
  check('epilogue: semi-playable "say hello" phase with friends on the island', e1.phase === 'hello' && e1.npcs >= 8 && /say hello/i.test(e1.obj) && e1.pill && e1.state === 'play' && e1.restore > 0.99, JSON.stringify(e1));
  // greet two friends the normal way (F next to them)
  const greet = await page.evaluate(() => { const g = __game, out = []; for (const id of ['ophelia', 'granny']) { const n = g.epilogue.npcs.find((x) => x.id === id); g.player.pos.set(n.pos.x + 1.2, n.pos.y, n.pos.z + 0.6); g.sim(0.3); g.talkNPC(n); out.push(g.ui.dlg.active ? g.ui.dlg.text : g.ui.dlg.lines?.[0]?.text || ''); for (let i = 0; i < 6 && g.ui.dlg.active; i++) { g.ui.advance(); g.ui.advance(); } g.sim(0.3); } return { out, greeted: g.epilogue.greeted.size }; });
  check('epilogue: talking to friends counts greetings', greet.greeted >= 1, JSON.stringify(greet));
  await snap(page, 'qa/shots/story-epilogue-friends.png');
  await page.click('#epiCredits'); await sleep(300); s = await S(page); check('epilogue: Credits pill starts Ophelia & Fen\'s last scene', s.dlg && /Hushholm/.test(s.dlgText), s.dlgText);
  const fl = await flushDlg(page); check('epilogue: Fen\'s arc pays off ("Forecast: happy")', /Forecast: happy/.test(fl.join(' ')));
  await waitScene(page, 'credits', 5000); await page.evaluate(() => __game.sim(6)); await snap(page, 'qa/shots/story-credits.png');
  const cr = await page.evaluate(() => document.querySelector('#storyScene .st-credits')?.textContent || ''); check('credits: cast + CC0 asset credits shown', /Ophelia/.test(cr) && /Quaternius/.test(cr) && /Poly Haven/.test(cr) && /ambientCG/.test(cr), cr.length + ' chars');
  await page.click('#storyScene .st-skip'); await waitNoScene(page); await sleep(500);
  const fp = await page.evaluate(() => { const g = __game; return { state: g.state, locked: g.player.locked, phase: g.epilogue?.phase, res: g.epilogueResult, obj: document.getElementById('objText').textContent, seen: !!JSON.parse(localStorage.getItem('weather-thieves-progress-v1')).flags.epilogueSeen, cloudlet: !!g.epilogue?.cloudlet }; });
  check('epilogue ends in free play (state play, unlocked, objective)', fp.state === 'play' && !fp.locked && fp.phase === 'free' && fp.res === 'done' && /Free play/.test(fp.obj) && fp.seen, JSON.stringify(fp));
  check('epilogue: Drizzle\'s teacup cloud went to Ophelia', fp.cloudlet);
  const p0 = await page.evaluate(() => __game.player.pos.toArray()); await page.keyboard.down('KeyW'); await sleep(900); await page.keyboard.up('KeyW'); const p1 = await page.evaluate(() => __game.player.pos.toArray());
  check('free play: the player can walk', Math.hypot(p1[0] - p0[0], p1[2] - p0[2]) > 0.3, JSON.stringify([p0, p1]));
  const talkAfter = await page.evaluate(() => { const g = __game, n = g.epilogue.npcs.find((x) => x.id === 'gus'); g.player.pos.set(n.pos.x + 1.2, n.pos.y, n.pos.z + 0.6); g.sim(0.3); g.talkNPC(n); const t = g.ui.dlg.active; for (let i = 0; i < 6 && g.ui.dlg.active; i++) { g.ui.advance(); g.ui.advance(); } return t; });
  check('free play: friends still chat', talkAfter);
  await snap(page, 'qa/shots/story-freeplay.png');

  // ---- replay from the pause menu
  await page.click('#pauseBtn'); await sleep(250); const pv = await page.evaluate(() => getComputedStyle(document.getElementById('pEpilogue')).display !== 'none'); check('pause menu shows "Epilogue"', pv);
  await page.click('#pEpilogue'); await waitScene(page, 'epilogue', 15000); s = await S(page); check('replay from the pause menu starts the epilogue', s.scene === 'epilogue' && !(await page.evaluate(() => __game.paused)), JSON.stringify(s));
  await page.waitForFunction(() => __game.storyScene && __game.storyScene.t > 0.5, null, { timeout: 10000 });
  await page.keyboard.press('Escape'); await waitNoScene(page); await sleep(400);
  const rp = await page.evaluate(() => ({ phase: __game.epilogue.phase, paused: __game.paused, npcs: __game.world.npcs.length, state: __game.state }));
  check('replay: Esc skips the cinematic (no pause menu), friends not duplicated', rp.phase === 'hello' && !rp.paused && rp.npcs <= 10 && rp.state === 'play', JSON.stringify(rp));
  await page.click('#epiCredits'); await flushDlg(page); await waitScene(page, 'credits', 5000); await page.waitForFunction(() => __game.storyScene && __game.storyScene.t > 0.5, null, { timeout: 10000 }); await page.keyboard.press('Enter'); await waitNoScene(page); await sleep(400);
  check('replay ends in free play again', await page.evaluate(() => __game.state === 'play' && __game.epilogue.phase === 'free' && !__game.player.locked));
  allLogs.push(...logs); await browser.close();

  // ===================================================================== phone portrait (&story=1): tap anywhere skips, captions readable
  { const { browser: b2, page: p2, logs: l2 } = await launch({ url: URL_STORY, mobile: true, w: 390, h: 844 });
    await p2.tap('#begin'); await sleep(400); await flushDlg(p2);
    await p2.evaluate(() => { const g = __game, f = g.narr.flags; Object.assign(f, { grabbed: true, p1: true, visitedB: true, melted: true, visitedC: true, plates: true, p3: true, visitedD: true }); g.narr.startFinale(); g.sim(5); });
    for (let i = 0; i < 30 && !(await p2.evaluate(() => !!__game.storyScene)); i++) { await flushDlg(p2, 10); await sleep(150); }
    await p2.evaluate(() => __game.sim(1.2)); const fs = await p2.evaluate(() => parseFloat(getComputedStyle(document.querySelector('#storyScene .st-cap')).fontSize));
    check('phone portrait: scene caption readable', fs >= 16, 'font=' + fs); await snap(p2, 'qa/shots/story-portrait.png');
    await p2.touchscreen.tap(195, 420); await p2.waitForFunction(() => !__game.storyScene, null, { timeout: 10000 }); await sleep(500);
    check('phone portrait: tap anywhere skips into the end card', await p2.evaluate(() => !document.getElementById('end').classList.contains('hidden') && __game.state === 'play'));
    allLogs.push(...l2); await b2.close(); }

  // ===================================================================== plain ?norender=1: every scene auto-skips
  { const { browser: b3, page: p3, logs: l3 } = await launch({ url: BASE, w: 800, h: 450 });
    await p3.click('#begin'); await sleep(400); await flushDlg(p3);
    await p3.evaluate(() => { const g = __game, f = g.narr.flags; Object.assign(f, { grabbed: true, p1: true, visitedB: true, melted: true, visitedC: true, plates: true, p3: true, visitedD: true }); g.narr.startFinale(); g.sim(5); });
    let seenScene = false; for (let i = 0; i < 30; i++) { seenScene = seenScene || (await p3.evaluate(() => !!__game.storyScene || !!document.getElementById('storyScene'))); await flushDlg(p3, 10); if (await p3.evaluate(() => !document.getElementById('end').classList.contains('hidden'))) break; await sleep(100); }
    check('plain norender: no scene, end card straight away', !seenScene && (await p3.evaluate(() => !document.getElementById('end').classList.contains('hidden'))));
    allLogs.push(...l3); await b3.close(); }

  check('no console errors', allLogs.length === 0, allLogs.slice(0, 4).join(' | '));
  const bad = results.filter((r) => !r.ok); console.log(bad.length ? 'RESULT: ' + bad.length + ' FAILED' : 'RESULT: ALL ' + results.length + ' CHECKS PASSED');
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error('TEST CRASH', e); process.exit(2); });
