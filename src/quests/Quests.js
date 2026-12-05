import * as THREE from 'three';
import { Progress } from '../core/Progress.js';
import { std } from '../gfx/Mat.js';
import { TAU } from '../core/Utils.js';

/**
 * Side quests: the cast ask Juno for small weather favours. Each quest spawns a few themed targets near the giver;
 * every target wants one kind of weather (rain, wind, frost, snow, sun or a lightning strike from a charged cloud).
 * State lives in Progress.data.quests = { id: 'active' | 'done' }.
 */
const W = { rain: 'Rain (2)', wind: 'Wind (3)', frost: 'Frost (5)', snow: 'snow (carry a cloud, hold Frost)', sun: 'Sun (4) via a mirror', charge: 'a charged cloud (squash it with − / Q)' };
export const QUESTS = [
  { id: 'fen-boxes', ch: 1, giver: 'fen', title: 'Fen’s Window Boxes', kind: 'rain', n: 3, art: 'box',
    intro: [{ who: 'fen', text: 'Before you save the world… my window boxes are bone dry. Three of them. I planted them in a fit of optimism.' }, { who: 'juno', text: 'Rain on them? Easy!' }, { who: 'fen', text: 'Gently. They are sensitive. Like me.' }],
    wait: 'My poor window boxes. {left} still thirsty.', done: [{ who: 'fen', text: 'They’re… sprouting. Hm. I may have to admit to a feeling.' }] },
  { id: 'granny-pie', ch: 2, giver: 'granny', title: 'Granny’s Hot Pie', kind: 'frost', n: 1, art: 'pie',
    intro: [{ who: 'granny', text: 'Oh, dearie! My pie for the Rain Festival is far too hot, and the judges arrive any minute.' }, { who: 'granny', text: 'A wee puff of frost would cool it nicely. Not too much now!' }],
    wait: 'Still steaming like a kettle, my pie is.', done: [{ who: 'granny', text: 'Perfect! Cool on top, warm in the middle. You’ll get the first slice, dearie.' }] },
  { id: 'pib-bunting', ch: 2, giver: 'pib', title: 'Festival Kites', kind: 'wind', n: 3, art: 'kite',
    intro: [{ who: 'pib', text: 'Ahem! As mayor, I declare the festival kites… stuck. On the ground. Without wind.' }, { who: 'pib', text: 'Three kites, young lady. Give each a good gust and up they go!' }],
    wait: 'The kites remain grounded. {left} to go. The people are watching.', done: [{ who: 'pib', text: 'Magnificent! I shall mention you in my speech. Briefly. It’s a long speech.' }] },
  { id: 'tock-gears', ch: 2, giver: 'tock', title: 'Tock’s Rusty Bells', kind: 'rain', n: 2, art: 'bell',
    intro: [{ who: 'tock', text: 'Tick. Tock. My two little bells have gone dusty and dull. Tick.' }, { who: 'tock', text: 'A good rinse of rain on each and they will ring true again. Tock.' }],
    wait: '{left} bell(s) still dusty. Tick-tock.', done: [{ who: 'tock', text: 'Ding! Dong! Correct to the second. Thank you, rain-girl.' }] },
  { id: 'twins-snowman', ch: 3, giver: 'bramble', alt: ['burr'], title: 'The Twins’ Snowman', kind: 'snow', n: 2, art: 'mound',
    intro: [{ who: 'bramble', text: 'We want to build the BIGGEST snowman ever!' }, { who: 'burr', text: 'But there’s no snow on our two building spots. Can your cloud snow on them?' }],
    wait: 'Still need snow on {left} spot(s)! Carry a cloud and hold Frost!', done: [{ who: 'bramble', text: 'IT’S HUGE!' }, { who: 'burr', text: 'We’re naming him Sir Chilly Wobbles the Third.' }] },
  { id: 'flicker-samples', ch: 3, giver: 'flicker', title: 'Flicker’s Ice Samples', kind: 'frost', n: 3, art: 'vial',
    intro: [{ who: 'flicker', text: 'Fascinating! I require three frozen samples for my study of frost crystals.' }, { who: 'flicker', text: 'Breathe a little Frost into each specimen vial. For science!' }],
    wait: '{left} vial(s) remain unfrozen. Science waits for no one!', done: [{ who: 'flicker', text: 'Hexagonal! Every one of them! I shall name a crystal after you.' }] },
  { id: 'granny-spring', ch: 3, giver: 'granny', title: 'Granny’s Bird Bath', kind: 'rain', n: 1, art: 'bath',
    intro: [{ who: 'granny', text: 'The snowbirds have nothing to drink, poor dears — their bath is empty.' }, { who: 'granny', text: 'Could you fill it with a little rain before it all turns to ice?' }],
    wait: 'The bird bath is still empty, dearie.', done: [{ who: 'granny', text: 'Listen to them chirp! That’s the happiest sound in the whole forest.' }] },
  { id: 'gus-fans', ch: 4, giver: 'gus', title: 'Old Gus’s Fans', kind: 'wind', n: 3, art: 'fan',
    intro: [{ who: 'gus', text: 'Hrrmph. My three cooling fans have jammed. Thirty years they’ve spun.' }, { who: 'gus', text: 'A proper gust on each will free ’em. Mind the blades.' }],
    wait: '{left} fan(s) still jammed. Hrrmph.', done: [{ who: 'gus', text: 'Listen to that whirr. Best sound in the Works. Don’t tell anyone I smiled.' }] },
  { id: 'flicker-lamps', ch: 4, giver: 'flicker', title: 'Flicker’s Storm Lamps', kind: 'charge', n: 2, art: 'lamp',
    intro: [{ who: 'flicker', text: 'My storm lamps run on pure lightning! Two of them are dark.' }, { who: 'flicker', text: 'Squash a cloud until it crackles, then park it over a lamp. Zap!' }],
    wait: '{left} lamp(s) still dark. More lightning, please!', done: [{ who: 'flicker', text: 'Brilliant — literally! Look at them glow.' }] },
  { id: 'tock-oil', ch: 4, giver: 'tock', title: 'Tock’s Frozen Gears', kind: 'sun', n: 1, art: 'gear',
    intro: [{ who: 'tock', text: 'Tick… tock… my spare gear has iced over. It will not turn. Tick.' }, { who: 'tock', text: 'A beam of sunshine from the mirror would thaw it, I think. Tock.' }],
    wait: 'The gear is still frozen. Tick.', done: [{ who: 'tock', text: 'Turning! Tick-tock, tick-tock. Music to my springs.' }] },
];
export const QUEST_BY_ID = Object.fromEntries(QUESTS.map((q) => [q.id, q]));
const COL = { rain: 0x7fc8ff, wind: 0xc9f0e0, frost: 0xaee4ff, snow: 0xffffff, sun: 0xffd24a, charge: 0xfff06a };

class QTarget {
  constructor(game, q, pos) {
    this.game = game; this.q = q; this.kind = q.kind; this.pos = pos.clone().add(new THREE.Vector3(0, 0.7, 0)); this.radius = 1.0; this.p = 0; this.done = false;
    const g = this.g = new THREE.Group(); g.position.copy(pos); game.scene.add(g); const col = COL[q.kind], m = (c, o = {}) => std({ color: c, roughness: 0.6, ...o });
    const add = (geo, mat, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
    this.parts = {};
    switch (q.art) {
      case 'box': add(new THREE.BoxGeometry(1.2, 0.4, 0.5), m(0x9a6a4a), 0, 0.2); this.parts.sprout = add(new THREE.SphereGeometry(0.22, 10, 8), m(0x6ab05a), 0, 0.45); break;
      case 'pie': add(new THREE.CylinderGeometry(0.6, 0.7, 0.7, 12), m(0x9a6a4a), 0, 0.35); this.parts.pie = add(new THREE.CylinderGeometry(0.45, 0.4, 0.18, 16), m(0xd89a4a, { emissive: 0xff5a20, emissiveIntensity: 0.6 }), 0, 0.8); break;
      case 'kite': add(new THREE.CylinderGeometry(0.03, 0.03, 0.6, 5), m(0x7a5a42), 0, 0.3); this.parts.kite = add(new THREE.OctahedronGeometry(0.35, 0), m([0xff8aa0, 0xffd24a, 0x7fc8ff][(Math.random() * 3) | 0]), 0, 0.5); this.parts.kite.scale.set(1, 1.3, 0.15); break;
      case 'bell': add(new THREE.CylinderGeometry(0.05, 0.05, 1.4, 6), m(0x7a5a42), 0, 0.7); this.parts.bell = add(new THREE.ConeGeometry(0.35, 0.5, 14, 1, true), m(0x8a7a5a, { metalness: 0.4, side: THREE.DoubleSide }), 0, 1.35); break;
      case 'mound': this.parts.mound = add(new THREE.SphereGeometry(0.8, 14, 10, 0, TAU, 0, Math.PI / 2), m(0xf4f8ff)); this.parts.mound.scale.setScalar(0.05); add(new THREE.TorusGeometry(0.9, 0.05, 6, 24), m(0x8ab0d8)).rotation.x = Math.PI / 2; break;
      case 'vial': add(new THREE.CylinderGeometry(0.25, 0.3, 0.3, 10), m(0x6a5a8a), 0, 0.15); this.parts.vial = add(new THREE.CylinderGeometry(0.16, 0.16, 0.6, 12), new THREE.MeshStandardMaterial({ color: 0x9ad8ff, transparent: true, opacity: 0.55, roughness: 0.1 }), 0, 0.6); break;
      case 'bath': add(new THREE.CylinderGeometry(0.15, 0.2, 0.7, 8), m(0xa59cae), 0, 0.35); add(new THREE.CylinderGeometry(0.75, 0.55, 0.25, 16), m(0xa59cae), 0, 0.8); this.parts.water = add(new THREE.CylinderGeometry(0.62, 0.62, 0.05, 16), m(0x7fc8ff, { emissive: 0x3a90c0, emissiveIntensity: 0.3 }), 0, 0.8); this.parts.water.scale.y = 0.01; break;
      case 'fan': add(new THREE.BoxGeometry(1.1, 1.1, 0.25), m(0x6a6a78, { metalness: 0.3 }), 0, 0.9); this.parts.fan = new THREE.Group(); this.parts.fan.position.set(0, 0.9, 0.16); g.add(this.parts.fan); for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.45, 0.04), m(0xd8c8a0)); b.position.y = 0.22; const piv = new THREE.Group(); piv.rotation.z = (i / 3) * TAU; piv.add(b); this.parts.fan.add(piv); } break;
      case 'lamp': add(new THREE.CylinderGeometry(0.07, 0.1, 2.2, 8), m(0x3a3a48, { metalness: 0.5 }), 0, 1.1); this.parts.bulb = add(new THREE.SphereGeometry(0.28, 14, 10), new THREE.MeshStandardMaterial({ color: 0x8890a0, emissive: 0x000000, roughness: 0.3 }), 0, 2.35); this.pos.y = pos.y + 2.4; break;
      case 'gear': add(new THREE.CylinderGeometry(0.09, 0.12, 2.3, 8), m(0x5a4a3a), 0, 1.15); this.parts.gear = add(new THREE.TorusGeometry(0.5, 0.16, 8, 12), m(0x9a8a6a, { metalness: 0.5 }), 0, 2.55); this.parts.ice = add(new THREE.IcosahedronGeometry(0.75, 1), new THREE.MeshStandardMaterial({ color: 0xcfeaff, transparent: true, opacity: 0.6, roughness: 0.1 }), 0, 2.55); this.pos.y = pos.y + 2.55; /* up on a post, at the height a mirror's sunbeam travels */ break;
    }
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.05, 6, 32), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.7 })); this.ring.rotation.x = Math.PI / 2; this.ring.position.y = 0.06; g.add(this.ring);
    this.reg = { pos: this.pos, radius: this.radius, weather: (dt, w) => this.weather(dt, w) }; game.weather.register(this.reg);
  }
  weather(dt, w) { if (this.done || this.kind === 'charge') return; const gust = w.wind.clone().sub(w.breeze).length();
    const hit = { rain: w.rain > 0.25, wind: gust > 3, frost: w.frost > 0.2, snow: (w.snow || 0) > 0.2, sun: w.sun > 0.3 }[this.kind]; this.p = Math.max(0, Math.min(1, this.p + (hit ? dt / 1.8 : -dt * 0.08))); }
  update(dt, t) {
    if (this.kind === 'charge' && !this.done) for (const c of this.game.weather.clouds) { if ((c.charge || 0) < 0.85) continue; if (Math.hypot(c.pos.x - this.pos.x, c.pos.z - this.pos.z) < 3 && c.pos.y > this.pos.y - 1) { this.game.weather.bolt(c.pos.clone().add(new THREE.Vector3(0, -0.5, 0)), this.pos.clone(), 0xfff6b0); c.charge = 0; this.p = 1; this.game.audio.sfx('pop'); this.game.shake(0.3); } }
    const p = this.p, P = this.parts; this.ring.visible = !this.done; this.ring.scale.setScalar(0.6 + 0.4 * p + Math.sin(t * 4) * 0.03);
    if (P.sprout) P.sprout.scale.setScalar(0.4 + p * 1.6); if (P.pie) P.pie.material.emissiveIntensity = 0.6 * (1 - p);
    if (P.kite) { P.kite.position.y = 0.5 + p * 3 + (this.done ? Math.sin(t * 2) * 0.3 : 0); P.kite.rotation.z = Math.sin(t * 3) * 0.3 * p; }
    if (P.bell) { P.bell.material.color.setHex(p > 0.95 ? 0xe8c060 : 0x8a7a5a); if (this.done) P.bell.rotation.z = Math.sin(t * 5) * 0.25; }
    if (P.mound) P.mound.scale.setScalar(Math.max(0.05, p)); if (P.vial) P.vial.material.color.setHex(p > 0.95 ? 0xffffff : 0x9ad8ff);
    if (P.water) P.water.scale.y = Math.max(0.01, p * 3); if (P.fan) P.fan.rotation.z += dt * (p * 12 + (this.done ? 8 : 0));
    if (P.bulb) { P.bulb.material.emissive.setHex(p > 0.5 ? 0xfff0a0 : 0x000000); P.bulb.material.emissiveIntensity = p > 0.5 ? 2 : 0; }
    if (P.ice) { P.ice.scale.setScalar(Math.max(0.01, 1 - p)); if (this.done) P.gear.rotation.z += dt * 2; }
    if (!this.done && p >= 1) { this.done = true; this.game.weather.burst(this.pos.clone().add(new THREE.Vector3(0, 0.5, 0)), COL[this.kind], 18, 3, 1.1); this.game.audio.sfx('glint'); this.onDone?.(); }
  }
  dispose() { this.game.weather.unregister(this.reg); this.game.scene.remove(this.g); this.g.traverse((o) => { o.geometry?.dispose(); [].concat(o.material || []).forEach((m) => m.dispose?.()); }); }
}

export class Quests {
  constructor(game) { this.game = game; this.targets = []; this.markers = new Map(); this.trackEl = null; }
  get data() { return (Progress.data.quests ??= {}); }
  state(id) { return this.data[id] || null; }
  forChapter(n) { return QUESTS.filter((q) => q.ch === n); }
  giverObj(q) { const g = this.game; return q.giver === 'fen' ? g.companion : (g.world.npcs || []).find((n) => n.id === q.giver); }
  /** chapter load: rebuild markers + targets for active quests */
  setup() {
    this.clear(); const g = this.game;
    for (const q of this.forChapter(g.chapterNo)) { const giver = this.giverObj(q); if (!giver) continue;
      const mk = new THREE.Group(); const mat = std({ color: 0xffd24a, emissive: 0xffb020, emissiveIntensity: 0.9, roughness: 0.4 });
      const bar = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.32, 4, 8), mat); bar.position.y = 0.22; const dot = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), mat); dot.position.y = -0.12; mk.add(bar, dot);
      const q2 = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.07, 6, 16, Math.PI * 1.4), mat); q2.rotation.z = -0.9; q2.position.y = 0.3; mk.add(q2); mk.userData = { bar, dot, q2 }; g.scene.add(mk); this.markers.set(q.id, { mk, giver });
      if (this.state(q.id) === 'active') this.spawn(q); }
    this.track();
  }
  clear() { for (const t of this.targets) t.dispose(); this.targets = []; for (const { mk } of this.markers.values()) { this.game.scene.remove(mk); mk.traverse((o) => o.geometry?.dispose()); } this.markers.clear(); }
  spawn(q) {
    const g = this.game, giver = this.giverObj(q), T = g.terrain, got = []; let c = giver.home || giver.pos;
    if (q.kind === 'sun' && g.world.mirrors?.length) c = (g.world.mirror || g.world.mirrors[0]).pos; /* the chapter's own mirror (not one on a locked challenge island) */ /* sunlight only comes from a mirror: put the target within its reach */ let seed = q.id.length * 7.3;
    for (let tries = 0; tries < 400 && got.length < q.n; tries++) { seed += 1.618; const a = (seed * 2.399) % TAU, d = 4 + ((seed * 3.7) % 7), x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d, y = T.topAt(x, z);
      if (!(y > -50) || Math.abs(y - c.y) > 2.5) continue; if ([0, 1, 2, 3, 4, 5].some((k) => !(Math.abs(T.topAt(x + Math.cos(k * 1.047) * 3.5, z + Math.sin(k * 1.047) * 3.5) - y) < 1.5))) continue; /* solid, level ground all around: never at the island edge */ if (T.colliders.some((cc) => cc.enabled !== false && Math.hypot(cc.x - x, cc.z - z) < cc.r + 1.3)) continue; if (got.some((p) => Math.hypot(p.x - x, p.z - z) < 3)) continue;
      if ((g.world.npcs || []).some((n) => Math.hypot(n.pos.x - x, n.pos.z - z) < 2)) continue; got.push(new THREE.Vector3(x, y, z)); }
    for (const p of got) { const t = new QTarget(g, q, p); t.onDone = () => this.track(); this.targets.push(t); }
  }
  left(q) { return this.targets.filter((t) => t.q === q && !t.done).length; }
  available(who) { return !!this.forChapter(this.game.chapterNo).find((q) => (q.giver === who || q.alt?.includes(who)) && this.state(q.id) !== 'done'); }
  /** talk to an NPC / Fen: returns true if a quest conversation happened */
  talk(who) {
    const g = this.game, q = this.forChapter(g.chapterNo).find((q) => (q.giver === who || q.alt?.includes(who)) && this.state(q.id) !== 'done'); if (!q) return false; const st = this.state(q.id);
    if (!st) { g.dialogue(q.intro, { shot: true, onEnd: () => { this.data[q.id] = 'active'; Progress.save(); this.spawn(q); this.track(); g.ui.toast(`New side quest: ${q.title} — use ${W[q.kind]}.`, 6000); g.audio.sfx('tool'); } }); return true; }
    const left = this.left(q); if (left > 0) { g.dialogue([{ who: q.giver, text: q.wait.replace('{left}', left) + ` (${W[q.kind]})` }], { shot: false }); return true; }
    g.dialogue(q.done, { shot: true, onEnd: () => this.complete(q) }); return true;
  }
  complete(q) { const g = this.game; this.data[q.id] = 'done'; Progress.save(); for (const t of this.targets.filter((t) => t.q === q)) { t.dispose(); } this.targets = this.targets.filter((t) => t.q !== q);
    g.audio.sfx('finale'); g.ui.toast(`Side quest complete: ${q.title}! (${this.count()} / ${QUESTS.length})`, 6000); g.weather.burst(g.player.pos.clone().add(new THREE.Vector3(0, 2, 0)), 0xffd24a, 40, 5, 1.3); this.track(); }
  count() { return QUESTS.filter((q) => this.state(q.id) === 'done').length; }
  /** HUD tracker line under the objective */
  track() { const el = (this.trackEl ??= (() => { const d = document.createElement('div'); d.id = 'questTrack'; document.getElementById('obj')?.appendChild(d); return d; })()); if (!el.isConnected) document.getElementById('obj')?.appendChild(el);
    const act = this.forChapter(this.game.chapterNo).filter((q) => this.state(q.id) === 'active'); el.innerHTML = act.map((q) => { const l = this.left(q); return `<span>★ ${q.title}: ${l ? `${q.n - l}/${q.n}` : 'return to ' + (q.giver === 'fen' ? 'Fen' : this.giverObj(q)?.name?.split(' ').slice(-1)[0] || q.giver)}</span>`; }).join(''); }
  update(dt, t) {
    for (const tg of this.targets) tg.update(dt, t);
    for (const [id, { mk, giver }] of this.markers) { const st = this.state(id), q = QUEST_BY_ID[id], ready = st === 'active' && this.left(q) === 0; mk.visible = st !== 'done' && (st !== 'active' || ready) && !!giver;
      if (!mk.visible) continue; const h = giver === this.game.companion ? 3.2 : 2.3 * (giver.k || 1) + 0.6; mk.position.set(giver.pos.x, giver.pos.y + h + Math.sin(t * 3) * 0.1, giver.pos.z); mk.rotation.y += dt * 1.5;
      mk.userData.bar.visible = mk.userData.dot.visible = !ready; mk.userData.q2.visible = ready; }
  }
  /** pause menu list */
  html() { return [1, 2, 3, 4].map((n) => `<div class="qch"><b>Chapter ${n}</b>${this.forChapter(n).map((q) => { const s = this.state(q.id); return `<div class="qrow ${s || 'new'}">${s === 'done' ? '✔' : s === 'active' ? '★' : '·'} ${s ? q.title : '???'} <small>${s === 'done' ? 'done' : s === 'active' ? 'in progress — ' + W[q.kind] : 'talk to everyone in chapter ' + n}</small></div>`; }).join('')}</div>`).join(''); }
}
