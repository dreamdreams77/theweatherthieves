import * as THREE from 'three';
import { Parts, mesh, vcMat } from './Build.js';
import { std } from '../gfx/Mat.js';
import { TAU } from '../core/Utils.js';

/** Compact clay props for the weather-combination puzzles and the challenge islands (each one = a handful of draw calls). */
export const WCOL = { rain: 0x7fc8ff, sun: 0xffd873, gust: 0xc9f0e0, frost: 0xaee4ff, snow: 0xffffff, fog: 0xd8d0f0, charge: 0xffe14a };
const orbGeo = new THREE.IcosahedronGeometry(0.22, 1);

/** a little stone lock-pillar; the floating orbs show which weathers it wants together */
export function totem(parts) {
  const g = new THREE.Group(), p = new Parts();
  p.add(new THREE.CylinderGeometry(0.75, 0.9, 0.4, 10), 0x9a94a6, { p: [0, 0.2, 0], jitter: 0.12 });
  p.add(new THREE.CylinderGeometry(0.32, 0.45, 1.5, 8), 0xb3aabb, { p: [0, 1.15, 0], jitter: 0.12 });
  p.add(new THREE.CylinderGeometry(0.58, 0.4, 0.25, 8), 0x9a94a6, { p: [0, 1.95, 0], jitter: 0.1 });
  g.add(mesh(p.merge(), vcMat({ roughness: 0.9, flatShading: true })));
  const icon = new THREE.Group(); icon.position.y = 2.55; g.add(icon); const mats = [];
  parts.forEach((k, i) => { const m = new THREE.MeshStandardMaterial({ color: WCOL[k] ?? 0xffffff, emissive: WCOL[k] ?? 0xffffff, emissiveIntensity: 0.25, roughness: 0.4 }); const o = new THREE.Mesh(orbGeo, m); o.position.x = (i - (parts.length - 1) / 2) * 0.55; icon.add(o); mats.push(m); });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.06, 6, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.45; g.add(ring);
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 12, 6, 1, true), new THREE.MeshBasicMaterial({ color: WCOL[parts[0]] ?? 0xffffff, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false })); beacon.position.y = 8; g.add(beacon);
  return { group: g, icon, ring, beacon, mats };
}
/** the reward chest at the heart of a challenge island */
export function chest() {
  const g = new THREE.Group(), p = new Parts();
  p.add(new THREE.BoxGeometry(1.3, 0.75, 0.85), 0x8a5a3a, { p: [0, 0.38, 0], jitter: 0.1 }); p.add(new THREE.BoxGeometry(1.36, 0.1, 0.9), 0xd9b25a, { p: [0, 0.7, 0] }); p.add(new THREE.BoxGeometry(0.18, 0.3, 0.06), 0xd9b25a, { p: [0, 0.55, 0.45] });
  g.add(mesh(p.merge(), vcMat({ roughness: 0.7, flatShading: true })));
  const lid = new THREE.Group(); lid.position.set(0, 0.75, -0.43); g.add(lid); const lp = new Parts();
  lp.add(new THREE.CylinderGeometry(0.43, 0.43, 1.3, 10, 1, false, 0, Math.PI), 0x9a6a46, { p: [0, 0, 0.43], r: [0, 0, Math.PI / 2] }); lid.add(mesh(lp.merge(), vcMat({ roughness: 0.7, flatShading: true })));
  return { group: g, lid };
}
/** ch1: a sky-bean in a clay pot; the stalk mesh is scaled up as it grows */
export function beanPot() {
  const g = new THREE.Group(), p = new Parts();
  p.add(new THREE.CylinderGeometry(0.75, 0.55, 0.8, 12), 0xc8704a, { p: [0, 0.4, 0], jitter: 0.1 }); p.add(new THREE.TorusGeometry(0.72, 0.1, 6, 16), 0xd8845a, { p: [0, 0.8, 0], r: [Math.PI / 2, 0, 0] }); p.add(new THREE.CylinderGeometry(0.66, 0.66, 0.08, 12), 0x5a3a2a, { p: [0, 0.76, 0] });
  g.add(mesh(p.merge(), vcMat({ roughness: 0.85 })));
  const sp = new Parts(); for (let i = 0; i < 9; i++) { const y = i * 0.62, a = i * 1.9; sp.add(new THREE.CylinderGeometry(0.09, 0.12, 0.66, 6), 0x5fae4a, { p: [Math.sin(i * 0.8) * 0.18, y + 0.33, Math.cos(i * 0.8) * 0.18], r: [Math.sin(i) * 0.2, 0, Math.cos(i) * 0.2] }); if (i > 0) sp.add(new THREE.SphereGeometry(0.28, 8, 6), 0x7ccf5a, { p: [Math.cos(a) * 0.38, y + 0.2, Math.sin(a) * 0.38], s: [1.4, 0.35, 0.9], r: [0, a, 0.3] }); }
  sp.add(new THREE.SphereGeometry(0.3, 10, 8), 0xffd873, { p: [0, 5.9, 0], s: [0.8, 1.2, 0.8] });
  const stalk = mesh(sp.merge(), vcMat({ roughness: 0.7 })); stalk.position.y = 0.78; stalk.scale.set(0.3, 0.02, 0.3); g.add(stalk);
  return { group: g, stalk };
}
/** ch2: an old bell under a frosted glass dome */
export function bellDome() {
  const g = new THREE.Group(), p = new Parts();
  p.add(new THREE.CylinderGeometry(1.1, 1.25, 0.35, 14), 0x9a94a6, { p: [0, 0.18, 0], jitter: 0.1 }); p.add(new THREE.CylinderGeometry(0.08, 0.08, 1.5, 6), 0x5a4a3a, { p: [-0.55, 1.0, 0] }); p.add(new THREE.CylinderGeometry(0.08, 0.08, 1.5, 6), 0x5a4a3a, { p: [0.55, 1.0, 0] }); p.add(new THREE.BoxGeometry(1.3, 0.1, 0.12), 0x5a4a3a, { p: [0, 1.75, 0] });
  g.add(mesh(p.merge(), vcMat({ roughness: 0.85, flatShading: true })));
  const bell = new THREE.Group(); bell.position.y = 1.7; g.add(bell); const bm = std({ color: 0xd9b25a, metalness: 0.8, roughness: 0.3 });
  const shape = [[0.05, 0], [0.18, -0.05], [0.26, -0.3], [0.3, -0.55], [0.42, -0.7], [0.001, -0.7]].map((q) => new THREE.Vector2(q[0], q[1])); bell.add(mesh(new THREE.LatheGeometry(shape, 14), bm));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.15, 20, 12, 0, TAU, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xdff2ff, transparent: true, opacity: 0.38, roughness: 0.15, emissive: 0x8ac8f0, emissiveIntensity: 0.15, depthWrite: false, side: THREE.DoubleSide })); dome.position.y = 0.35; dome.scale.y = 1.6; dome.renderOrder = 4; g.add(dome);
  return { group: g, bell, dome };
}
/** ch4: a scrap-built jukebox with a copper aerial on top */
export function jukebox() {
  const g = new THREE.Group(), p = new Parts();
  p.add(new THREE.BoxGeometry(1.5, 1.7, 0.9), 0x8a5a4a, { p: [0, 0.85, 0], jitter: 0.08 }); p.add(new THREE.CylinderGeometry(0.75, 0.75, 0.9, 14, 1, false, 0, Math.PI), 0x9a6a56, { p: [0, 1.7, 0], r: [Math.PI / 2, 0, Math.PI / 2] });
  for (const x of [-0.42, 0.42]) p.add(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 14), 0x3a2a30, { p: [x, 0.6, 0.46], r: [Math.PI / 2, 0, 0] });
  p.add(new THREE.CylinderGeometry(0.04, 0.05, 1.4, 6), 0xd08a4a, { p: [0.4, 2.8, 0] }); p.add(new THREE.TorusGeometry(0.16, 0.04, 6, 12), 0xd08a4a, { p: [0.4, 3.5, 0], r: [Math.PI / 2, 0, 0] });
  g.add(mesh(p.merge(), vcMat({ roughness: 0.6, metalness: 0.2, flatShading: true })));
  const lights = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.5, 0.05), new THREE.MeshStandardMaterial({ color: 0x40304a, emissive: 0xff60c0, emissiveIntensity: 0.05 })); lights.position.set(0, 1.35, 0.46); g.add(lights);
  return { group: g, lights };
}
/** ch3: ghostly ice slabs hanging off the edge (merged) + a small rock ledge at the end */
export function rimeSteps(pts, ledge) {
  const p = new Parts(); pts.forEach((q, i) => p.add(new THREE.CylinderGeometry(0.95, 0.75, 0.28, 8), 0xdff4ff, { p: [q.x, q.y - 0.14, q.z], r: [0, i, 0], jitter: 0.06 }));
  const slabs = new THREE.Mesh(p.merge(), new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0, roughness: 0.15, emissive: 0x6ab8e8, emissiveIntensity: 0.4, depthWrite: false })); slabs.visible = false;
  const lp = new Parts(); lp.add(new THREE.DodecahedronGeometry(1.9, 0), 0x8d8a96, { p: [ledge.x, ledge.y - 1.25, ledge.z], s: [1.15, 0.7, 1.15], jitter: 0.25 }); lp.add(new THREE.CylinderGeometry(1.9, 1.7, 0.25, 10), 0xe8f2fa, { p: [ledge.x, ledge.y - 0.12, ledge.z], jitter: 0.06 });
  const rock = mesh(lp.merge(), vcMat({ roughness: 0.95, flatShading: true }));
  return { slabs, rock };
}
