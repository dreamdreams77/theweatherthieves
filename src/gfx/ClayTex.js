import * as THREE from 'three';
import { rng } from '../core/Utils.js';
/**
 * One small tiling "hand-worked plasticine" texture, baked at start-up from the same recipe as HollowTide's clay: uneven kneading, thumb
 * dents, partial fingerprints, modelling-tool drags and dust. RG = surface slope (a normal map), B = tint (0.5 = none), A = cavity.
 * The world samples it on every surface instead of computing noise per pixel: richer to look at, cheaper on phones, and mip-mapped.
 */
export function clayTexture(size = 512) {
  const N = size, H = new Float32Array(N * N), T = new Float32Array(N * N), r = rng(4711), k = N / 512, TAU = Math.PI * 2;
  const stamp = (cx, cy, rad, fn) => { const R = Math.ceil(rad); for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const d = Math.hypot(x, y) / rad; if (d >= 1) continue; const i = ((((cy + y) | 0) % N) + N) % N * N + ((((cx + x) | 0) % N) + N) % N; fn(i, x / rad, y / rad, d); } };
  const soft = (d) => { const q = 1 - d * d; return q * q; };
  for (let i = 0; i < 46; i++) { const s = r() < 0.5 ? -1 : 1, a = 5 + r() * 5; stamp(r() * N, r() * N, (44 + r() * 80) * k, (j, x, y, d) => { H[j] += s * a * soft(d); T[j] += s * 0.05 * soft(d); }); } // kneading
  for (let i = 0; i < 15; i++) { const a = 7 + r() * 6; stamp(r() * N, r() * N, (18 + r() * 26) * k, (j, x, y, d) => { H[j] -= a * (1 - Math.pow(d, 4)) - (d > 0.8 ? (d - 0.8) * 9 : 0); T[j] -= 0.035 * soft(d); }); } // thumb dents with a raised lip
  for (let i = 0; i < 7; i++) { const rot = r() * TAU, sp = 5.2 * k, el = 0.7 + r() * 0.25, c = Math.cos(rot), s = Math.sin(rot), rad = (30 + r() * 20) * k, ph = r() * TAU; // partial fingerprints
    stamp(r() * N, r() * N, rad, (j, x, y, d) => { const u = (x * c - y * s) * rad, v = ((x * s + y * c) * rad) / el, q = Math.hypot(u, v), a = Math.atan2(v, u), gap = Math.min(1, Math.max(0, Math.sin(a * 0.5 + ph) * 2.2)); const m = gap * (1 - d * d); H[j] += Math.cos((q / sp) * TAU) * 0.72 * m; T[j] += Math.cos((q / sp) * TAU) * 0.035 * m; }); }
  for (let i = 0; i < 16; i++) { let x = r() * N, y = r() * N, a = r() * TAU; const L = (50 + r() * 90) * k, b = (r() - 0.5) * 0.02 / k, w = (2.6 + r() * 2) * k, dp = 2.2 + r() * 2; const seen = new Map(); // tool drags
    for (let t = 0; t < L; t++) { x += Math.cos(a); y += Math.sin(a); a += b; const f = Math.sin((t / L) * Math.PI); stamp(x, y, w, (j, xx, yy, d) => { const v = dp * f * (1 - d * d); if (v > (seen.get(j) || 0)) seen.set(j, v); }); } for (const [j, v] of seen) { H[j] -= v; T[j] -= v * 0.02; } }
  for (let i = 0; i < 620; i++) { const s = r() < 0.6 ? -1 : 0.8, a = 0.9 + r() * 1.6; stamp(r() * N, r() * N, (1.6 + r() * 2.6) * k, (j, x, y, d) => { H[j] += s * a * (1 - d * d); T[j] += s * 0.05 * (1 - d); }); } // pits and crumbs
  const D = new Uint8Array(N * N * 4), cl = (v) => Math.max(0, Math.min(255, Math.round(v)));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, xl = y * N + ((x + N - 1) % N), xr = y * N + ((x + 1) % N), yu = ((y + N - 1) % N) * N + x, yd = ((y + 1) % N) * N + x, g = 0.36 / k;
    D[i * 4] = cl(127.5 + 127.5 * Math.max(-1, Math.min(1, (H[xl] - H[xr]) * g * k))); D[i * 4 + 1] = cl(127.5 + 127.5 * Math.max(-1, Math.min(1, (H[yu] - H[yd]) * g * k)));
    D[i * 4 + 2] = cl(127.5 + T[i] * 420); D[i * 4 + 3] = cl(255 + Math.min(0, (H[i] * 4 - H[xl] - H[xr] - H[yu] - H[yd]) * 26 + H[i] * 1.6)); }
  const t = new THREE.DataTexture(D, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 2; t.needsUpdate = true; return t;
}
