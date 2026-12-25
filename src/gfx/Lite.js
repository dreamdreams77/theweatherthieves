import * as THREE from 'three';
const _c = new THREE.Vector3();
/** Phones: replace three's 17-sample shadow filter with 4 samples on a small rotated square (still soft at the edges). Call before any material compiles. */
export function liteShadows(renderer) {
  renderer.shadowMap.type = THREE.PCFShadowMap; const C = THREE.ShaderChunk, k = 'shadowmap_pars_fragment', s = C[k], a = s.indexOf('#if defined( SHADOWMAP_TYPE_PCF )'), b = s.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )', a); if (a < 0 || b < 0) return;
  C[k] = s.slice(0, a) + `#if defined( SHADOWMAP_TYPE_PCF )
			vec2 lt = shadowRadius * 0.9 / shadowMapSize;
			shadow = ( texture2DCompare( shadowMap, shadowCoord.xy + lt * vec2( 0.9, 0.4 ), shadowCoord.z ) + texture2DCompare( shadowMap, shadowCoord.xy + lt * vec2( -0.4, 0.9 ), shadowCoord.z )
				+ texture2DCompare( shadowMap, shadowCoord.xy + lt * vec2( -0.9, -0.4 ), shadowCoord.z ) + texture2DCompare( shadowMap, shadowCoord.xy + lt * vec2( 0.4, -0.9 ), shadowCoord.z ) ) * 0.25;
		` + s.slice(b);
}
/**
 * Phone detail culling. A few times a second, meshes that would cover only a few pixels are skipped (buttons on a far-away villager,
 * pebbles on the next island). It uses render layers, never `visible`, so it cannot clash with anything the game shows or hides.
 */
export class Lite {
  constructor(scene, camera) { this.scene = scene; this.camera = camera; this.list = []; this.t = 0; this.scan = 0; this.hidden = 0; }
  collect() {
    this.list.length = 0; const env = this.env; this.scene.traverse((o) => {
      if (env && o.isMesh) for (const m of [].concat(o.material)) if (m.isMeshStandardMaterial && !m.envMap && m.metalness > 0.25) { m.envMap = env; m.envMapIntensity = 0.45; m.needsUpdate = true; } // only shiny things pay for reflections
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
