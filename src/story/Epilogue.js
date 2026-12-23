import * as THREE from 'three';
import { softSphere } from '../gfx/Soft.js';
import { StoryScene, storyWanted } from './Scene.js';
import { EPI_CAPS, EPI_TALK, EPI_NAMES_ORDER, EPI_FINAL, CREDITS_CAST, CREDITS_ASSETS } from './lines.js';
import { kiteRider, flutter } from './props.js';
import { makeNPC, CAST } from '../chapters/cast.js';
import { Progress } from '../core/Progress.js';
import { Settings } from '../core/Settings.js';
import { std } from '../gfx/Mat.js';
import { clamp, smoothstep, lerp } from '../core/Utils.js';

/**
 * EPILOGUE — "Every weather, home". Reached from the chapter 4 end card ("Epilogue" button) or replayed from the pause menu.
 *  1. back on the Sunken Sky's home island: a short cinematic in which Ophelia flies in on her kite and uncorks the last jars,
 *     sending sun, rain, wind and snow streaking home while the colour floods back (skippable);
 *  2. semi-playable: everybody has come to visit — say hello to each friend (F / Use near them); a "Credits" pill skips ahead;
 *  3. Ophelia and Fen's last scene (Drizzle gives Ophelia a teacup-sized cloud for Hushholm), then the credits roll (skippable);
 *  4. free play: the friends stay on the island and keep chatting; the player can explore as long as they like.
 * Every step has a timeout / fallback so it can never soft-lock; with ?norender=1 the cinematic parts auto-skip unless &story=1.
 */
const _v = new THREE.Vector3();
const COMETS = [
  { id: 'rain', col: 0x8fd0ff, at: 1.2 }, { id: 'snow', col: 0xffffff, at: 3.6 }, { id: 'wind', col: 0xd8f3ff, at: 6.0 }, { id: 'sun', col: 0xffd75a, at: 8.6 },
];

class EpiScene extends StoryScene {
  constructor(game, opts) { super(game, { kind: 'epilogue', label: 'Epilogue: the weather comes home', dur: 16.2, caps: EPI_CAPS, title: 'Epilogue', ...opts }); }
  build() {
    const g = this.game, E = this.opts.epi; this.d = this.awayDir(); this.side = new THREE.Vector3(this.d.z, 0, -this.d.x); this.yaw = Math.atan2(this.d.x, this.d.z);
    this.c.y = this.ground(this.c.x, this.c.z, this.c.y + 1); g.player.facing = this.yaw; this.r0 = Math.min(g.restore, 0.45); g.restore = g.restoreT = this.r0; g.applyMood();
    this.kite = this.add(kiteRider(this, { silhouette: false })); this.kite.scale.setScalar(1.5); this.K0 = this.c.clone().addScaledVector(this.d, 24).addScaledVector(this.side, -6).add(_v.set(0, 12, 0)); this.kite.position.copy(this.K0); this.kite.lookAt(this.c);
    if (E?.ophelia) E.ophelia.root.visible = false;
    const orbG = this.geo(softSphere(0.55, 16, 12));
    this.comets = COMETS.map((C, i) => { const m = this.add(new THREE.Mesh(orbG, this.mat(new THREE.MeshBasicMaterial({ color: C.col, fog: false })))); m.visible = false;
      const a = (i / COMETS.length) * Math.PI * 2 + 0.6, land = this.c.clone().add(_v.set(Math.cos(a) * 6.5, 0, Math.sin(a) * 6.5)); land.y = this.ground(land.x, land.z, this.c.y + 2) + (C.id === 'sun' ? 9 : 0.4);
      const ctrl = this.K0.clone().lerp(land, 0.5).add(_v.set(0, 9, 0)); return { ...C, m, land, ctrl, done: false }; });
    [261.63, 329.63, 392, 523.25].forEach((f, i) => this.tone(f, 2.4, 0.04, 'triangle', 1, 0.3 + i * 0.3));
  }
  step(t, dt) {
    const g = this.game, w = g.weather, E = this.opts.epi; flutter(this.kite, t, this.rm ? 0.4 : 1);
    const ku = smoothstep(11.2, 14.5, t); this.kite.position.copy(this.K0).addScaledVector(this.side, ku * 30).add(_v.set(0, ku * 10 + Math.sin(t) * 0.3, 0)); this.kite.visible = ku < 0.98;
    let landed = 0;
    for (const C of this.comets) {
      const u = clamp((t - C.at) / 2.2, 0, 1); C.m.visible = u > 0 && u < 1;
      if (u > 0 && u < 1) { const a = this.K0, b = C.ctrl, c = C.land, s = 1 - u; C.m.position.set(s * s * a.x + 2 * s * u * b.x + u * u * c.x, s * s * a.y + 2 * s * u * b.y + u * u * c.y, s * s * a.z + 2 * s * u * b.z + u * u * c.z);
        this.emit('tr' + C.id, 40, dt, () => w.sparks?.spawn(C.m.position, _v.set((Math.random() - 0.5), (Math.random() - 0.5), (Math.random() - 0.5)), { life: 0.6, size: 1.0, color: C.col })); }
      if (u >= 1) { landed++; this.once('land' + C.id, C.at + 2.2, () => { w.burst?.(C.land, C.col, this.mobile ? 14 : 30, 4, 1.4); this.tone(C.id === 'sun' ? 784 : 523.25 + landed * 60, 1.2, 0.06, 'sine', 1.2); if (C.id === 'snow') E && (E.snowT = 6); }); }
    }
    // colour floods back a quarter at a time
    const R = clamp(this.r0 + (1 - this.r0) * (landed / COMETS.length), 0, 1); if (Math.abs(R - g.restore) > 0.002) { g.restore = lerp(g.restore, R, Math.min(1, dt * 3)); g.restoreT = g.restore; g.applyMood(); }
    // a little weather everywhere once it is home
    if (this.comets[0].done || t > 3.4) this.emit('rain', 18, dt, () => { const L = this.comets[0].land; _v.set(L.x + (Math.random() - 0.5) * 4, L.y + 6, L.z + (Math.random() - 0.5) * 4); w.streaks?.spawn(_v, new THREE.Vector3(0.3, -12, 0), { life: 0.5, size: 0.45, color: 0x9fd6ff }); });
    if (t > 5.8) this.emit('snow', 14, dt, () => { const L = this.comets[1].land; _v.set(L.x + (Math.random() - 0.5) * 5, L.y + 6, L.z + (Math.random() - 0.5) * 5); w.flakes?.spawn(_v, new THREE.Vector3(0, -1.4, 0), { life: 4, size: 1.2, color: 0xffffff }); });
    this.once('ophelia', 12.6, () => { if (E?.ophelia) { E.ophelia.root.visible = true; } g.player.juno?.play?.('cheer'); g.companion.react?.('happy', 'nod'); });
    this.once('juno', 9.0, () => g.player.setExpr?.('love', 3));
  }
  camera(t) {
    const a = this.game.camera.aspect || 1, mid = this.c.clone().add(_v.set(0, 3, 0));
    if (t < 4.4) return this.frame(this.K0.clone().lerp(this.c, 0.35), -this.d.x - this.side.x * 0.3, 0.25, -this.d.z - this.side.z * 0.3, 11, 7, this.rm ? 0 : 0.1 * t / 4.4);
    if (t < 12.6) { const u = (t - 4.4) / 8.2, ang = this.rm ? 0.4 : lerp(-0.5, 0.9, u); return this.frame(mid, Math.sin(this.yaw + Math.PI + ang), 0.55, Math.cos(this.yaw + Math.PI + ang), 10, 6.5); }
    return this.frame(this.game.player.pos.clone().add(_v.set(0, 1.3, 0)), this.d.x, 0.3, this.d.z, a < 1 ? 5.5 : 6.5, 3.2, this.rm ? 0 : 0.06 * smoothstep(12.6, 16, t));
  }
}

class CreditsScene extends StoryScene {
  constructor(game, opts) { super(game, { kind: 'credits', label: 'Credits', dur: Settings.data.reduceMotion ? 34 : 30, caps: [], ...opts }); }
  build() {
    const box = document.createElement('div'); box.className = 'st-credits' + (this.rm ? ' still' : ''); box.setAttribute('aria-label', 'Credits');
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const color = (id) => CAST[id]?.color || { juno: '#ffd08a', fen: '#b8c8e0', drizzle: '#c8d8f0', sunny: '#ffe07a' }[id] || '#fff';
    box.innerHTML = `<div class="cr-roll" style="animation-duration:${this.dur - 1.5}s"><h1>THE WEATHER<br>THIEVES</h1><p class="cr-sub">a weather-saving adventure</p>
      <h2>Starring</h2>${CREDITS_CAST.map(([id, n, d]) => `<div class="cr-row"><b style="color:${color(id)}">${esc(n)}</b><span>${esc(d)}</span></div>`).join('')}
      <h2>Story, code, clay, music &amp; weather</h2><div class="cr-row"><span>Everything is original and made for this game, except the CC0 assets below.</span></div>
      <h2>Third-party assets (CC0 / public domain)</h2>${CREDITS_ASSETS.map(([a, b]) => `<div class="cr-row"><b>${esc(a)}</b><span>${esc(b)}</span></div>`).join('')}
      <h2>And you</h2><div class="cr-row"><span>for borrowing a cloud, and giving the sky back.</span></div><p class="cr-end">Forecast: partly everything.<br>Thank you for playing.</p></div>`;
    if (this.rm) box.addEventListener('pointerdown', (e) => e.stopPropagation()); this.el.appendChild(box); this.box = box; this.el.classList.add('credits'); this.yaw0 = Math.atan2(this.game.camera.position.x - this.c.x, this.game.camera.position.z - this.c.z);
    [392, 493.88, 587.33, 783.99].forEach((f, i) => this.tone(f, 2.6, 0.035, 'triangle', 1, 0.2 + i * 0.45));
  }
  camera(t) { const ang = this.yaw0 + (this.rm ? 0 : t * 0.06); return this.frame(this.c.clone().add(_v.set(0, 2, 0)), Math.sin(ang), 0.45, Math.cos(ang), 12, 7); }
}

export class Epilogue {
  /** begin (or replay) the epilogue: travel home first if needed */
  static start(game) {
    if (game.epilogue?.busy) return game.epilogue;
    if (game.storyScene || game.opening || game.ui.dlg.active || game.trials?.active || game.arcadeOpen || (game.state !== 'play' && game.state !== 'loading')) { game.ui.toast('Finish what you are doing first, then play the epilogue.'); return null; }
    const old = game.epilogue; const e = new Epilogue(game, old && old.world === game.world ? old : null); game.epilogue = e; e.go(); return e;
  }
  constructor(game, prev) { this.game = game; this.busy = true; this.greeted = new Set(); this.npcs = prev?.npcs || []; this.ophelia = prev?.ophelia || null; this.extra = prev?.extra || []; this.world = prev?.world || null; this.phase = 'travel'; this.timers = []; this.t = 0; }
  later(fn, ms) { const id = setTimeout(() => { try { fn(); } catch (e) { console.error('[epilogue]', e); this.freePlay(); } }, ms); this.timers.push(id); return id; }
  go() {
    const g = this.game; g.ui.q('#end')?.classList.add('hidden');
    if (g.chapterNo !== 1) {
      g.loadChapter(1); const ov = document.getElementById('chapterCard'); this.later(() => { if (ov) { ov.querySelector('.cc-no').textContent = 'Epilogue'; ov.querySelector('.cc-t').textContent = 'Every Weather, Home'; } }, 0);
      const t0 = performance.now(), wait = () => { if (g.chapterNo === 1 && g.state === 'play' && g.world !== this.oldWorld && !g.ui.dlg.active && !document.getElementById('chapterCard')?.classList.contains('show')) return this.setup(); if (performance.now() - t0 > 20000) { if (g.chapterNo === 1) return this.setup(); this.busy = false; return; } this.later(wait, 200); };
      this.oldWorld = g.world; this.later(wait, 1200);
    } else this.later(() => this.setup(), 0);
  }
  setup() {
    const g = this.game, w = g.world, n = g.narr; this.phase = 'intro';
    if (this.world !== w) { this.npcs = []; this.ophelia = null; this.extra = []; this.world = w; }
    try { if (n && n.flags && !n.flags.freed) { n.finishInstant?.(); n.flags.freed = true; } } catch (e) { console.warn(e); }
    this.spawnCast(); this.hookNarr();
    StoryScene.play(g, EpiScene, { epi: this, onDone: () => this.afterIntro() });
  }
  /** everybody comes to visit: place the cast in a loose ring around Juno on the home island */
  spawnCast() {
    const g = this.game, w = g.world, p = g.player.pos; w.npcs = w.npcs || []; g.worldObjs = g.worldObjs || [];
    const ids = EPI_NAMES_ORDER; const fy = p.y; let k = 0;
    const busy = [g.arcade?.pos, g.trials?.stonePos, w.jarPos].filter(Boolean); // keep clear of things F already talks to
    const spot = (i) => { for (const R of [6.5, 5, 8, 3.8]) for (let j = 0; j < 8; j++) { const a = (i / ids.length) * Math.PI * 2 + j * 0.33 + 0.3, x = p.x + Math.cos(a) * R, z = p.z + Math.sin(a) * R, gy = g.terrain.groundAt(x, z, fy + 3)?.y; if (gy !== undefined && Math.abs(gy - fy) < 2.5 && !busy.some((b) => Math.hypot(b.x - x, b.z - z) < 4.5)) return [x, z]; } return [p.x + Math.cos(i) * 2.5, p.z + Math.sin(i) * 2.5]; };
    for (const id of ids) {
      let npc = w.npcs.find((x) => x.id === id);
      if (!npc) { const [x, z] = spot(k); npc = makeNPC(id, g.terrain, x, z, [{ x, z, wait: 6 + Math.random() * 4, anim: 'nod' }, { x: x + 0.9, z: z + 0.6, wait: 5, anim: 'cheer' }], { noFlee: true }); npc.addTo(g.scene); g.worldObjs.push(npc.root); try { g.weather.register(npc); } catch {} w.npcs.push(npc); this.npcs.push(npc); }
      npc.root.visible = true; if (id === 'ophelia') this.ophelia = npc; k++;
    }
  }
  hookNarr() {
    const g = this.game, n = g.narr; if (!n || n.__epi) return; n.__epi = true; const orig = n.npcLines?.bind(n), cur = () => (g.epilogue && g.epilogue.world === g.world ? g.epilogue : null);
    n.npcLines = (npc) => { const E = cur(), L = EPI_TALK[npc.id]; if (!E || !L || !E.npcs.includes(npc)) return orig ? orig(npc) : null; npc.talkCount = (npc.talkCount || 0) + 1; const first = !E.greeted.has(npc.id); if (E.phase === 'hello') E.greeted.add(npc.id); const text = first && E.phase === 'hello' ? L[0] : L[npc.talkCount % L.length]; return [{ who: npc.id, text, ex: 'happy' }]; };
    const up = n.update.bind(n), ui = g.ui;
    n.update = (dt, t) => { const E = cur(); if (!E) return up(dt, t); const so = ui.setObjective; ui.setObjective = () => {}; try { up(dt, t); } finally { ui.setObjective = so; } const o = E.objective(); if (o) ui.setObjective(o[0], o[1]); };
  }
  goal() { return Math.max(1, this.npcs.filter((x) => EPI_TALK[x.id]).length); }
  objective() {
    if (this.phase === 'hello') return ['Everyone has come home — say hello to each friend', `${this.greeted.size} / ${this.goal()} greeted · F / Use near a friend`];
    if (this.phase === 'free') return ['Free play — every weather is home', 'Wander, chat, make rainbows. The sky is yours.'];
    return ['Epilogue', ''];
  }
  afterIntro() {
    const g = this.game; this.phase = 'hello'; g.restore = g.restoreT = 1; g.applyMood(); if (this.ophelia) this.ophelia.root.visible = true;
    g.ui.toast('Every weather is home. Say hello to your friends — walk up and press F (or tap Use).', 7000); this.showCreditsPill(true);
  }
  showCreditsPill(on) {
    let b = document.getElementById('epiCredits');
    if (!on) { if (b && b === document.activeElement) b.blur(); b?.remove(); return; }
    if (!b) { b = document.createElement('button'); b.id = 'epiCredits'; b.className = 'pill'; b.type = 'button'; b.innerHTML = 'Credits <b aria-hidden="true">▸</b>'; b.setAttribute('aria-label', 'Skip ahead to the final scene and credits'); document.body.appendChild(b);
      b.addEventListener('click', (e) => { e.stopPropagation(); if (this.game.state !== 'play' || this.game.ui.dlg.active) return; this.finale(); }); b.addEventListener('pointerdown', (e) => e.stopPropagation()); }
  }
  /** Ophelia & Fen's last scene: Drizzle shares a teacup-sized cloud for Hushholm */
  finale() {
    if (this.phase !== 'hello') return; const g = this.game; this.phase = 'final'; this.showCreditsPill(false);
    const p = g.player.pos, d = new THREE.Vector3().subVectors(g.camera.position, p).setY(0); if (d.lengthSq() < 1e-4) d.set(0, 0, 1); d.normalize();
    if (this.ophelia) { const x = p.x + d.x * 2.2 - d.z * 1.2, z = p.z + d.z * 2.2 + d.x * 1.2, gy = g.terrain.groundAt(x, z, p.y + 3)?.y; if (gy !== undefined && Math.abs(gy - p.y) < 2.5) this.ophelia.place(x, z, gy); this.ophelia.route = []; }
    let spawned = false; const guard = this.later(() => this.credits(), 180000);
    this.lineWatch = () => { if (!spawned && g.ui.dlg.active && g.ui.dlg.i >= 2 && g.ui.dlg.lines === this.finalLines) { spawned = true; this.spawnCloudlet(); } };
    this.finalLines = EPI_FINAL.map((l) => ({ ...l }));
    g.dialogue(this.finalLines, { onEnd: () => { clearTimeout(guard); this.lineWatch = null; if (!spawned) this.spawnCloudlet(); this.credits(); } });
  }
  spawnCloudlet() {
    const g = this.game; if (this.cloudlet || !this.ophelia) return; const m = std({ color: 0xc8d4e8, roughness: 0.95 }), geo = softSphere(0.16, 10, 8), c = new THREE.Group();
    for (const [x, y, s] of [[0, 0, 1], [0.16, -0.03, 0.75], [-0.16, -0.04, 0.8], [0.05, 0.1, 0.7]]) { const s1 = new THREE.Mesh(geo, m); s1.position.set(x, y, 0); s1.scale.setScalar(s); c.add(s1); }
    c.position.copy(g.companion.pos).add(_v.set(0, 3.1, 0)); g.scene.add(c); (g.worldObjs = g.worldObjs || []).push(c); this.cloudlet = c; this.extra.push(c); this.cloudT = 0; g.weather.burst?.(c.position, 0xd8e8ff, 14, 1.6, 0.7); g.audio?.sfx?.('glint');
  }
  credits() {
    if (this.phase === 'credits' || this.phase === 'free') return; this.phase = 'credits'; const g = this.game;
    const go = () => StoryScene.play(g, CreditsScene, { onDone: () => this.freePlay() }); if (g.ui.dlg.active) this.later(go, 400); else go();
  }
  freePlay() {
    if (this.phase === 'free') return; const g = this.game; this.phase = 'free'; this.busy = false; this.showCreditsPill(false); this.lineWatch = null;
    for (const t of this.timers) clearTimeout(t); this.timers = [];
    if (!g.storyScene) { g.state = g.ui.dlg.active ? 'dialogue' : 'play'; g.player.locked = g.ui.dlg.active; g.cinematic = false; }
    g.restore = g.restoreT = 1; g.applyMood(); Progress.flag('epilogueSeen', true); g.epilogueResult = 'done';
    g.ui.toast('The End — and a beginning. Keep exploring as long as you like!', 6500);
  }
  /** per frame (called by the story director): keep the visiting friends alive, carry the little cloud to Ophelia's hood */
  tick(dt) {
    const g = this.game; if (g.world !== this.world) { if (this.world) { this.dead = true; this.showCreditsPill(false); for (const t of this.timers) clearTimeout(t); } return; }
    this.t += dt; const t = this.t;
    for (const n of this.npcs) { try { n.update(dt, g.t ?? t, g.player, g.camera.position); if (n.id === 'tock') { n.yaw += dt * 0.8; n.root.rotation.y = n.yaw; } } catch (e) { console.warn(e); } }
    if (this.snowT > 0) this.snowT -= dt;
    this.lineWatch?.();
    if (this.phase === 'hello' && this.greeted.size >= this.goal() && g.state === 'play' && !g.ui.dlg.active && !this.finalQueued) { this.finalQueued = true; this.later(() => this.finale(), 900); }
    const c = this.cloudlet; if (c && this.ophelia) { this.cloudT += dt; const tgt = this.ophelia.headWorld(1.75); c.position.lerp(tgt.add(_v.set(0, 0.15 + Math.sin(t * 2.2) * 0.06, 0)), Math.min(1, dt * (this.cloudT < 2 ? 1.6 : 6))); if (Math.random() < dt * 6) g.weather.streaks?.spawn(c.position.clone().add(_v.set((Math.random() - 0.5) * 0.3, -0.12, 0)), new THREE.Vector3(0, -6, 0), { life: 0.18, size: 0.25, color: 0x9fd6ff }); }
  }
}
export { storyWanted };
