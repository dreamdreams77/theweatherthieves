import * as THREE from 'three';
import { Island } from '../world/Island.js';
import { Parts, mesh, vcMat, tube } from '../world/Build.js';
import * as Props from '../world/Props.js';
import { SETS } from '../world/AssetSets.js';
import { std } from '../gfx/Mat.js';
import { Progress } from '../core/Progress.js';
import { TAU, damp, rng } from '../core/Utils.js';

/** The Weather Garden: a little fenced terrace island off the east edge of Drizzle Landing (chapter 1), joined by a short
 *  rope bridge. Five keepsakes light up as the weather comes home, and the Tinker Bench sits in the middle. */
export const GARDEN = { x: 27, z: -3, r: 7.5 };
export const ITEMS = [
  { id: 'sun', name: 'Sun Dial', tool: 'sun', ch: 1 },
  { id: 'wind', name: 'Pinwheel', tool: 'wind', ch: 1 },
  { id: 'rain', name: 'Rain Barrel', tool: 'rain', ch: 2 },
  { id: 'frost', name: 'Snow Globe', tool: 'frost', ch: 3 },
  { id: 'storm', name: 'Lightning Bottle', tool: null, ch: 4 },
];
/** 0 = dark, 1 = glowing (its weather has been used), 2 = fully lit (its chapter is complete) */
export function gardenStages() {
  const d = Progress.data, done = d.done || [], used = d.toolsUsed || [], alm = d.almanac || [];
  const o = {}; for (const it of ITEMS) o[it.id] = done.includes(it.ch) ? 2 : (it.tool ? used.includes(it.tool) : alm.includes('charge')) ? 1 : 0; return o;
}
const glow = (color, i = 0) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: i, roughness: 0.45 });

export function buildGarden(w) {
  const { scene, terrain, q, H } = w, r = rng(77), C = GARDEN, flowers = SETS.flowers();
  const G = new Island({ id: 'garden', name: 'Weather Garden', x: C.x, y: 0.3, z: C.z, r: C.r, seed: 7, hill: 0.25, depth: 6, flat: [[C.x, C.z, 5.5]], grass: [0x62a85e, 0xa6d27a] }, q);
  scene.add(G.build()); terrain.addIsland(G);
  const a = w.edge(H, C.x, C.z), b = w.edge(G, H.x, H.z); const bridge = w.makeBridge(a, b, { width: 2.2, sag: 0.35 }); terrain.addSurface(bridge.surface);
  const on = (x, z, dy = 0) => G.heightAt(x, z) + dy;
  // knee-high picket fence with a gap facing the bridge
  const fp = new Parts(), gapA = Math.atan2(a.z - C.z, a.x - C.x);
  for (let i = 0; i < 46; i++) { const t = (i / 46) * TAU; let da = Math.atan2(Math.sin(t - gapA), Math.cos(t - gapA)); if (Math.abs(da) < 0.42) continue; const R = C.r * G.edgeR(t) / C.r * 0.84, x = C.x + Math.cos(t) * R, z = C.z + Math.sin(t) * R, y = on(x, z); if (y === -Infinity) continue;
    fp.add(new THREE.BoxGeometry(0.1, 0.7 + (i % 3) * 0.06, 0.08), 0xf0e2c8, { p: [x, y + 0.33, z], r: [0, -t, (i % 2 ? 0.04 : -0.03)], jitter: 0.15, seed: i }); fp.add(new THREE.ConeGeometry(0.07, 0.12, 4), 0xf0e2c8, { p: [x, y + 0.76, z] });
    const t2 = ((i + 1) / 46) * TAU; da = Math.atan2(Math.sin(t2 - gapA), Math.cos(t2 - gapA)); if (Math.abs(da) < 0.42) continue; const R2 = G.edgeR(t2) * 0.84, x2 = C.x + Math.cos(t2) * R2, z2 = C.z + Math.sin(t2) * R2, y2 = on(x2, z2); if (y2 === -Infinity) continue;
    const L = Math.hypot(x2 - x, z2 - z), yaw = Math.atan2(z2 - z, x2 - x); for (const h of [0.22, 0.5]) fp.add(new THREE.BoxGeometry(L, 0.05, 0.04), 0xd8c4a0, { p: [(x + x2) / 2, (y + y2) / 2 + h, (z + z2) / 2], r: [0, -yaw, 0] }); }
  scene.add(mesh(fp.merge(), vcMat({ roughness: 0.85 })));
  // flower beds + a clay path from the gate to the bench
  const bp = new Parts(); for (let i = 0; i < 9; i++) { const t = (i / 9) * TAU + 0.3, d = 4.2 + r() * 1.2, x = C.x + Math.cos(t) * d, z = C.z + Math.sin(t) * d; if (Math.abs(Math.atan2(Math.sin(t - gapA), Math.cos(t - gapA))) < 0.6) continue; const y = on(x, z); if (y === -Infinity) continue;
    bp.add(new THREE.SphereGeometry(0.75, 10, 6, 0, TAU, 0, Math.PI / 2), 0x7a5c46, { p: [x, y - 0.12, z], s: [1, 0.35, 1], jitter: 0.2, seed: i }); const fl = flowers(90 + i, 0.8 + r() * 0.3); fl.position.set(x, y + 0.05, z); fl.rotation.y = r() * 6; scene.add(fl); }
  for (let i = 0; i < 6; i++) { const t = i / 5, x = b.x + (C.x - 1.6 - b.x) * t, z = b.z + (C.z - b.z) * t, y = on(x, z); if (y === -Infinity) continue; bp.add(new THREE.CylinderGeometry(0.42, 0.48, 0.1, 9), 0xc9b8a8, { p: [x, y + 0.02, z], jitter: 0.25, seed: i }); }
  scene.add(mesh(bp.merge(), vcMat({ roughness: 0.9 })));
  const sign = Props.signpost(); w.place(sign, G, b.x + 1.2, b.z + 1.6, Math.atan2(H.x - C.x, H.z - C.z) + 1.2, 1); terrain.addCollider({ x: b.x + 1.2, z: b.z + 1.6, r: 0.2 });
  // the five keepsakes on stone plinths, in an arc behind the bench
  const items = ITEMS.map((it, i) => {
    const t = gapA + Math.PI + (i - 2) * 0.62, x = C.x + Math.cos(t) * 3.9, z = C.z + Math.sin(t) * 3.9, y = on(x, z);
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = Math.atan2(C.x - x, C.z - z); scene.add(g);
    const pl = new Parts(); pl.add(new THREE.CylinderGeometry(0.55, 0.65, 0.55, 8), 0xb3aabb, { p: [0, 0.27, 0], jitter: 0.2, seed: i }); pl.add(new THREE.CylinderGeometry(0.62, 0.62, 0.08, 8), 0x9a92a6, { p: [0, 0.58, 0] }); g.add(mesh(pl.merge(), vcMat({ roughness: 0.95, flatShading: true })));
    const halo = new THREE.Mesh(new THREE.RingGeometry(0.75, 1.15, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); halo.position.y = 0.05; g.add(halo);
    const top = new THREE.Group(); top.position.y = 0.62; g.add(top); const o = { ...it, group: g, top, halo, mats: [], lit: 0, stage: 0, pos: new THREE.Vector3(x, y + 1, z) };
    terrain.addCollider({ x, z, r: 0.7 }); buildItem(o); return o;
  });
  // the Tinker Bench
  const bx = C.x + Math.cos(gapA + Math.PI) * 0.6, bz = C.z + Math.sin(gapA + Math.PI) * 0.6, by = on(bx, bz), bench = new THREE.Group(); bench.position.set(bx, by, bz); bench.rotation.y = Math.atan2(a.x - bx, a.z - bz); scene.add(bench);
  const tp = new Parts(); tp.add(new THREE.BoxGeometry(2.0, 0.16, 0.9), 0xa87a50, { p: [0, 0.92, 0], jitter: 0.15 }); for (const [sx, sz] of [[-0.85, -0.35], [0.85, -0.35], [-0.85, 0.35], [0.85, 0.35]]) tp.add(new THREE.BoxGeometry(0.14, 0.9, 0.14), 0x7a5438, { p: [sx, 0.45, sz] });
  tp.add(new THREE.BoxGeometry(1.8, 0.06, 0.7), 0x8a6444, { p: [0, 0.3, 0] }); tp.add(new THREE.BoxGeometry(2.0, 0.9, 0.08), 0x8a6040, { p: [0, 1.45, -0.42] }); // back board
  tp.add(new THREE.BoxGeometry(0.3, 0.22, 0.3), 0x6c7288, { p: [-0.7, 1.11, 0.1] }); tp.add(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 6), 0x9aa0b4, { p: [-0.7, 1.26, 0.28], r: [Math.PI / 2, 0, 0] }); // vice
  tp.add(new THREE.BoxGeometry(0.5, 0.05, 0.09), 0x9aa0b4, { p: [0.15, 1.03, 0.2], r: [0, 0.4, 0] }); tp.add(new THREE.TorusGeometry(0.07, 0.03, 6, 10, Math.PI * 1.5), 0x9aa0b4, { p: [0.42, 1.03, 0.08], r: [Math.PI / 2, 0, 0.4] }); // wrench
  for (let k = 0; k < 4; k++) tp.add(new THREE.CylinderGeometry(0.035, 0.035, 0.28, 6), [0xd8643c, 0x6fb8f0, 0xffcf55, 0x7ad07a][k], { p: [-0.5 + k * 0.25, 1.55, -0.36] }); // tools on the back board
  bench.add(mesh(tp.merge(), vcMat({ roughness: 0.8 })));
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; const c = cv.getContext('2d'); c.fillStyle = '#4a3320'; c.fillRect(0, 0, 256, 64); c.font = "800 30px 'Baloo 2', system-ui"; c.fillStyle = '#ffe493'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('TINKER BENCH', 128, 34);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.35), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv) })); plate.position.set(0, 1.72, -0.37); bench.add(plate);
  const gear = new THREE.Group(), gm = glow(0xffd873, 0.6); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.08, 8, 20), gm); gear.add(ring); for (let k = 0; k < 8; k++) { const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 0.12), gm); const ang = (k / 8) * TAU; tooth.position.set(Math.cos(ang) * 0.36, Math.sin(ang) * 0.36, 0); tooth.rotation.z = ang; gear.add(tooth); }
  gear.position.set(0, 2.45, 0); bench.add(gear);
  terrain.addCollider({ x: bx, z: bz, r: 1.1 });
  const garden = { island: G, bridge, items, bench, gear, benchPos: new THREE.Vector3(bx, by, bz), center: new THREE.Vector3(C.x, on(C.x, C.z), C.z), gate: b.clone(), entry: a.clone(), stages: null, _t: 0, canBuy: false };
  w.updaters.push((dt, t) => updateGarden(garden, dt, t, w));
  return garden;
}

function buildItem(o) {
  const T = o.top, m = (geo, mat, x = 0, y = 0, z = 0) => { const me = new THREE.Mesh(geo, mat); me.position.set(x, y, z); me.castShadow = true; T.add(me); return me; };
  const lit = (col, dim) => { const mt = std({ color: dim, emissive: col, emissiveIntensity: 0, roughness: 0.5 }); o.mats.push({ mt, col: new THREE.Color(col), dim: new THREE.Color(dim) }); return mt; };
  if (o.id === 'sun') { // sun dial: stone face, brass gnomon, a halo of rays
    m(new THREE.CylinderGeometry(0.5, 0.55, 0.14, 20), std({ color: 0xd8cfc0, roughness: 0.9 }), 0, 0.07);
    const face = m(new THREE.CylinderGeometry(0.42, 0.42, 0.03, 20), lit(0xffcf55, 0x9a8a6a), 0, 0.155);
    const gn = new THREE.Shape(); gn.moveTo(0, 0); gn.lineTo(0.38, 0); gn.lineTo(0, 0.36); gn.lineTo(0, 0); const gg = new THREE.ExtrudeGeometry(gn, { depth: 0.04, bevelEnabled: false }); m(gg, std({ color: 0xd9b25a, metalness: 0.7, roughness: 0.3 }), -0.18, 0.16, -0.02);
    o.spin = new THREE.Group(); o.spin.position.y = 0.2; T.add(o.spin); const rm = lit(0xffe493, 0x6a5e4a); for (let k = 0; k < 10; k++) { const ray = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.18, 4), rm); const t = (k / 10) * TAU; ray.position.set(Math.cos(t) * 0.62, 0, Math.sin(t) * 0.62); ray.rotation.set(0, -t, -Math.PI / 2); o.spin.add(ray); } void face;
  } else if (o.id === 'wind') { // pinwheel on a stick
    m(new THREE.CylinderGeometry(0.04, 0.05, 1.3, 6), std({ color: 0x7a5a42 }), 0, 0.65);
    o.spin = new THREE.Group(); o.spin.position.set(0, 1.3, 0.08); T.add(o.spin); const cols = [[0xff8aa0, 0x8a6a72], [0xffcf4a, 0x8a806a], [0x6fb8f0, 0x6a7a8a], [0xa6e3cf, 0x6a8a80]];
    cols.forEach(([c, d], k) => { const b = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.55, 3), lit(c, d)); const t = k * Math.PI / 2; b.position.set(Math.cos(t) * 0.26, Math.sin(t) * 0.26, 0); b.rotation.z = t - Math.PI / 2; b.scale.z = 0.25; o.spin.add(b); });
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), std({ color: 0xfff6e0 })); o.spin.add(hub);
  } else if (o.id === 'rain') { // rain barrel brimming with glowing water, drips from a spout
    const p = new Parts(); p.add(new THREE.CylinderGeometry(0.42, 0.36, 0.8, 14), 0x8a5a3a, { p: [0, 0.4, 0], jitter: 0.2 }); for (const y of [0.15, 0.65]) p.add(new THREE.TorusGeometry(0.41, 0.03, 6, 18), 0x4a3a34, { p: [0, y, 0], r: [Math.PI / 2, 0, 0] });
    const bm = mesh(p.merge(), vcMat()); T.add(bm); o.water = m(new THREE.CylinderGeometry(0.37, 0.37, 0.04, 18), lit(0x7fc8ff, 0x4a6070), 0, 0.76);
    o.drops = []; const dm = lit(0xbfe6ff, 0x6a7a88); for (let k = 0; k < 3; k++) { const d = m(new THREE.SphereGeometry(0.05, 8, 6), dm, 0, 1.6, 0); d.scale.y = 1.4; o.drops.push(d); }
    o.cloudlet = new THREE.Group(); o.cloudlet.position.y = 1.55; T.add(o.cloudlet); const cm = lit(0xffffff, 0x9a9aa8); for (const [x, y, s] of [[-0.18, 0, 0.18], [0.05, 0.06, 0.24], [0.26, 0, 0.17]]) { const pf = new THREE.Mesh(new THREE.SphereGeometry(s, 12, 10), cm); pf.position.set(x, y, 0); o.cloudlet.add(pf); }
  } else if (o.id === 'frost') { // snow globe on a frost bed
    m(new THREE.CylinderGeometry(0.36, 0.42, 0.2, 16), std({ color: 0x6a4a8a, roughness: 0.6 }), 0, 0.1);
    const glass = m(new THREE.SphereGeometry(0.42, 22, 16), new THREE.MeshStandardMaterial({ color: 0xdff4ff, transparent: true, opacity: 0.32, roughness: 0.05, metalness: 0.1, depthWrite: false }), 0, 0.58); glass.castShadow = false;
    const tree = m(new THREE.ConeGeometry(0.14, 0.34, 7), lit(0x9fe0c0, 0x4f6a60), 0, 0.42); void tree;
    o.flakes = new THREE.Group(); o.flakes.position.y = 0.58; T.add(o.flakes); const fm = lit(0xffffff, 0x8890a0); for (let k = 0; k < 14; k++) { const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.03, 0), fm); f.userData.a = k * 2.4; f.userData.r = 0.1 + (k % 4) * 0.06; f.userData.y = ((k * 37) % 10) / 10 - 0.5; o.flakes.add(f); }
    const bed = new Parts(); for (let k = 0; k < 7; k++) { const t = (k / 7) * TAU; bed.add(new THREE.OctahedronGeometry(0.08 + (k % 3) * 0.03, 0), 0xcfefff, { p: [Math.cos(t) * 0.52, 0.03, Math.sin(t) * 0.52], s: [1, 1.8, 1] }); } const bm = mesh(bed.merge(), lit(0xaee4ff, 0x7a8898)); bm.material.vertexColors = true; T.add(bm);
  } else { // lightning bottle: glass jar with a crackling bolt
    const glass = m(new THREE.CylinderGeometry(0.3, 0.32, 0.8, 18, 1, true), new THREE.MeshStandardMaterial({ color: 0xe8f0ff, transparent: true, opacity: 0.3, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false }), 0, 0.42); glass.castShadow = false;
    m(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 18), std({ color: 0x8a8496 }), 0, 0.03); m(new THREE.CylinderGeometry(0.13, 0.28, 0.16, 18, 1, true), std({ color: 0xe8f0ff, transparent: true, opacity: 0.35, side: THREE.DoubleSide }), 0, 0.9); m(new THREE.CylinderGeometry(0.12, 0.11, 0.14, 12), std({ color: 0xb07a4a, roughness: 0.9 }), 0, 1.03);
    const pts = []; for (let k = 0; k <= 6; k++) pts.push([((k % 2) - 0.5) * 0.22, 0.1 + k * 0.11, 0]); o.bolt = m(tube(pts, 0.025, 18, 5), lit(0xffe14a, 0x6a6458), 0, 0); o.bolt.castShadow = false;
  }
}

function updateGarden(gd, dt, t, w) {
  gd._t -= dt; if (gd._t <= 0 || !gd.stages) { gd._t = 0.5; gd.stages = gardenStages(); }
  const wind = w.weather.force(gd.center, 3), gust = Math.max(0, wind.length() - 0.4);
  for (const o of gd.items) {
    o.stage = gd.stages[o.id] || 0; const want = o.stage === 2 ? 1 : o.stage === 1 ? 0.55 : 0; o.lit = damp(o.lit, want, 3, dt); const k = o.lit, pulse = 1 + Math.sin(t * 3 + o.pos.x) * 0.12 * k;
    for (const m of o.mats) { m.mt.emissiveIntensity = k * 1.1 * pulse; m.mt.color.copy(m.dim).lerp(m.col, Math.min(1, k * 1.4)); }
    o.halo.material.opacity = k * 0.4 * pulse; o.halo.material.color.set(o.id === 'storm' ? 0xffe14a : o.id === 'rain' ? 0x7fc8ff : o.id === 'frost' ? 0xbfe8ff : o.id === 'sun' ? 0xffcf55 : 0xc9f0e0); o.halo.scale.setScalar(1 + Math.sin(t * 2 + o.pos.z) * 0.05 * k);
    if (o.spin && o.id === 'sun') o.spin.rotation.y += dt * 0.6 * k;
    if (o.spin && o.id === 'wind') o.spin.rotation.z -= dt * (0.15 + k * 3 + gust * 1.5);
    if (o.drops) o.drops.forEach((d, i) => { const ph = (t * 0.9 + i / 3) % 1; d.visible = k > 0.3; d.position.y = 1.45 - ph * 0.7; d.position.x = (i - 1) * 0.12; });
    if (o.cloudlet) { o.cloudlet.visible = k > 0.3; o.cloudlet.position.y = 1.55 + Math.sin(t * 1.5) * 0.05; }
    if (o.flakes) o.flakes.children.forEach((f) => { const u = f.userData, a = u.a + t * (0.2 + k * 1.2); f.position.set(Math.cos(a) * u.r, u.y * 0.5 + Math.sin(t * 0.8 + u.a) * 0.08 * k - (1 - k) * 0.12, Math.sin(a) * u.r); });
    if (o.bolt) o.bolt.visible = k < 0.05 || Math.sin(t * 23 + Math.sin(t * 7) * 3) > -0.6;
    if (o.stage === 2 && Math.random() < dt * 0.7) w.weather.burst(o.pos.clone().add(new THREE.Vector3(0, 0.6, 0)), o.halo.material.color.getHex(), 4, 1.2, 0.6);
  }
  gd.gear.rotation.z += dt * (gd.canBuy ? 2.2 : 0.4); gd.gear.position.y = 2.45 + Math.sin(t * 2) * 0.06; gd.gear.children[0].material.emissiveIntensity = gd.canBuy ? 1.2 + Math.sin(t * 5) * 0.4 : 0.35;
}
