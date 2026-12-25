import * as THREE from 'three';
import { lite } from './Soft.js';
import { clayTexture } from './ClayTex.js';
/** Global shader uniforms shared by every graded material. */
export const G = {
  uTime: { value: 0 },
  uSat: { value: 0.62 },
  uGust: { value: new THREE.Vector4(0, 0, 0, 0.001) }, // x,y,z centre, w radius
  uGustV: { value: new THREE.Vector3() },
  uWet: { value: 0 },
  // claymation look (see Clay.js): uClay = master strength (0 = plain renderer), uClayFP = thumbprint relief on/off (off on mobile),
  // uBoil = stop-motion "boil" amplitude in metres (0 with reduce motion). Uniform-driven so toggling never recompiles a shader.
  uClay: { value: 1 },
  uBoil: { value: 0.008 },
  uClayT: { value: clayTexture(lite ? 384 : 512) },
};

/** Cheap 3D hash + value noise shared by the clay chunks (prefixed so they never collide with three's own helpers). */
const CLAY_NOISE = `
float clH(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float clN(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(clH(i), clH(i + vec3(1.,0.,0.)), f.x), mix(clH(i + vec3(0.,1.,0.)), clH(i + vec3(1.,1.,0.)), f.x), f.y),
             mix(mix(clH(i + vec3(0.,0.,1.)), clH(i + vec3(1.,0.,1.)), f.x), mix(clH(i + vec3(0.,1.,1.)), clH(i + vec3(1.,1.,1.)), f.x), f.y), f.z); }
`;
/**
 * Stop-motion boil: after projection, nudge every vertex by a smooth 3D noise field sampled in WORLD space whose seed re-rolls
 * 12 times a second (like an animator re-touching the clay between exposures). World space means parts that touch (eye on a head,
 * an outline hull on its mesh) move together, and a position-only offset never cracks split normals. Fades out with distance.
 */
const boilChunk = (k) => `
#include <project_vertex>
if (uBoil > 0.0) {
  float clBF = (1.0 - smoothstep(14.0, 32.0, -mvPosition.z)) * ${k.toFixed(3)};
  if (clBF > 0.0) {
    vec3 clW = (mvPosition.xyz - viewMatrix[3].xyz) * mat3(viewMatrix);
    float clFr = floor(uTime * 12.0);
    vec3 clQ = clW * 5.5 + fract(vec3(clFr * 0.1713, clFr * 0.3711, clFr * 0.5293)) * 97.0;
    vec3 clO = vec3(clN(clQ), clN(clQ + 19.1), clN(clQ + 41.7)) - 0.5;
    mvPosition.xyz += mat3(viewMatrix) * clO * (uBoil * 3.0 * clBF);
    gl_Position = projectionMatrix * mvPosition;
  }
}`;
/** Add the boil to any three.js built-in material's shader (used directly by the characters' ink-outline hulls). */
export function boilPatch(sh, k = 1) {
  sh.uniforms.uTime = G.uTime; sh.uniforms.uBoil = G.uBoil;
  if (lite) return; // a few millimetres of shimmer are invisible on a phone, and cost three noise fields per vertex
  sh.vertexShader = 'uniform float uTime; uniform float uBoil;\n' + CLAY_NOISE + sh.vertexShader.replace('#include <project_vertex>', boilChunk(k));
}

/**
 * Fragment side, modelled on HollowTide's 2D clay renderer but in 3D light:
 *  1. the hand-worked surface: slope, tint and cavity from the baked clay texture, projected from three sides (no UVs, no seams)
 *  2. shape edges: a soft, darker shade of the clay's OWN colour where a round form turns away, instead of a black ink outline
 *  3. light: a warm wrap across the shadow line, violet (never grey) shadows, a satin bloom and a thin warm rim
 */
const CLAY_FRAG_PARS = `
uniform float uClay; uniform sampler2D uClayT; uniform mat3 normalMatrix; varying vec3 vClayP; varying vec3 vClayN;
`;
const CLAY_NORMAL = (size, bump) => `
#include <normal_fragment_maps>
float clEdge = 0.0, clCav = 1.0; vec3 clView = normalize(vViewPosition);
if (uClay > 0.0) {
  vec3 clA = abs(normalize(vClayN)); clA *= clA; clA *= clA; clA /= clA.x + clA.y + clA.z;
  vec3 clQ = vClayP / ${size.toFixed(2)};
  vec4 clX = texture2D(uClayT, clQ.zy), clY = texture2D(uClayT, clQ.xz + 0.37), clZ = texture2D(uClayT, clQ.xy + 0.71);
  vec3 clS = vec3(0.0, clX.y - 0.5, clX.x - 0.5) * clA.x + vec3(clY.x - 0.5, 0.0, clY.y - 0.5) * clA.y + vec3(clZ.x - 0.5, clZ.y - 0.5, 0.0) * clA.z;
  float clTint = dot(vec3(clX.b, clY.b, clZ.b), clA) - 0.5; clCav = dot(vec3(clX.a, clY.a, clZ.a), clA);
  // where the form curves away fast (true silhouettes, not flat ground seen at a slant), let the colour deepen toward its own shadow
  float clTurn = smoothstep(0.012, 0.07, length(fwidth(normal)));
  normal = normalize(normal + normalMatrix * clS * ${bump.toFixed(2)} * uClay);
  float clNv = clamp(dot(normal, clView), 0.0, 1.0);
  clEdge = (1.0 - smoothstep(0.12, 0.5, clNv)) * clTurn * uClay;
  diffuseColor.rgb *= 1.0 + uClay * (clTint * 0.75 - (1.0 - clCav) * 0.35) * ${Math.min(1, bump).toFixed(2)};
  float clL = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114)); diffuseColor.rgb = max(mix(vec3(clL), diffuseColor.rgb, 1.0 + 0.22 * uClay), 0.0); // plasticine pigments are rich
  roughnessFactor = mix(roughnessFactor, 0.52, 0.5 * uClay * (1.0 - metalnessFactor));
}
`;
const CLAY_LIGHT = `
#if NUM_DIR_LIGHTS > 0
if (uClay > 0.0) {
  vec3 clLd = directionalLights[0].direction, clLc = directionalLights[0].color; float clNl = dot(normal, clLd), clDi = 1.0 - metalnessFactor;
  float clWr = max(0.0, (clNl + 0.5) / 1.5); clWr *= clWr;
  outgoingLight += diffuseColor.rgb * clLc * max(0.0, clWr - max(clNl, 0.0)) * vec3(0.30, 0.13, 0.12);          // light bleeding through the clay
  float clNh = max(dot(normal, normalize(clLd + clView)), 0.0);
  outgoingLight += clLc * (diffuseColor.rgb * 0.16 + 0.012) * pow(clNh, 12.0) * clDi;                             // broad satin bloom
  float clSh = 1.0 - smoothstep(0.02, 0.32, dot(outgoingLight, vec3(0.299, 0.587, 0.114)));
  outgoingLight = mix(outgoingLight, outgoingLight * vec3(0.92, 0.80, 1.22) + vec3(0.010, 0.003, 0.026), clSh * 0.65); // violet shadows
  outgoingLight *= mix(vec3(1.0), vec3(0.40, 0.29, 0.44), clEdge * 0.85);                                        // soft own-colour outline
  float clRim = smoothstep(0.30, 0.46, 1.0 - clamp(dot(normal, clView), 0.0, 1.0)) * (1.0 - smoothstep(0.50, 0.70, 1.0 - clamp(dot(normal, clView), 0.0, 1.0)));
  outgoingLight += diffuseColor.rgb * vec3(1.0, 0.86, 0.62) * clRim * max(clNl * 0.6 + 0.4, 0.0) * 0.16 * clDi;     // thin lit lip just inside it
}
#endif
`;

/**
 * Patch a MeshStandardMaterial with world grading (desaturation until weather is restored), optional wind sway, rim light and
 * the claymation layer: fingerprint/kneaded micro-relief, warm wrap light, wet glints and the 12 fps boil (boil: 0 disables it).
 */
export function grade(mat, { sway = 0, amp = 0.4, rim = 0, boil = 1, print = 1.5, bump = 1.0 } = {}) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = G.uTime; sh.uniforms.uSat = G.uSat; sh.uniforms.uGust = G.uGust; sh.uniforms.uGustV = G.uGustV;
    sh.uniforms.uClay = G.uClay; sh.uniforms.uClayT = G.uClayT; sh.uniforms.uBoil = G.uBoil;
    sh.fragmentShader = 'uniform float uSat;\n' + CLAY_FRAG_PARS + sh.fragmentShader
      .replace('#include <normal_fragment_maps>', CLAY_NORMAL(print, bump))
      .replace('#include <opaque_fragment>',
      `${CLAY_LIGHT}
       float lumG = dot(outgoingLight, vec3(0.299,0.587,0.114));
       outgoingLight = mix(vec3(lumG), outgoingLight, uSat);
       ${rim ? 'outgoingLight += vec3(1.0,0.92,0.8) * pow(1.0 - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0), 3.0) * ' + rim.toFixed(2) + ';' : ''}
       #include <opaque_fragment>`);
    let vs = sh.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>
      {
        #ifdef USE_INSTANCING
          vClayP = transformed * length((modelMatrix * instanceMatrix)[0].xyz) + instanceMatrix[3].xyz * 0.37;
        #else
          vClayP = transformed * length(modelMatrix[0].xyz);
        #endif
        vClayN = objectNormal;
      }`);
    if (sway > 0) {
      vs = vs.replace('#include <begin_vertex>',
        `#include <begin_vertex>
        {
          #ifdef USE_INSTANCING
            vec4 wp0 = modelMatrix * instanceMatrix * vec4(0.,0.,0.,1.);
          #else
            vec4 wp0 = modelMatrix * vec4(0.,0.,0.,1.);
          #endif
          float hh = max(position.y,0.)/${sway.toFixed(3)}; hh = hh*hh;
          float ph = wp0.x*0.35 + wp0.z*0.27;
          vec3 off = vec3(sin(uTime*1.7+ph), 0., cos(uTime*1.3+ph*1.3))*${amp.toFixed(3)}*0.35;
          float gd = distance(wp0.xz, uGust.xz);
          float gf = smoothstep(uGust.w, 0., gd) * step(abs(wp0.y-uGust.y), 7.);
          off += vec3(uGustV.x, -0.15*length(uGustV.xz), uGustV.z) * gf * ${amp.toFixed(3)};
          transformed += off*hh*${sway.toFixed(3)};
        }`);
    }
    if (boil > 0 && !lite) vs = vs.replace('#include <project_vertex>', boilChunk(boil));
    sh.vertexShader = 'uniform float uTime; uniform vec4 uGust; uniform vec3 uGustV; uniform float uBoil; varying vec3 vClayP; varying vec3 vClayN;\n' + CLAY_NOISE + vs;
  };
  mat.customProgramCacheKey = () => 'clay2_' + [sway, amp, rim, boil, print, bump].join('_');
  return mat;
}
export function std(opts = {}, gopts) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, ...opts });
  return grade(m, gopts);
}
