import * as THREE from 'three';
const _c = new THREE.Vector3();
/**
 * Phone detail culling. A few times a second, meshes that would cover only a few pixels are skipped (buttons on a far-away villager,
 * pebbles on the next island). It uses render layers, never `visible`, so it cannot clash with anything the game shows or hides.
 */
export class Lite {
  constructor(scene, camera) { this.scene = scene; this.camera = camera; this.list = []; this.t = 0; this.scan = 0; this.hidden = 0; }
  collect() {
    this.list.length = 0; this.scene.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.frustumCulled || !o.geometry.attributes.position) return;
      const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const r = g.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis();
      if (!(r < 3)) { o.layers.enable(0); return; } if (r < 0.14) o.castShadow = false; this.list.push(o); // specks do not need their own shadows
    });
  }
  update(dt) {
    this.scan -= dt; if (this.scan <= 0) { this.scan = 4; this.collect(); this.t = 0; }
    this.t -= dt; if (this.t > 0) return; this.t = 0.3; const p = this.camera.position; let n = 0;
    for (const o of this.list) {
      const s = o.geometry.boundingSphere; if (!s) continue; const e = o.matrixWorld, r = s.radius * e.getMaxScaleOnAxis(), d = _c.copy(s.center).applyMatrix4(e).distanceTo(p) - r;
      const off = o.layers.mask === 0, tiny = r < d * (off ? 0.0075 : 0.0065); // a little hysteresis: nothing flickers at the threshold
      if (tiny) { if (!off) o.layers.mask = 0; n++; } else if (off) o.layers.mask = 1;
    } this.hidden = n;
  }
}
