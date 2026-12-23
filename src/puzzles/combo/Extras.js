import * as THREE from 'three';
import { softGem, softSphere } from '../../gfx/Soft.js';
import { Progress } from '../../core/Progress.js';
import { MEMORY_DB } from '../../ui/memories.js';
import { Island } from '../../world/Island.js';
import { DiscSurface } from '../../world/Terrain.js';
import { SunMirror } from '../../world/PuzzleProps.js';
import { Cloud } from '../../weather/Cloud.js';
import * as Props from '../../world/Props.js';
import * as Flora from '../../world/Flora.js';
import { totem, chest, beanPot, bellDome, jukebox, rimeSteps } from '../../world/Challenge.js';
import { clamp, damp, TAU } from '../../core/Utils.js';

/**
 * Optional weather-combination puzzles (one per chapter, each needs TWO kinds of weather at once / in a chain)
 * and the four challenge islands (a bridge appears once the chapter is done or its combo puzzle is solved;
 * 3-4 weather stones must be woken in order; reward = memory + sticker).
 * State: Progress.data.extras = { combo: { [chapter]: true }, isle: { [chapter]: { s: stonesDone, done } } }.
 */
const PARTS = { rain: (f) => f.rain > 0.1, sun: (f) => f.sun > 0.3, frost: (f) => f.frost > 0.25, snow: (f) => f.snow > 0.1, gust: (f) => f.gust > 4, fog: (f) => f.fog, charge: (f) => f.charge };
const PNAME = { rain: 'Rain', sun: 'Sunlight', frost: 'Frost', snow: 'Snow', gust: 'Wind', fog: 'Fog', charge: 'A charged cloud' };
export const LOCKS = {
  fog: { name: 'Fog', parts: ['fog'], ok: (f) => f.fog, almanac: 'fog', hint: 'carry a cloud, stretch it (E / +) and hold it low over the glowing stone — fog.' },
  sunshower: { name: 'Sunshower', parts: ['rain', 'sun'], ok: (f) => f.rain > 0.1 && f.sun > 0.3, almanac: 'rainbow', hint: 'aim the sun mirror (Sun, 4) at the stone — the beam stays where you leave it — then rain into the beam from a cloud (Rain, 2).' },
  hail: { name: 'Hail', parts: ['rain', 'frost'], ok: (f) => f.rain > 0.08 && f.frost > 0.25, almanac: 'hail', hint: 'gust Pitter, the little tethered cloud (Wind, 3), until he drizzles — then breathe Frost (5) through his drizzle.' },
  blizzard: { name: 'Blizzard', parts: ['snow', 'gust'], ok: (f) => f.snow > 0.1 && f.gust > 4, almanac: 'blizzard', hint: 'carry a cloud over the stone and hold Frost so it snows, then switch to Wind (3) and gust the stone while the snow still falls.' },
  rime: { name: 'Rime', parts: ['fog', 'frost'], ok: (f) => f.fog && f.frost > 0.25, almanac: 'rime', hint: 'hang a stretched cloud low over it (fog), let go of the cloud, then breathe Frost (5) into the fog.' },
  storm: { name: 'Thunderstorm', parts: ['charge', 'rain'], ok: (f) => f.storm, almanac: 'storm', hint: 'squash a carried cloud (Q / −) until it crackles, then rain from it (Rain, 2) — charged rain.' },
  wetfreeze: { name: 'Rain, then Frost', parts: ['rain', 'frost'], ok: (f) => f.wet > 0.6 && f.frost > 0.25, hint: 'soak the stone with rain, put the cloud down (Cloud tool, tap), then breathe Frost on it while it is still wet.', partial: { rain: 'Nice and soaked — now put the cloud down and Frost it before it dries!', frost: 'Frost on a dry stone does nothing. Soak it with rain first.' } },
  charge: { name: 'Thunder Charge', parts: ['charge'], ok: (f) => f.charge, almanac: 'charge', hint: 'squash a carried cloud (Q / −) until it crackles, and hold it over the stone.' },
};
const CH = {
  1: { isl: 'B', ang: Math.PI / 2,
    combo: { kind: 'bean', lock: 'sunshower', mem: 'combo1', title: 'the Sky-Bean', sign: 'SKY-BEAN. “Sprouts only in a sunshower: sunshine and rain at the same time.”',
      fen: 'That bean pot wants sun AND rain at once. Aim the meadow mirror at it, then rain into the sunbeam.',
      partial: { rain: 'Just wet. The Sky-Bean wants sunshine at the same time.', sun: 'Warm, but thirsty. Rain into the sunbeam!' },
      done: 'A sunshower! The Sky-Bean shoots up — and a bridge unrolls toward a hidden island!' },
    isle: { name: 'Rainbow Roost', locks: ['fog', 'sunshower', 'wetfreeze'], mirror: true, mem: 'isle1', grass: [0x5aa07a, 0x9ad08a], tint: 0xe0a0d0 } },
  2: { isl: 'V', ang: -0.75,
    combo: { kind: 'bell', lock: 'hail', mem: 'combo2', title: 'the Sleeping Bell', sign: 'THE SLEEPING BELL. “Only little stones of ice can crack the dome: a tear from Pitter and a cold breath.”',
      fen: 'Pitter, that sulky little cloud, drips when you gust him. Breathe frost through his drizzle and you get hail. Hail cracks glass. I know. Personally.',
      partial: { rain: 'Pitter’s drizzle just runs off the glass. It needs to be ice — breathe Frost into it!', frost: 'The dome frosts over, but frost alone won’t crack it. Get Pitter drizzling first (Wind).' },
      done: 'Hailstones crack the dome — and the Sleeping Bell rings for the first time in a hundred years! A bridge shimmers into view.' },
    isle: { name: 'Hailstone Hollow', locks: ['fog', 'hail', 'blizzard'], drip: true, mem: 'isle2', grass: [0x4f9a8c, 0x93c88c], tint: 0x4ab0a0 } },
  3: { isl: 'A', ang: Math.PI,
    combo: { kind: 'rime', lock: 'rime', mem: 'combo3', title: 'the rime steps', sign: 'RIME STEPS. “Hidden in the fog, frozen by a breath.” (Fog, then Frost into it)',
      fen: 'Something hangs off that edge — only fog shows it. Hang a stretched cloud low there, let go, and breathe frost into the fog. Rime. Ice from nothing.',
      partial: { fog: 'There! Ghostly steps in the fog — breathe Frost into it while it hangs there.', frost: 'Frost into empty air. Nothing to freeze. Fog first.' },
      done: 'The fog freezes into solid rime steps! And out past the trees, a bridge appears.' },
    isle: { name: 'Rime Reach', locks: ['blizzard', 'sunshower', 'rime'], mirror: true, mem: 'isle3', grass: [0xe8f0f8, 0xc8dcee], tint: 0xa8c8e8 } },
  4: { isl: 'F', ang: 0.15,
    combo: { kind: 'jukebox', lock: 'storm', mem: 'combo4', title: 'the Thunder Jukebox', sign: 'THUNDER JUKEBOX. “Runs on storms only: charged cloud + rain.”',
      fen: 'That jukebox wants a proper storm. Squash a cloud till it crackles, then make it rain on the aerial. Lightning likes wet.',
      partial: { rain: 'Plain rain. The jukebox gurgles. It wants a charged cloud — squash it first (Q / −).', charge: 'Crackles, but no current reaches the aerial. Lightning needs rain to travel down!' },
      done: 'Charged rain! The Thunder Jukebox bursts into song — and a bridge rumbles into place.' },
    isle: { name: 'Thunder Tor', locks: ['charge', 'storm', 'wetfreeze', 'sunshower'], mirror: true, mem: 'isle4', grass: [0x6a6a70, 0x8a7a68], tint: 0x8a6a58 } },
};
export const EXTRA_DEFS = CH;
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export class Extras {
  constructor(game) { this.game = game; this.P = Progress; this.objs = []; this.regs = []; this.clouds = []; this.surfs = []; this.cols = []; this.isls = []; this.mirrors = []; this.glints = []; this.sunT = []; this.signs = []; this.t = 0; this.cool = {}; this.def = null; }
  get S() { const d = Progress.data; d.extras = obj(d.extras); d.extras.combo = obj(d.extras.combo); d.extras.isle = obj(d.extras.isle); return d.extras; }
  comboDone(n = this.n) { return !!this.S.combo[n]; }
  isleState(n = this.n) { const s = this.S.isle; s[n] = obj(s[n]); s[n].s = s[n].s | 0; return s[n]; }
  unlocked(n = this.n) { return (Progress.data.done || []).includes(n) || this.comboDone(n); }
  cd(k, s) { if ((this.cool[k] ?? -1e9) > this.t) return false; this.cool[k] = this.t + s; return true; }
  // ------------------------------------------------------------------ lifecycle
  setup() {
    this.teardown(); const g = this.game, n = g.chapterNo, D = CH[n], w = g.world; this.n = n; this.def = null; this.world = w; if (!D || !w?.[D.isl]) return; this.def = D;
    const before = new Set(g.scene.children), T = g.terrain, mark = [T.surfaces.length, T.colliders.length, T.islands.length];
    try { this.build(w[D.isl]); } catch (e) { console.warn('[extras] build failed', e); this.def = null; }
    this.objs.push(...g.scene.children.filter((c) => !before.has(c))); this.surfs = T.surfaces.slice(mark[0]); this.cols = T.colliders.slice(mark[1]); this.isls = T.islands.slice(mark[2]);
    this.wrapHint();
  }
  teardown() {
    const g = this.game, T = g.terrain, W = g.weather, rm = (arr, xs) => { if (arr) for (const x of xs) { const i = arr.indexOf(x); if (i >= 0) arr.splice(i, 1); } };
    for (const o of this.objs) { g.scene.remove(o); o.traverse?.((m) => m.geometry?.dispose?.()); }
    rm(T.surfaces, this.surfs); rm(T.colliders, this.cols); rm(T.islands, this.isls); for (const r of this.regs) W.unregister(r);
    for (const c of this.clouds) { rm(W.clouds, [c]); c.dispose(); } for (const m of this.mirrors) { rm(W.beams, [m.beamDef]); rm(this.world?.mirrors, [m]); } rm(this.world?.sunTargets, this.sunT);
    this.objs = []; this.regs = []; this.clouds = []; this.surfs = []; this.cols = []; this.isls = []; this.mirrors = []; this.glints = []; this.sunT = []; this.signs = []; this.combo = this.isle = this.bridge = null; this.fenSaid = false;
  }
  /** Fen's hint (H / Ask Fen) talks about the puzzle the player is standing next to */
  wrapHint() { const nr = this.game.narr; if (!nr || nr._extrasHint) return; nr._extrasHint = true; const orig = nr.hintFor?.bind(nr); nr.hintFor = () => this.hint() ?? orig?.() ?? null; }
  hint() {
    if (!this.def || !this.combo) return null; const p = this.game.player.pos, D = this.def, st = this.isleState(), N = D.isle.locks.length;
    if (this.isl && Math.hypot(p.x - this.isl.x, p.z - this.isl.z) < this.isl.r + 2.5 && !st.done) { const L = LOCKS[D.isle.locks[st.s]]; return `${D.isle.name}, stone ${st.s + 1} of ${N} — ${L.name}: ${L.hint}`; }
    if (!this.comboDone() && this.combo.pos.distanceTo(p) < 16) return D.combo.fen;
    if (!st.done && Math.hypot(p.x - this.bridgeA.x, p.z - this.bridgeA.z) < 10) return this.bridgeOn ? `That bridge leads to ${D.isle.name}: ${N} weather stones, woken in order. Optional. Like most of my opinions.` : `A bridge will grow here once ${D.combo.title} is solved — or once this chapter is done.`;
    return null;
  }
  // ------------------------------------------------------------------ building
  place(o, i, x, z, yaw = 0, dy = 0) { o.position.set(x, i.heightAt(x, z) + dy, z); o.rotation.y = yaw; this.game.scene.add(o); return o; }
  findSpot(I, ang) {
    const g = this.game, w = g.world, T = g.terrain, sp = w.spawn || [3, 8];
    const clear = (x, z, r) => !T.colliders.some((c) => c.enabled !== false && Math.hypot(c.x - x, c.z - z) < c.r + r);
    const flat = (x, z) => { const h = I.heightAt(x, z); return h > -Infinity && T.topAt(x, z) - h < 0.3; };
    let first = null, best = null;
    for (let k = 0; k < 70; k++) {
      const a = ang + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.09, dx = Math.cos(a), dz = Math.sin(a), E = w.edge(I, I.x + dx * 300, I.z + dz * 300);
      const P = V3(E.x - dx * 3.6 - dz * 3.2, 0, E.z - dz * 3.6 + dx * 3.2), H = V3(E.x - dx * 1.4, 0, E.z - dz * 1.4); first ??= { a, E, P };
      const ok = flat(P.x, P.z) && flat(H.x, H.z) && clear(P.x, P.z, 2.6) && clear(H.x, H.z, 2.0) && Math.hypot(P.x - sp[0], P.z - sp[1]) > 12 && !(w.glints || []).some((q) => Math.hypot(q.pos.x - P.x, q.pos.z - P.z) < 3.5);
      // side-quest targets spawn 4-11 m around NPC homes: among the free spots keep the one farthest from any NPC (12 m is plenty)
      if (ok) { const nd = Math.min(12, ...(w.npcs || []).map((n) => Math.min(Math.hypot(n.pos.x - P.x, n.pos.z - P.z), Math.hypot(n.pos.x - E.x, n.pos.z - E.z)))); if (!best || nd > best.nd + 0.5) best = { a, E, P, nd }; if (nd >= 12) break; }
    }
    if (best) { best.P.y = I.heightAt(best.P.x, best.P.z); return best; }
    first.P.y = I.heightAt(first.P.x, first.P.z); if (first.P.y === -Infinity) first.P.copy(first.E); return first;
  }
  sign(i, x, z, yaw, text) { const s = this.place(Props.signpost(), i, x, z, yaw); this.game.terrain.addCollider({ x, z, r: 0.25 }); this.signs.push({ pos: s.position.clone().add(V3(0, 2.2, 0)), text }); }
  build(I) {
    const g = this.game, w = g.world, D = this.def, T = g.terrain;
    const { a, E, P } = this.findSpot(I, D.ang), dir = V3(Math.cos(a), 0, Math.sin(a)); this.spot = { a, E, P };
    this.buildCombo(I, P, E, a);
    // challenge island, pushed outward until it clears every other island
    const R = Math.hypot(E.x - I.x, E.z - I.z), ir = 7.5; let d = R + 9 + ir, Q = null;
    for (let k = 0; k < 8; k++, d += 4) { Q = V3(I.x + dir.x * d, I.y + 1.2, I.z + dir.z * d); if (!T.islands.some((J) => J !== I && Math.hypot(J.x - Q.x, J.z - Q.z) < J.r * 1.3 + ir + 4)) break; }
    const isl = new Island({ id: 'isle' + this.n, name: D.isle.name, x: Q.x, y: Q.y, z: Q.z, r: ir, seed: 70 + this.n, hill: 0.3, depth: ir * 1.4, flat: [[Q.x, Q.z, 5]], grass: D.isle.grass, tint: new THREE.Color(D.isle.tint) }, g.quality);
    g.scene.add(isl.build()); T.addIsland(isl); this.isl = isl;
    const b = w.edge(isl, E.x, E.z); this.bridge = w.makeBridge(E.clone(), b, { width: 2.2, sag: 0.5 }); T.addSurface(this.bridge.surface); this.bridgeA = E.clone(); this.bridgeB = b;
    this.bridgeOn = false; this.bridge.group.visible = false; this.bridge.surface.enabled = false; if (this.unlocked()) this.openBridge(false);
    const sx = -dir.z, sz = dir.x; // bridge-head sign on the main island
    this.sign(I, E.x - dir.x * 1.6 - sx * 1.8, E.z - dir.z * 1.6 - sz * 1.8, Math.atan2(dir.x, dir.z) + Math.PI, () => (this.bridgeOn ? `${D.isle.name.toUpperCase()} — a challenge island. ${D.isle.locks.length} weather stones, woken in order.` : `TO ${D.isle.name.toUpperCase()}. “The bridge wakes when ${D.combo.title} is solved — or when this chapter is done.”`));
    this.buildIsle(isl, b);
  }
  sense(pos, w, st, dt) {
    const g = this.game, br = w.breeze, gust = Math.hypot(w.wind.x - br.x, w.wind.y - br.y, w.wind.z - br.z); let fog = false, charge = false, storm = false; const top = g.terrain.topAt(pos.x, pos.z);
    for (const c of g.weather.clouds) { const dh = Math.hypot(c.pos.x - pos.x, c.pos.z - pos.z);
      if (!c.fixed && c.stretch >= 1.35 && dh < 5 + c.stretch * 1.2 && c.pos.y - Math.max(top, pos.y) < 7.5 && c.pos.y > pos.y - 1.5) fog = true;
      if ((c.charge || 0) > 0.5 && dh < c.footprint + 1.6 && c.pos.y > pos.y && c.pos.y - pos.y < 11) { charge = true; if (c.raining > 0.3 && c.precip !== 'snow' && w.rain > 0.1) storm = true; } }
    st.wet = clamp((st.wet || 0) + (w.rain > 0.15 ? dt * 0.6 : -dt * 0.025), 0, 1);
    return { rain: w.rain, sun: w.sun, frost: w.frost, snow: w.snow || 0, gust, fog, charge, storm, wet: st.wet };
  }
  /** advance one lock with the weather it feels; returns true when it completes. Single ingredients give a hint bark instead. */
  tick(L, o, f, dt) {
    const lock = LOCKS[L], ok = lock.ok(f); o.tried ??= {};
    for (const k of lock.parts) if (PARTS[k](f)) o.tried[k] = true;
    if (ok) { o.p = Math.min(1, o.p + dt / (o.T || 2.2)); o.okT = (o.okT || 0) + dt; o.partial = 0; if (o.okT > 0.6 && lock.almanac) this.game.combos?.discover(lock.almanac); }
    else { o.p = Math.max(0, o.p - dt * 0.06); o.okT = 0; const seen = lock.parts.filter((k) => PARTS[k](f));
      if (seen.length && lock.parts.length > 1) { o.partial = (o.partial || 0) + dt; if (o.partial > 1.4 && this.game.state === 'play' && this.cd('partial', 8)) { o.partial = 0; const txt = o.partialText?.[seen[0]] || lock.partial?.[seen[0]] || `${PNAME[seen[0]]} alone is not enough — ${lock.hint}`; this.game.ui.bark(() => o.pos.clone().add(V3(0, 1.4, 0)), txt, 4800, 'pk'); o.hinted = (o.hinted || 0) + 1; } }
      else o.partial = 0; }
    return o.p >= 1;
  }
  reg(o, fn) { const r = { pos: o.pos, radius: o.radius, weather: fn }; this.game.weather.register(r); this.regs.push(r); return r; }
  drip(pos, id) { const g = this.game; const c = new Cloud({ id, name: 'Pitter', pos, size: 0.62, seed: 90 + this.n, quality: g.quality, scene: g.scene }); c.fixed = true; c.face.set('sleepy'); c.dripT = 0; g.weather.addCloud(c); this.clouds.push(c); return c; }
  mirror(i, x, z, faceYaw) { const g = this.game, m = new SunMirror(g.scene, V3(x, i.heightAt(x, z), z), g.weather, g.terrain); g.scene.add(m.group); m.yaw = faceYaw; m.yawG.rotation.y = faceYaw; g.terrain.addCollider({ x, z, r: 1.1 }); (this.world.mirrors ??= []).push(m); this.mirrors.push(m); return m; }
  sunTarget(o) { const t = { pos: o.pos, frozen: false }; (this.world.sunTargets ??= []).push(t); this.sunT.push(t); return t; }
  buildCombo(I, P, E, a) {
    const g = this.game, D = this.def.combo, T = g.terrain, done = this.comboDone(), toIn = Math.atan2(I.x - P.x, I.z - P.z);
    const o = this.combo = { kind: D.kind, lock: D.lock, p: done ? 1 : 0, done, st: {}, partialText: D.partial, T: 2.6 };
    if (D.kind === 'bean') { o.v = beanPot(); this.place(o.v.group, I, P.x, P.z, toIn); o.pos = V3(P.x, P.y + 2.2, P.z); o.radius = 1.6; T.addCollider({ x: P.x, z: P.z, r: 0.8 }); o.k = done ? 1 : 0; }
    else if (D.kind === 'bell') { o.v = bellDome(); this.place(o.v.group, I, P.x, P.z, toIn); o.pos = V3(P.x, P.y + 1.5, P.z); o.radius = 1.3; T.addCollider({ x: P.x, z: P.z, r: 1.25 }); o.pitter = this.drip(V3(P.x, P.y + 4.7, P.z), 'pitter'); if (done) o.v.dome.visible = false; }
    else if (D.kind === 'jukebox') { o.v = jukebox(); this.place(o.v.group, I, P.x, P.z, toIn); o.pos = V3(P.x, P.y + 2.7, P.z); o.radius = 1.5; T.addCollider({ x: P.x, z: P.z, r: 1.0 }); }
    else if (D.kind === 'rime') {
      const a2 = a - 0.6, d2 = V3(Math.cos(a2), 0, Math.sin(a2)), E2 = this.world.edge(I, I.x + d2.x * 300, I.z + d2.z * 300); E2.y -= 0.1;
      const pts = [0, 1, 2, 3].map((k) => V3(E2.x + d2.x * (1.2 + k * 1.75), E2.y + k * 0.12, E2.z + d2.z * (1.2 + k * 1.75))), L = V3(E2.x + d2.x * 9.4, E2.y + 0.5, E2.z + d2.z * 9.4);
      o.v = rimeSteps(pts, L); g.scene.add(o.v.slabs, o.v.rock); o.discs = pts.map((q) => { const s = new DiscSurface(q.x, q.z, 0.98, q.y); s.enabled = done; T.addSurface(s); return s; }); T.addSurface(new DiscSurface(L.x, L.z, 1.85, L.y));
      o.pos = pts[1].clone().lerp(pts[2], 0.5).add(V3(0, 1.0, 0)); o.radius = 2.8; o.ledge = L; o.fogK = done ? 1 : 0; o.E2 = E2;
      P = V3(E2.x - d2.x * 1.6 + d2.z * 1.6, 0, E2.z - d2.z * 1.6 - d2.x * 1.6); P.y = I.heightAt(P.x, P.z); if (P.y === -Infinity) P.copy(E2);
    }
    o.base = P.clone(); o.glintAt = D.kind === 'rime' ? o.ledge.clone().add(V3(0, 1.0, 0)) : V3(P.x + Math.sin(toIn) * 1.8, P.y + 1.0, P.z + Math.cos(toIn) * 1.8);
    if (D.kind !== 'rime') { const gy = I.heightAt(o.glintAt.x, o.glintAt.z); o.glintAt.y = (gy > -Infinity ? gy : P.y) + 1.0; }
    if (D.lock === 'sunshower') { o.sunT = this.sunTarget(o); o.sunT.frozen = !done; }
    this.sign(I, P.x + Math.sin(toIn + 1.2) * 2.2, P.z + Math.cos(toIn + 1.2) * 2.2, toIn, () => D.sign);
    this.reg(o, (dt, w) => { if (o.done) return; o.f = this.sense(o.pos, w, o.st, dt); if (this.tick(D.lock, o, o.f, dt)) this.solveCombo(); });
    if (done && !Progress.hasMemory(D.mem)) this.addGlint(D.mem, o.glintAt);
  }
  solveCombo() {
    const g = this.game, o = this.combo, D = this.def.combo; if (o.done) return; o.done = true; o.p = 1; this.S.combo[this.n] = true; Progress.save();
    g.combos?.discover(LOCKS[D.lock].almanac); g.audio.sfx('finale'); g.weather.burst(o.pos, 0xfff0b0, 60, 6, 1.6); g.ui.toast(D.done, 7000); g.player.juno?.play?.('cheer'); g.player.setExpr?.('excited', 2);
    if (D.kind === 'bell') { o.v.dome.visible = false; g.weather.burst(o.pos, 0xdff4ff, 40, 5, 1.2); o.ring = 6; [0, 0.5, 1.0].forEach((w, i) => g.audio.tone?.([659.3, 830.6, 987.8][i], 2.2, 0.06, 'sine', 1, w)); }
    if (D.kind === 'jukebox') { [523.3, 659.3, 784, 1046.5, 784, 880, 1046.5].forEach((f, i) => g.audio.tone?.(f, 0.3, 0.05, 'triangle', 0, i * 0.18)); }
    if (D.kind === 'rime') { for (const s of o.discs) s.enabled = true; g.audio.sfx('melt'); }
    this.addGlint(D.mem, o.glintAt); setTimeout(() => this.game.extras === this && this.combo === o && g.say?.fen('...Fine. That was clever. Do not tell anyone I said so.', 4200), 2600);
    if (!this.bridgeOn) this.openBridge(true);
  }
  openBridge(live) {
    const g = this.game; this.bridgeOn = true; this.bridge.group.visible = true; this.bridge.surface.enabled = true; if (!live) return;
    for (let k = 0; k <= 4; k++) g.weather.burst(this.bridgeA.clone().lerp(this.bridgeB, k / 4).add(V3(0, 0.6, 0)), 0xfff0b0, 12, 3, 1.1);
    g.audio.sfx('unlock'); setTimeout(() => this.bridge && g.ui.toast(`A bridge to ${this.def.isle.name} has appeared — an optional challenge island!`, 6000), 1800);
    if (g.state === 'play' && !g.cinematic) { const m = this.bridgeA.clone().lerp(this.bridgeB, 0.5); g.shot({ pos: m.clone().add(V3((this.bridgeA.z - this.bridgeB.z) * 0.9, 6, (this.bridgeB.x - this.bridgeA.x) * 0.9)), look: m }, 3.5); }
  }
  buildIsle(isl, b) {
    const g = this.game, D = this.def.isle, st = this.isleState(), N = D.locks.length, Q = V3(isl.x, isl.y, isl.z), toB = Math.atan2(b.z - Q.z, b.x - Q.x), T = g.terrain;
    const avoid = [[b.x, b.z, 2.6], [Q.x, Q.z, 2.4], [(b.x + Q.x) / 2, (b.z + Q.z) / 2, 2]];
    const ch = chest(); this.place(ch.group, isl, Q.x, Q.z, Math.atan2(b.x - Q.x, b.z - Q.z)); T.addCollider({ x: Q.x, z: Q.z, r: 0.95 }); this.isle = { chest: ch, totems: [], Q, open: st.done ? 1 : 0, name: D.name };
    D.locks.forEach((L, i) => {
      const an = toB + 1.0 + (i * (TAU - 2.0)) / (N - 1), x = Q.x + Math.cos(an) * 4.4, z = Q.z + Math.sin(an) * 4.4, y = isl.heightAt(x, z);
      const v = totem(LOCKS[L].parts); this.place(v.group, isl, x, z, 0); T.addCollider({ x, z, r: 0.7 }); avoid.push([x, z, 1.8]);
      const o = { L, i, v, pos: V3(x, y + 2.3, z), radius: 1.25, p: 0, st: {}, ang: an }; this.isle.totems.push(o);
      if (L === 'hail') o.pitter = this.drip(V3(x, y + 4.7, z), 'pitter-isle');
      if (L === 'sunshower') o.sun = this.sunTarget(o);
      this.reg(o, (dt, w) => { const s = this.isleState(); if (s.done || s.s !== i) return; o.f = this.sense(o.pos, w, o.st, dt); if (this.tick(L, o, o.f, dt)) this.advance(i); });
    });
    const sun = this.isle.totems.find((t) => t.L === 'sunshower');
    if (sun) { let best = null; for (let k = 0; k < 36; k++) { const ma = (k / 36) * TAU, mx = Q.x + Math.cos(ma) * 4.3, mz = Q.z + Math.sin(ma) * 4.3, ds = Math.hypot(mx - sun.pos.x, mz - sun.pos.z);
        const clear = Math.min(...this.isle.totems.map((t) => Math.hypot(mx - t.pos.x, mz - t.pos.z)), Math.hypot(mx - b.x, mz - b.z) * 0.8, Math.abs(Math.atan2(Math.sin(toB - 0.35 - ma), Math.cos(toB - 0.35 - ma))) < 0.45 ? 0 : 9); const sc = clear - (ds < 5 || ds > 9 ? 4 : 0); if (!best || sc > best[0]) best = [sc, mx, mz]; }
      this.mirror(isl, best[1], best[2], Math.atan2(best[1] - sun.pos.x, best[2] - sun.pos.z)); avoid.push([best[1], best[2], 2]); }
    const sa = toB - 0.35, sxp = Q.x + Math.cos(sa) * 5.6, szp = Q.z + Math.sin(sa) * 5.6; avoid.push([sxp, szp, 1]);
    this.sign(isl, sxp, szp, Math.atan2(Q.x - sxp, Q.z - szp), () => { const s = this.isleState(); return s.done ? `${D.name}: all weather stones awake. The sky says thank you.` : `${D.name.toUpperCase()}: wake the ${N} weather stones in order — ${D.locks.map((L) => LOCKS[L].name).join(' → ')}. (Stuck? Ask Fen.)`; });
    try { this.world.scatterTrees(isl, 2, 900 + this.n, avoid, [Flora.cloudcapTree]); } catch {}
    if (st.done && !Progress.hasMemory(D.mem)) this.addGlint(D.mem, Q.clone().add(V3(0, isl.heightAt(Q.x, Q.z) - Q.y + 1.6, 0)));
  }
  advance(i) {
    const g = this.game, D = this.def.isle, s = this.isleState(), N = D.locks.length, o = this.isle.totems[i]; if (s.s !== i) return;
    s.s = i + 1; if (s.s >= N) s.done = true; Progress.save(); g.weather.burst(o.pos, 0xfff0b0, 40, 5, 1.4); g.audio.sfx('unlock');
    g.ui.toast(`${D.name}: weather stone ${s.s} / ${N} awake — ${LOCKS[o.L].name}!${s.done ? '' : ' Next: ' + LOCKS[D.locks[s.s]].name + '.'}`, 5000);
    if (s.done) { g.audio.sfx('finale'); const c = this.isle.Q; g.weather.burst(c.clone().add(V3(0, 1.5, 0)), 0xffe08a, 80, 7, 2); this.addGlint(D.mem, V3(c.x, this.isl.heightAt(c.x, c.z) + 1.6, c.z)); g.player.juno?.play?.('cheer');
      setTimeout(() => this.game.extras === this && g.say?.fen(`All ${N} stones. On ${D.name}. ...I may have been mildly impressed. Mildly.`, 4800), 1800); setTimeout(() => this.game.extras === this && g.ui.toast(`Challenge island complete: ${D.name}! The chest opens — a weather memory and a sticker are yours.`, 6500), 5200); }
  }
  addGlint(id, pos) {
    if (Progress.hasMemory(id) || this.glints.some((q) => q.id === id)) return null; const gr = new THREE.Group(); gr.position.copy(pos);
    const m = new THREE.Mesh(softGem(0.3, 0), new THREE.MeshStandardMaterial({ color: 0xffe9bf, emissive: 0xffc86a, emissiveIntensity: 1.6, roughness: 0.1 })); m.scale.y = 1.5; gr.add(m);
    gr.add(new THREE.Mesh(softSphere(0.7, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffe0a0, transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending, depthWrite: false })));
    this.game.scene.add(gr); this.objs.push(gr); const o = { id, pos: pos.clone(), group: gr, got: false }; this.glints.push(o); return o;
  }
  collect(gl) {
    const g = this.game; if (gl.got) return; gl.got = true; gl.group.visible = false; g.weather.burst(gl.pos, 0xffe0a0, 24, 3, 1.2); g.audio.sfx('glint');
    if (Progress.addMemory(gl.id)) { const m = MEMORY_DB[gl.id]; g.ui.toast('Weather memory found: ' + (m?.title || 'a memory') + ' — ' + (m?.text || ''), 7000); g.ui.refreshMemories?.(); }
    g.player.setExpr?.('love', 1.2); g.player.juno?.play?.('cheer');
  }
  // ------------------------------------------------------------------ per frame
  update(dt, t) {
    if (!this.def || !this.combo) return; this.t = t; const g = this.game, p = g.player.pos, o = this.combo, play = g.state === 'play';
    if (!this.bridgeOn && this.unlocked()) this.openBridge(play);
    // combo prop visuals
    if (o.kind === 'bean') { o.k = damp(o.k, o.done ? 1 : 0.04 + o.p * 0.3, o.done ? 1.2 : 3, dt); const k = o.k; o.v.stalk.scale.set(0.3 + 0.7 * k, Math.max(0.02, k), 0.3 + 0.7 * k); o.v.stalk.rotation.z = Math.sin(t * 1.3) * 0.04 * k; }
    else if (o.kind === 'bell') { if (o.ring > 0) { o.ring -= dt; o.v.bell.rotation.z = Math.sin(t * 7) * 0.5 * Math.min(1, o.ring / 3); } if (!o.done) o.v.dome.material.opacity = 0.38 + (o.f?.frost > 0.25 ? 0.25 : 0) + o.p * 0.2; }
    else if (o.kind === 'jukebox') { const L = o.v.lights.material; if (o.done) { L.emissive.setHSL((t * 0.4) % 1, 0.9, 0.55); L.emissiveIntensity = 1.4 + Math.sin(t * 8) * 0.4; if (Math.random() < dt * 3) g.weather.burst(o.pos.clone().add(V3(0, -0.8, 0)), [0xff60c0, 0x60e0ff, 0xffe060][(Math.random() * 3) | 0], 3, 2, 1); } else L.emissiveIntensity = 0.05 + o.p * 1.2 + (o.f?.charge ? 0.3 * Math.random() : 0); }
    else if (o.kind === 'rime') { o.fogK = damp(o.fogK, o.done ? 1 : o.f?.fog ? 0.35 + o.p * 0.4 : 0, 3, dt); const m = o.v.slabs.material; m.opacity = o.done ? 0.88 : o.fogK; o.v.slabs.visible = m.opacity > 0.02; }
    for (const c of this.clouds) this.updateDrip(c, dt);
    for (const m of this.mirrors) m.update(dt, t, g.sunDir, true);
    // challenge island stones + chest
    const s = this.isleState(), I = this.isle;
    if (I) { for (const tm of I.totems) { const active = !s.done && tm.i === s.s, lit = s.done || tm.i < s.s; tm.v.beacon.visible = active; tm.v.ring.visible = !lit; tm.v.ring.scale.setScalar(active ? 0.55 + 0.6 * tm.p : 0.5); tm.v.ring.material.opacity = active ? 0.55 + 0.3 * Math.sin(t * 5) : 0.15;
        for (const m of tm.v.mats) m.emissiveIntensity = lit ? 1.8 : active ? 0.45 + 1.3 * tm.p : 0.06; tm.v.icon.rotation.y += dt * (lit ? 1.6 : 0.5); tm.v.icon.position.y = 2.55 + Math.sin(t * 2 + tm.i) * 0.06; if (tm.sun) tm.sun.frozen = active; }
      I.open = damp(I.open, s.done ? 1 : 0, 2.5, dt); I.chest.lid.rotation.x = -1.9 * I.open; }
    if (o.sunT) o.sunT.frozen = !o.done;
    // glints
    for (const gl of this.glints) { if (gl.got) continue; gl.group.rotation.y += dt * 1.2; gl.group.position.y = gl.pos.y + Math.sin(t * 2) * 0.1; if (play && Math.hypot(p.x - gl.pos.x, p.z - gl.pos.z) < 1.8 && Math.abs(p.y + 0.8 - gl.pos.y) < 2.6) this.collect(gl); }
    if (!play) return;
    // signs read themselves out when you walk up; Fen comments the first time you get close to the combo puzzle
    this.signs.forEach((sg, i) => { if (Math.hypot(p.x - sg.pos.x, p.z - sg.pos.z) < 4.2 && Math.abs(p.y - sg.pos.y) < 5 && this.cd('sign' + i, 16)) g.ui.bark(() => sg.pos, sg.text(), 6500, 'pk'); });
    if (!o.done && !this.fenSaid && o.pos.distanceTo(p) < 10) { this.fenSaid = true; g.say?.fen(this.def.combo.fen, 7000); }
  }
  updateDrip(c, dt) {
    const g = this.game, w = g.weather, br = w.breeze, gf = (p) => { const f = w.force(p, 1.5); return Math.hypot(f.x - br.x, f.y - br.y, f.z - br.z); }, gust = Math.max(gf(c.pos), gf(c.pos.clone().add(V3(0, -2.2, 0)))); // a gust aimed at the stone under him counts too
    if (gust > 3) { if (c.dripT < 0.5 && g.state === 'play' && this.cd('drip', 6)) g.ui.bark(() => c.pos.clone().add(V3(0, 1.1, 0)), 'Sniff... drip, drip, drip.', 2600, 'cloud'); c.dripT = 9; }
    c.dripT = Math.max(0, c.dripT - dt); const on = c.dripT > 0; if (on !== c.forceRain) c.face.set(on ? 'sad' : 'sleepy'); c.forceRain = on; c.moisture = 1;
  }
}
