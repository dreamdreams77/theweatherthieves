import * as THREE from 'three';
import { StoryScene } from './Scene.js';
import { END_BEATS } from './lines.js';
import { kiteRider, flutter, noteJar, capeScrap, twig, footprints } from './props.js';
import { clamp, smoothstep } from '../core/Utils.js';

/**
 * Short end-of-chapter beats (chapters 1-3), played between the finale dialogue and the end card. Each one builds toward the
 * chapter 4 reveal without naming the thief: a kite-rider watching from afar (1), a note in a jar signed "W." (2), and small
 * footprints ending at a scrap of patched kite-cape that Fen recognises (3). All use the shared StoryScene machinery.
 */
const UP = new THREE.Vector3(0, 1, 0), _v = new THREE.Vector3();
const easeIn = (u) => u * u * u;

class EndBeat extends StoryScene {
  /** common setup: anchor on Juno, a "look out there" direction, Fen beside her, both facing out */
  setup() {
    const g = this.game; this.d = this.awayDir(); this.side = new THREE.Vector3(this.d.z, 0, -this.d.x); this.yaw = Math.atan2(this.d.x, this.d.z);
    this.c.y = this.ground(this.c.x, this.c.z, this.c.y + 1);
    this.placeFen(this.side.clone().multiplyScalar(1.7).addScaledVector(this.d, -0.4)); this.faceFen(this.yaw);
    g.player.facing = this.yaw; this.at = (fwd, right, up) => this.c.clone().addScaledVector(this.d, fwd).addScaledVector(this.side, right).add(_v.set(0, up, 0));
    this.mid = () => g.player.pos.clone().lerp(g.companion.pos, 0.45).add(_v.set(0, 1.45, 0));
  }
  /** a two-shot of Juno and Fen from in front (they look past the camera, out to where the kite was) */
  twoShot(t0, t) { const u = clamp((t - t0) / 6, 0, 1), m = this.mid(); return this.frame(m, this.d.x + this.side.x * 0.25, 0.12, this.d.z + this.side.z * 0.25, 2.6 * ((this.game.camera.aspect || 1) < 1 ? 1.25 : 1), 1.6, this.rm ? 0 : 0.08 * u); }
  /** over Juno's shoulder toward a far point */
  overShoulder(target) { const pos = this.c.clone().addScaledVector(this.d, -3.6).addScaledVector(this.side, -1.3).add(_v.set(0, 2.3, 0)); pos.y = Math.max(pos.y, this.ground(pos.x, pos.z) + 0.6); return { pos, look: target.clone() }; }
  teardown() { const w = this.game.weather; for (const pool of [w.flakes, w.streaks]) for (const p of pool?.P || []) if (p.life > 0) p.life = 0.001; }
}

/** Chapter 1: someone small, on a patched kite, watched the jar open — and glides away when Fen turns */
export class EndBeat1 extends EndBeat {
  constructor(game, opts) { const B = END_BEATS[1]; super(game, { kind: 'end1', label: 'Chapter 1 ending scene', dur: 17.2, caps: B.caps, title: B.title, ...opts }); }
  build() {
    this.setup(); this.kite = this.add(kiteRider(this)); this.K0 = this.at(30, 9, 9); this.kite.position.copy(this.K0); this.kite.scale.setScalar(1.3);
    this.kite.lookAt(this.c.clone().add(_v.set(0, 9, 0)));
    this.exitV = this.side.clone().multiplyScalar(0.8).addScaledVector(this.d, 0.6).add(_v.set(0, 0.45, 0)).normalize();
    [392, 466.16, 523.25].forEach((f, i) => this.tone(f, 2.2, 0.04, 'triangle', 1, 0.3 + i * 0.5));
  }
  step(t, dt) {
    const g = this.game, k = this.kite; flutter(k, t, this.rm ? 0.4 : 1);
    const u = easeIn(clamp((t - 9.6) / 4, 0, 1)); k.position.copy(this.K0).addScaledVector(this.exitV, u * 45); k.position.y += Math.sin(t * 1.1) * 0.25; k.visible = u < 0.98;
    this.once('look', 8.4, () => { g.companion.react?.('surprised', 'startle'); this.tone(311.13, 1.4, 0.05, 'sine'); });
    this.once('away', 9.6, () => this.noise(1.2, 0.06, 900, 'bandpass'));
    this.once('juno', 11.4, () => { g.player.juno?.play?.('shrug'); g.player.setExpr?.('surprised', 2); });
    this.once('fen', 13.6, () => { g.companion.react?.('gloom', 'sigh'); });
  }
  camera(t) {
    if (t < 4.2) { const u = t / 4.2; return this.frame(this.kite.position.clone().add(_v.set(0, -0.5, 0)), -this.d.x + this.side.x * 0.5, 0.1, -this.d.z + this.side.z * 0.5, 2.4, 2.2, this.rm ? 0 : 0.12 * u); }
    if (t < 8.2) return this.overShoulder(this.kite.position);
    return this.twoShot(8.2, t);
  }
}

/** Chapter 2: a little jar on the fountain's rim, holding a polite note signed "W." */
export class EndBeat2 extends EndBeat {
  constructor(game, opts) { const B = END_BEATS[2]; super(game, { kind: 'end2', label: 'Chapter 2 ending scene', dur: 16.6, caps: B.caps, title: B.title, ...opts }); }
  build() {
    this.setup(); const jp = this.at(1.9, -0.3, 0); jp.y = this.ground(jp.x, jp.z, this.c.y + 1); this.jp = jp;
    this.jar = this.add(noteJar(this)); this.jar.position.copy(jp); this.jar.rotation.y = this.yaw;
    this.kite = this.add(kiteRider(this)); this.K0 = this.at(40, -24, 16); this.kite.scale.setScalar(1.4); this.kite.position.copy(this.K0); this.kite.lookAt(this.c);
    this.notePos = jp.clone().add(_v.set(0, 0.25, 0));
    this.tone(659.25, 1.6, 0.04, 'sine', 1, 0.3);
  }
  step(t, dt) {
    const g = this.game, w = g.weather, J = this.jar.userData;
    // soft rain keeps falling around the jar
    this.emit('rain', 26, dt, () => { _v.set(this.jp.x + (Math.random() - 0.5) * 8, this.jp.y + 6, this.jp.z + (Math.random() - 0.5) * 8); w.streaks?.spawn(_v, new THREE.Vector3(0.3, -12, 0), { life: 0.5, size: 0.45, color: 0x9fd6ff }); });
    // the cork pops, the note floats up and unrolls
    this.once('cork', 3.8, () => { this.tone(720, 0.14, 0.1, 'sine', 0.4); w.burst?.(this.jp.clone().add(_v.set(0, 0.7, 0)), 0xf4e8c8, this.mobile ? 6 : 12, 1.4, 0.6); });
    const cu = smoothstep(3.8, 4.6, t); J.cork.position.y = 0.48 + cu * 0.5; J.cork.position.x = cu * 0.35; J.cork.rotation.z = cu * 2;
    const nu = smoothstep(4.0, 5.2, t); J.note.position.y = 0.2 + nu * 0.75; J.note.rotation.z = 0.35 * (1 - nu) + Math.PI / 2 * nu; J.note.scale.set(1, 1 + nu * 0.4, 1 + nu * 2.2);
    if (t > 5.2) J.note.position.y += Math.sin(t * 2) * 0.02;
    // the kite crosses high in the background, the whole time, almost unnoticed
    const k = this.kite; flutter(k, t, this.rm ? 0.4 : 1); k.position.copy(this.K0).addScaledVector(this.side, t * 3.2); k.position.y += Math.sin(t * 0.9) * 0.4;
    this.once('juno', 4.1, () => { g.player.juno?.play?.('point'); g.player.setExpr?.('surprised', 3); });
    this.once('fen', 9.2, () => g.companion.react?.('sad', 'sigh'));
    this.once('jq', 12.8, () => g.player.setExpr?.('worried', 3));
  }
  camera(t) {
    const J = this.jp.clone().add(_v.set(0, 0.45, 0));
    if (t < 3.8) { const u = t / 3.8; return this.frame(J, -this.d.x + this.side.x * 0.6, 0.35, -this.d.z + this.side.z * 0.6, 0.9, 0.7, this.rm ? 0 : 0.15 * u); }
    if (t < 9.2) return this.frame(this.jar.userData.note.getWorldPosition(new THREE.Vector3()), -this.d.x, 0.15, -this.d.z, 0.75, 0.55);
    return this.twoShot(9.2, t);
  }
}

/** Chapter 3: small footprints in the snow lead to a scrap of kite-cape on a twig; Fen knows the stitching */
export class EndBeat3 extends EndBeat {
  constructor(game, opts) { const B = END_BEATS[3]; super(game, { kind: 'end3', label: 'Chapter 3 ending scene', dur: 15.2, caps: B.caps, title: B.title, ...opts }); }
  build() {
    this.setup(); const a = this.at(1.4, -1.2, 0), b = this.at(6.5, -2.6, 0); this.tw = b.clone(); this.tw.y = this.ground(b.x, b.z, this.c.y + 1);
    this.add(footprints(this, a, b, (x, z) => this.ground(x, z, this.c.y + 1), this.mobile ? 8 : 12));
    this.twig = this.add(twig(this)); this.twig.position.copy(this.tw);
    this.scrap = this.add(capeScrap(this)); this.scrapBase = this.tw.clone().add(_v.set(0.1, 1.0, 0)); this.scrap.position.copy(this.scrapBase); this.scrap.rotation.y = this.yaw + Math.PI;
    this.kite = this.add(kiteRider(this)); this.K0 = this.at(46, 10, 14); this.kite.scale.setScalar(1.4); this.kite.position.copy(this.K0); this.kite.lookAt(this.c); this.kite.visible = false;
    [523.25, 493.88, 440].forEach((f, i) => this.tone(f, 1.8, 0.035, 'sine', 1, 0.4 + i * 0.6));
  }
  step(t, dt) {
    const g = this.game, w = g.weather;
    this.emit('snow', 30, dt, () => { _v.set(this.tw.x + (Math.random() - 0.5) * 14, this.tw.y + 7, this.tw.z + (Math.random() - 0.5) * 14); w.flakes?.spawn(_v, new THREE.Vector3((Math.random() - 0.5) * 0.4, -1.4, 0), { life: 5, size: 1.2, color: 0xffffff }); });
    this.scrap.rotation.x = Math.sin(t * 3.1) * (this.rm ? 0.08 : 0.25); this.scrap.rotation.z = Math.sin(t * 2.3 + 1) * (this.rm ? 0.05 : 0.15);
    // Fen walks to the scrap and holds it up (the scrap lifts to Fen's hands)
    const lift = smoothstep(4.0, 5.4, t); if (lift > 0) { const fp = g.companion.pos.clone().add(_v.set(0, 1.5, 0)).addScaledVector(this.d, 0.55); this.scrap.position.lerpVectors(this.scrapBase, fp, lift); }
    this.once('fen', 4.0, () => g.companion.react?.('sad', 'nod'));
    this.once('juno', 8.0, () => g.player.setExpr?.('worried', 3));
    this.once('kite', 11.0, () => { this.kite.visible = true; this.tone(311.13, 2, 0.04, 'triangle'); });
    if (this.kite.visible) { flutter(this.kite, t, this.rm ? 0.4 : 1); this.kite.position.copy(this.K0).addScaledVector(this.side, (t - 11) * 4).add(_v.set(0, (t - 11) * 1.2, 0)); }
  }
  camera(t) {
    if (t < 4.0) { const u = t / 4; const look = this.at(1.4 + u * 4.5, -1.2 - u * 1.3, 0.4); look.y = this.ground(look.x, look.z, this.c.y + 1) + 0.4; return this.frame(look, -this.side.x * 0.8 - this.d.x * 0.3, 0.55, -this.side.z * 0.8 - this.d.z * 0.3, 1.8, 1.2); }
    if (t < 8.0) return this.frame(this.scrap.position.clone(), -this.d.x + this.side.x * 0.3, 0.1, -this.d.z + this.side.z * 0.3, 0.9, 0.7, this.rm ? 0 : 0.1 * smoothstep(4, 8, t));
    return this.twoShot(8.0, t);
  }
}

export const END_SCENES = { 1: EndBeat1, 2: EndBeat2, 3: EndBeat3 };
