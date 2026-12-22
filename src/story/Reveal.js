import * as THREE from 'three';
import { StoryScene } from './Scene.js';
import { REVEAL_CAPS } from './lines.js';
import { clamp, smoothstep, angleDiff } from '../core/Utils.js';

/**
 * Chapter 4 reveal (~8.6 s, skippable): the camera drifts through the open Engine Door down a hall of humming jars, then
 * finds a small figure in a patched kite-cape beside the Great Jar, who slowly turns around. Then the reveal dialogue
 * (Ophelia's motive, Fen's confession) plays as normal dialogue. Falls back to just the dialogue when scenes are skipped.
 */
const _v = new THREE.Vector3();
export class RevealScene extends StoryScene {
  constructor(game, opts) { super(game, { kind: 'reveal', label: 'The thief revealed', dur: 8.6, caps: REVEAL_CAPS, ...opts }); }
  build() {
    const w = this.game.world; this.jar = (w.jarPos || this.c).clone(); this.ophelia = w.ophelia; this.door = new THREE.Vector3(this.jar.x, this.jar.y, this.jar.z + 9);
    if (this.ophelia) { this.ophelia.root.visible = true; this.ophelia.yaw = Math.PI; this.ophelia.root.rotation.y = Math.PI; }
    // a low, hopeful hum from all the jars, then a single soft bell when she turns
    [130.81, 164.81, 196].forEach((f, i) => this.tone(f, 3.4, 0.035, 'sine', 1, i * 0.4));
  }
  step(t, dt) {
    const wr = this.ophelia; if (!wr) return;
    const turn = smoothstep(4.6, 6.2, t), yaw = Math.PI * (1 - turn); wr.yaw += angleDiff(wr.yaw, yaw) * Math.min(1, dt * 8); wr.root.rotation.y = wr.yaw;
    this.once('bell', 4.6, () => { this.tone(1046.5, 2.2, 0.04, 'sine'); this.tone(783.99, 2.2, 0.03, 'sine', 1, 0.15); try { wr.face?.set?.('worried'); } catch {} });
    this.once('sparkle', 1.0, () => this.game.weather.burst?.(this.jar.clone().add(_v.set(0, 3, 0)), 0xbfe6ff, this.mobile ? 10 : 22, 1.5, 0.9));
  }
  camera(t) {
    const J = this.jar, a = this.game.camera.aspect || 1;
    if (t < 4.4 || !this.ophelia) { const u = clamp(t / 4.4, 0, 1), k = this.rm ? 0.3 : u; const pos = this.door.clone().add(_v.set(0, 3.6 - k * 1.2, 2.5 - k * 6)); return { pos, look: J.clone().add(new THREE.Vector3(0, 2.4, 0)) }; }
    const wp = this.ophelia.pos, head = wp.clone().add(_v.set(0, 1.0, 0)); const d = a < 1 ? 3.6 : 2.8; const pos = head.clone().add(new THREE.Vector3(0.9, 0.35, d)); return { pos, look: head.clone() };
  }
}
/** play the reveal scene (if wanted) and then call `then` (which starts the dialogue) */
export function playReveal(game, then) { StoryScene.play(game, RevealScene, { onDone: then }); }
