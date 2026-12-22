import * as THREE from 'three';
import { std } from '../gfx/Mat.js';

/**
 * Little clay props for the story scenes. Each builder takes the scene (StoryScene) so geometry/materials are tracked and
 * disposed with it. Ophelia's colours: hood/coat 0x6a98b8, kite-cape 0xc86a5a with patches; the kite echoes the cape.
 */
const CAPE = 0xc86a5a, PATCH = [0x6a98b8, 0xf4e0c8, 0xe8b04a], INK = 0x231c30;

/** a diamond kite with patched panels, a bow tail, and a small hooded rider hanging beneath it (seen mostly as a silhouette) */
export function kiteRider(S, { silhouette = true } = {}) {
  const root = new THREE.Group(), kite = new THREE.Group(); root.add(kite);
  const dm = (c) => S.mat(std({ color: c, roughness: 0.85, side: THREE.DoubleSide }));
  // four triangular panels make the diamond (top two longer), one of them patched
  const tri = (a, b, c) => { const g = S.geo(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c], 3)); g.computeVertexNormals(); return g; };
  const T = [0, 1.5, 0], B = [0, -0.9, 0], L = [-1.05, 0.25, 0], R = [1.05, 0.25, 0], C = [0, 0.25, 0.12];
  [[T, L, C, CAPE], [T, C, R, 0xb85a4c], [L, B, C, 0xb85a4c], [C, B, R, CAPE]].forEach(([a, b, c, col]) => kite.add(new THREE.Mesh(tri(a, b, c), dm(col))));
  const patch = new THREE.Mesh(S.geo(new THREE.PlaneGeometry(0.42, 0.36)), dm(PATCH[0])); patch.position.set(0.36, 0.55, 0.08); patch.rotation.z = 0.3; kite.add(patch);
  const patch2 = new THREE.Mesh(S.geo(new THREE.PlaneGeometry(0.3, 0.3)), dm(PATCH[1])); patch2.position.set(-0.32, -0.2, 0.08); patch2.rotation.z = -0.5; kite.add(patch2);
  const spar = S.mat(std({ color: 0x6a4a32, roughness: 0.8 }));
  const sv = new THREE.Mesh(S.geo(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 5)), spar); sv.position.y = 0.3; kite.add(sv);
  const sh = new THREE.Mesh(S.geo(new THREE.CylinderGeometry(0.03, 0.03, 2.1, 5)), spar); sh.rotation.z = Math.PI / 2; sh.position.y = 0.25; kite.add(sh);
  // bow tail
  const tail = []; const bowG = S.geo(new THREE.ConeGeometry(0.12, 0.22, 4)); for (let i = 0; i < 5; i++) { const b = new THREE.Group(); [-1, 1].forEach((s) => { const m = new THREE.Mesh(bowG, dm(PATCH[i % 3])); m.rotation.z = s * Math.PI / 2; m.position.x = s * 0.1; b.add(m); }); b.position.set(0, -1.0 - i * 0.38, 0); kite.add(b); tail.push(b); }
  // rider: hooded silhouette with a little cape (the rider hangs on short lines below the kite)
  const rider = new THREE.Group(); rider.position.set(0, -1.35, 0.5); root.add(rider);
  const body = S.mat(std({ color: silhouette ? INK : 0x6a98b8, roughness: 0.9 }));
  const tor = new THREE.Mesh(S.geo(new THREE.ConeGeometry(0.3, 0.8, 10)), body); tor.position.y = -0.3; rider.add(tor);
  const hood = new THREE.Mesh(S.geo(new THREE.SphereGeometry(0.25, 12, 10)), body); hood.position.y = 0.2; rider.add(hood);
  const peak = new THREE.Mesh(S.geo(new THREE.ConeGeometry(0.13, 0.35, 8)), body); peak.position.set(0, 0.42, -0.1); peak.rotation.x = -0.7; rider.add(peak);
  const eyeM = S.mat(new THREE.MeshBasicMaterial({ color: 0xfff0c8, fog: false })); const eg = S.geo(new THREE.SphereGeometry(0.035, 6, 5)); [-1, 1].forEach((s) => { const e = new THREE.Mesh(eg, eyeM); e.position.set(s * 0.08, 0.2, 0.22); rider.add(e); });
  const cape = new THREE.Mesh(tri([-0.32, 0.12, -0.05], [0.32, 0.12, -0.05], [0, -0.85, -0.42]), dm(CAPE)); rider.add(cape);
  const capePatch = new THREE.Mesh(S.geo(new THREE.PlaneGeometry(0.16, 0.16)), dm(PATCH[0])); capePatch.position.set(0.06, -0.25, -0.24); capePatch.rotation.set(0.45, Math.PI, 0.4); rider.add(capePatch);
  const lineM = S.mat(new THREE.LineBasicMaterial({ color: 0x3a3040 })); const lg = S.geo(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-0.6, 0.25, 0.05), new THREE.Vector3(0, -1.15, 0.5), new THREE.Vector3(0.6, 0.25, 0.05)])); root.add(new THREE.Line(lg, lineM));
  root.userData = { kite, tail, rider, cape };
  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return root;
}
/** animate a kite rider: flutter the tail and cape, bob gently */
export function flutter(k, t, amt = 1) { const u = k.userData; u.tail.forEach((b, i) => { b.position.x = Math.sin(t * 5 - i * 0.9) * 0.12 * (i + 1) * 0.4 * amt; b.rotation.z = Math.sin(t * 6 - i) * 0.4 * amt; }); u.cape.rotation.x = Math.sin(t * 7) * 0.15 * amt - 0.1; u.kite.rotation.z = Math.sin(t * 1.7) * 0.08 * amt; u.rider.rotation.z = Math.sin(t * 1.3 + 1) * 0.12 * amt; }

/** a small glass jar with a cork and a rolled note inside */
export function noteJar(S) {
  const g = new THREE.Group();
  const glass = S.mat(new THREE.MeshStandardMaterial({ color: 0xd8f0ff, transparent: true, opacity: 0.32, roughness: 0.06, metalness: 0.1, depthWrite: false, side: THREE.DoubleSide }));
  const jar = new THREE.Mesh(S.geo(new THREE.CylinderGeometry(0.2, 0.18, 0.44, 16, 1, true)), glass); jar.position.y = 0.22; g.add(jar);
  const bot = new THREE.Mesh(S.geo(new THREE.CircleGeometry(0.18, 16).rotateX(-Math.PI / 2)), glass); bot.position.y = 0.005; g.add(bot);
  const rim = new THREE.Mesh(S.geo(new THREE.TorusGeometry(0.2, 0.03, 6, 16).rotateX(Math.PI / 2)), S.mat(std({ color: 0xc4e4ff, roughness: 0.2 }))); rim.position.y = 0.44; g.add(rim);
  const cork = new THREE.Mesh(S.geo(new THREE.CylinderGeometry(0.16, 0.13, 0.12, 10)), S.mat(std({ color: 0x9a6a3a, roughness: 0.9 }))); cork.position.y = 0.48; g.add(cork);
  const note = new THREE.Mesh(S.geo(new THREE.CylinderGeometry(0.06, 0.06, 0.3, 10)), S.mat(std({ color: 0xf4ead2, roughness: 0.95 }))); note.position.y = 0.2; note.rotation.z = 0.35; g.add(note);
  const ribbon = new THREE.Mesh(S.geo(new THREE.TorusGeometry(0.065, 0.015, 5, 12)), S.mat(std({ color: CAPE }))); ribbon.position.copy(note.position); ribbon.rotation.set(Math.PI / 2, 0.35, 0); g.add(ribbon);
  g.userData = { cork, note, jar }; g.scale.setScalar(1.25); return g;
}
/** a scrap of patched kite-cape (with a stitched little wave: the Hushholm emblem) */
export function capeScrap(S) {
  const g = new THREE.Group(); const sh = new THREE.Shape(); sh.moveTo(0, 0.32); sh.lineTo(0.26, 0.02); sh.lineTo(0.12, -0.3); sh.lineTo(-0.05, -0.18); sh.lineTo(-0.24, -0.26); sh.lineTo(-0.2, 0.08); sh.lineTo(0, 0.32);
  const cloth = new THREE.Mesh(S.geo(new THREE.ShapeGeometry(sh)), S.mat(std({ color: CAPE, roughness: 0.9, side: THREE.DoubleSide }))); g.add(cloth);
  const p = new THREE.Mesh(S.geo(new THREE.PlaneGeometry(0.16, 0.14)), S.mat(std({ color: PATCH[0], roughness: 0.9, side: THREE.DoubleSide }))); p.position.set(0.02, 0.0, 0.006); p.rotation.z = 0.2; g.add(p);
  const wave = new THREE.Mesh(S.geo(new THREE.TorusGeometry(0.045, 0.008, 4, 12, Math.PI)), S.mat(std({ color: 0xf4e0c8 }))); wave.position.set(0.02, -0.01, 0.012); g.add(wave);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); g.scale.setScalar(1.6); return g;
}
/** a short twig to catch the scrap on */
export function twig(S) { const g = new THREE.Group(), m = S.mat(std({ color: 0x5a4030, roughness: 0.9 })); const a = new THREE.Mesh(S.geo(new THREE.CylinderGeometry(0.035, 0.06, 1.3, 5)), m); a.position.y = 0.65; g.add(a); const b = new THREE.Mesh(S.geo(new THREE.CylinderGeometry(0.02, 0.03, 0.5, 4)), m); b.position.set(0.14, 1.0, 0); b.rotation.z = -0.9; g.add(b); return g; }
/** a trail of small footprints (dark ovals) on the ground between two points */
export function footprints(S, from, to, ground, n = 10) {
  const g = new THREE.Group(), m = S.mat(new THREE.MeshBasicMaterial({ color: 0x7a8aa8, transparent: true, opacity: 0.55, depthWrite: false })), geo = S.geo(new THREE.CircleGeometry(0.09, 10).rotateX(-Math.PI / 2));
  const d = new THREE.Vector3().subVectors(to, from), side = new THREE.Vector3(-d.z, 0, d.x).normalize(), yaw = Math.atan2(d.x, d.z);
  for (let i = 0; i < n; i++) { const p = from.clone().lerp(to, i / (n - 1)).addScaledVector(side, (i % 2 ? 1 : -1) * 0.12); const f = new THREE.Mesh(geo, m); f.scale.set(1, 1, 1.6); f.rotation.y = yaw; f.position.set(p.x, ground(p.x, p.z) + 0.03, p.z); f.renderOrder = 1; g.add(f); }
  return g;
}
