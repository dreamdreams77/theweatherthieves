import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { isTouch } from '../core/Utils.js';

/**
 * Soft geometry: hand-rolled plasticine versions of three's primitives. Nothing in a clay world has a razor edge or a flat
 * facet, so boxes get rounded corners, cylinders and cones get rolled rims and blunt tips, rocks and crystals become smooth
 * pebbles, and the low-poly models are welded, relaxed and subdivided. Same arguments and overall size as the originals.
 */
export const lite = typeof window !== 'undefined' && (isTouch() || Math.min(innerWidth, innerHeight) < 520);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function softBox(w = 1, h = 1, d = 1) {
  const m = Math.min(w, h, d), M = Math.max(w, h, d);
  return new RoundedBoxGeometry(w, h, d, lite || M < 1.6 ? 1 : 2, Math.min(m * 0.42, 0.16));
}
/** a lathe profile whose corners are rolled over (quadratic curves), with flat runs kept flat */
function rolled(pts, rad, seg) {
  const out = [], n = lite ? 1 : 2, L = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  out.push(pts[0]);
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i], a = pts[i - 1], b = pts[i + 1], la = L(p, a), lb = L(p, b), da = Math.min(rad, la * 0.48), db = Math.min(rad, lb * 0.48);
    const A = mix(p, a, da / la), B = mix(p, b, db / lb);
    if (!lite && la > rad * 4) out.push(mix(p, a, (da * 1.6) / la));
    for (let k = 0; k <= n; k++) { const t = k / n; out.push(mix(mix(A, p, t), mix(p, B, t), t)); }
    if (!lite && lb > rad * 4) out.push(mix(p, b, (db * 1.6) / lb));
  }
  out.push(pts[pts.length - 1]);
  return new THREE.LatheGeometry(out.map((p) => new THREE.Vector2(Math.max(0, p[0]), p[1])), seg);
}
const round = (r, n) => Math.max(n || 0, Math.round((r < 0.06 ? 7 : r < 0.2 ? 10 : r < 0.7 ? 18 : r < 2.5 ? 28 : 44) * (lite ? 0.52 : 1)));
export function softCylinder(rt = 1, rb = 1, h = 1, n = 32, hs = 1, open = false, ts, tl) {
  const R = Math.max(rt, rb); if (open || tl !== undefined || hs > 1) return new THREE.CylinderGeometry(rt, rb, h, tl !== undefined ? n : round(R, n), hs, open, ts, tl);
  if (rt < 0.012 * R) rt = Math.min(R * 0.16, 0.08); if (rb < 0.012 * R) rb = Math.min(R * 0.16, 0.08);
  return rolled([[0, -h / 2], [rb, -h / 2], [rt, h / 2], [0, h / 2]], Math.min(R * 0.4, h * 0.4, 0.14), round(R, n));
}
export function softCone(r = 1, h = 1, n = 32, hs = 1, open = false, ts, tl) {
  if (open || tl !== undefined || hs > 1) return new THREE.ConeGeometry(r, h, tl !== undefined ? n : round(r, n), hs, open, ts, tl);
  return softCylinder(0, r, h, n);
}
export function softSphere(r = 1, ws = 32, hs = 16, ...rest) {
  const n = Math.round((r < 0.06 ? 10 : r < 0.25 ? 16 : r < 1 ? 26 : 36) * (lite ? 0.52 : 1)); return new THREE.SphereGeometry(r, Math.max(ws, n), Math.max(hs, Math.round(n * 0.65)), ...rest);
}
export function softIco(r = 1, d = 0) {
  return new THREE.IcosahedronGeometry(r, Math.max(d, r < 0.05 ? 1 : r < 0.2 ? 2 : r < 0.7 ? (lite ? 2 : 3) : lite ? 3 : 4));
}
/** a polyhedron melted into a pebble: a smooth-max over its face planes, so the big planes still read but every edge is round */
function pebble(r, faces, inr, p) {
  const g = mergeVertices((() => { const s = new THREE.IcosahedronGeometry(1, r < 0.15 ? 2 : lite ? 2 : 5); s.deleteAttribute('uv'); s.deleteAttribute('normal'); return s; })(), 1e-4);
  const a = g.attributes.position, v = new THREE.Vector3(), uv = new Float32Array(a.count * 2);
  for (let i = 0; i < a.count; i++) {
    v.fromBufferAttribute(a, i).normalize(); let s = 0; for (const f of faces) { const c = v.dot(f) / inr; if (c > 0) s += Math.pow(c, p); }
    uv[i * 2] = v.x * 0.5 + 0.5; uv[i * 2 + 1] = v.y * 0.5 + 0.5; v.multiplyScalar(r * Math.pow(s, -1 / p)); a.setXYZ(i, v.x, v.y, v.z);
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
}
const F8 = [], F12 = []; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) F8.push(new THREE.Vector3(x, y, z).normalize());
{ const t = (1 + Math.sqrt(5)) / 2; for (const a of [-1, 1]) for (const b of [-t, t]) F12.push(new THREE.Vector3(0, a, b).normalize(), new THREE.Vector3(a, b, 0).normalize(), new THREE.Vector3(b, 0, a).normalize()); }
export const softRock = (r = 1) => pebble(r * 1.06, F12, 0.8, 7);
export const softGem = (r = 1) => pebble(r, F8, 0.62, 9);

/** Average normals across coincident vertices (keeps the vertex layout, so it is safe for skinned meshes). */
export function weldNormals(g) {
  const p = g.attributes.position, idx = g.index, key = new Map(), id = new Int32Array(p.count); g.computeBoundingSphere(); const q = 4000 / (g.boundingSphere.radius || 1);
  for (let i = 0; i < p.count; i++) { const k = Math.round(p.getX(i) * q) + '_' + Math.round(p.getY(i) * q) + '_' + Math.round(p.getZ(i) * q); let n = key.get(k); if (n === undefined) key.set(k, (n = key.size)); id[i] = n; }
  const N = new Float32Array(key.size * 3), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), m = idx ? idx.count : p.count;
  for (let i = 0; i < m; i += 3) { const a = idx ? idx.getX(i) : i, b = idx ? idx.getX(i + 1) : i + 1, c = idx ? idx.getX(i + 2) : i + 2; A.fromBufferAttribute(p, a); B.fromBufferAttribute(p, b).sub(A); C.fromBufferAttribute(p, c).sub(A); B.cross(C); for (const v of [a, b, c]) { const o = id[v] * 3; N[o] += B.x; N[o + 1] += B.y; N[o + 2] += B.z; } }
  const out = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const o = id[i] * 3; A.set(N[o], N[o + 1], N[o + 2]).normalize(); out[i * 3] = A.x; out[i * 3 + 1] = A.y; out[i * 3 + 2] = A.z; }
  g.setAttribute('normal', new THREE.BufferAttribute(out, 3)); return g;
}
/** One Loop pass over an indexed triangle list. `split: false` only relaxes the vertices (same triangle count). */
function loop(P, T, split) {
  const nv = P.length / 3, E = new Map(), nb = Array.from({ length: nv }, () => new Set()), bd = Array.from({ length: nv }, () => []);
  const ek = (a, b) => (a < b ? a * nv + b : b * nv + a);
  for (let i = 0; i < T.length; i += 3) for (let k = 0; k < 3; k++) { const a = T[i + k], b = T[i + ((k + 1) % 3)], c = T[i + ((k + 2) % 3)], e = ek(a, b); nb[a].add(b); nb[b].add(a); const r = E.get(e); if (r) r.o.push(c); else E.set(e, { a, b, o: [c], i: -1 }); }
  for (const e of E.values()) if (e.o.length === 1) { bd[e.a].push(e.b); bd[e.b].push(e.a); }
  const Q = [];
  for (let v = 0; v < nv; v++) for (let k = 0; k < 3; k++) {
    const x = P[v * 3 + k]; if (bd[v].length === 2) Q.push(x * 0.75 + (P[bd[v][0] * 3 + k] + P[bd[v][1] * 3 + k]) * 0.125);
    else if (bd[v].length || !nb[v].size) Q.push(x);
    else { const n = nb[v].size, w = n === 3 ? 3 / 16 : 3 / (8 * n); let s = 0; for (const u of nb[v]) s += P[u * 3 + k]; Q.push(x * (1 - n * w) + s * w); }
  }
  if (!split) return [Q, T];
  for (const e of E.values()) { e.i = Q.length / 3; for (let k = 0; k < 3; k++) { const ab = P[e.a * 3 + k] + P[e.b * 3 + k]; Q.push(e.o.length === 2 ? ab * 0.375 + (P[e.o[0] * 3 + k] + P[e.o[1] * 3 + k]) * 0.125 : ab * 0.5); } }
  const U = []; for (let i = 0; i < T.length; i += 3) { const [a, b, c] = [T[i], T[i + 1], T[i + 2]], x = E.get(ek(a, b)).i, y = E.get(ek(b, c)).i, z = E.get(ek(c, a)).i; U.push(a, x, z, b, y, x, c, z, y, x, y, z); }
  return [Q, U];
}
/** Melt a low-poly model part (position only) into smooth clay; returns a non-indexed geometry with normals. */
export function melt(src) {
  let g = new THREE.BufferGeometry(); g.setAttribute('position', src.attributes.position.clone()); if (src.index) g.setIndex(src.index.clone()); g.computeBoundingSphere();
  g = mergeVertices(g, (g.boundingSphere.radius || 1) * 1e-3); let P = Array.from(g.attributes.position.array), T = [];
  const I = g.index.array; for (let i = 0; i < I.length; i += 3) if (I[i] !== I[i + 1] && I[i + 1] !== I[i + 2] && I[i] !== I[i + 2]) T.push(I[i], I[i + 1], I[i + 2]);
  const cap = lite ? 1000 : 4500; let n = 0; while (n < 2 && T.length / 3 * 4 <= cap) { [P, T] = loop(P, T, true); n++; } if (!n) [P, T] = loop(P, T, false);
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setIndex(T); o.computeVertexNormals(); return o.toNonIndexed();
}
