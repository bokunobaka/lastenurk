// The beach of the book "Printsess Frida rannas": sand with ripples, a sea that breathes against it, dunes, the crab and the seagull.
// Sand and sea know the same height function (here and in the shaders), so the water finds its edge by itself.
import * as THREE from "three";
import { rand } from "./stage.js";
import { prop, many, rig } from "./models.js";
import { smooth, lerp, clamp } from "./princess.js";
import { V } from "./places.js";
import { sound } from "./sound.js";

const { sin, cos, PI, max, min, abs, sqrt, floor, exp } = Math;
const REST = -0.15; // the sea's level; the beach where people walk is at 0

// ---- shape of the coast. d > 0 = on land
let Z0 = { value: -3 };
export const shore = (x) => Z0.value - 19 * smooth(-7, -24, x) + 1.6 * smooth(3, 16, x) + 0.35 * sin(x * 0.55 + 0.6) + 0.12 * sin(x * 1.7);
const under = (d) => { const u = 1 - d; return max(-1.35, -0.075 * (u + sqrt(u * u + 0.25))); };
const dune = (x, z, d) => smooth(1.5, 8, d) * smooth(-6.2, -15, x) * (1.9 + 0.8 * sin(x * 0.5 + 1) + 0.6 * sin(z * 0.45 + x * 0.2)) + smooth(6, 14, z) * 0;
export const sandY = (x, z) => { const d = z - shore(x); return under(d) + dune(x, z, d); };
const SHORE = `
  uniform float uT, uZ0, uLevel, uFront, uFlood, uCrestZ, uCrest;
  float shore(float x) { return uZ0 - 19.0 * smoothstep(7.0, 24.0, -x) + 1.6 * smoothstep(3.0, 16.0, x) + 0.35 * sin(x * 0.55 + 0.6) + 0.12 * sin(x * 1.7); }
  float under(float d) { float u = 1.0 - d; return max(-1.35, -0.075 * (u + sqrt(u * u + 0.25))); }
  float hash2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float noise2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash2(i), hash2(i + vec2(1, 0)), f.x), mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), f.x), f.y); }`;
const U = { uT: { value: 0 }, uZ0: Z0, uLevel: { value: REST }, uFront: { value: -99 }, uFlood: { value: 0 }, uCrestZ: { value: -30 }, uCrest: { value: 0 }, uWetZ: { value: -99 }, uNight: { value: 0 },
  uShallow: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uDeep: { value: new THREE.Color() }, uSky: { value: new THREE.Color() }, uFoam: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() }, uGlowX: { value: new THREE.Vector3(0, 0, 0) } };

// ---- the waves: the same sums in JS (for boats and swimmers) and in the shader
const swell = (x, z, t, d) => (0.12 + 0.88 * smooth(0, 4.5, -d)) * (0.045 * sin(0.95 * z - 1.35 * t + 0.35 * x) + 0.035 * sin(0.55 * z + 0.85 * x - 1.05 * t) + 0.018 * sin(2.4 * x - 1.8 * z - 1.9 * t + 1.0));
/** how high the water stands at a place now */
export function seaY(x, z) {
  const t = U.uT.value, d = z - shore(x), a = U.uLevel.value + swell(x, z, t, d), f = U.uFlood.value * smooth(U.uFront.value, U.uFront.value - 2.6, z) - 0.02;
  const q = (z - U.uCrestZ.value) / 0.75;
  return max(a, U.uFlood.value > 0 ? f : -9) + U.uCrest.value * exp(-q * q);
}
const WAVES = `
  float swell(vec2 p, float d) { return (0.12 + 0.88 * smoothstep(0.0, 4.5, -d)) * (0.045 * sin(0.95 * p.y - 1.35 * uT + 0.35 * p.x) + 0.035 * sin(0.55 * p.y + 0.85 * p.x - 1.05 * uT) + 0.018 * sin(2.4 * p.x - 1.8 * p.y - 1.9 * uT + 1.0)); }
  float crestZ(float x) { return uCrestZ + 0.22 * sin(x * 0.9 + 1.0) + 0.1 * sin(x * 2.3); }
  float seaAt(vec2 p) { float d = p.y - shore(p.x), a = uLevel + swell(p, d), f = uFlood * smoothstep(uFront + 0.3 * sin(p.x * 1.3) + 0.12 * sin(p.x * 3.1), uFront - 2.6, p.y) - 0.02 - 9.0 * step(uFlood, 0.0001);
    float q = (p.y - crestZ(p.x)); q /= q > 0.0 ? 0.42 : 1.1; return max(a, f) + uCrest * (0.85 + 0.15 * sin(p.x * 1.7)) * exp(-q * q); }`;

let sandMat, seaMat;
function sandMaterial() {
  if (sandMat) return sandMat;
  sandMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96 });
  sandMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vW;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvW = position;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vW; uniform float uWetZ, uNight; ${SHORE} float wet_;`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        { float d = vW.z - shore(vW.x), far = distance(vW, cameraPosition), near_ = smoothstep(15.0, 4.0, far);
          float g1 = hash2(floor(vW.xz * 95.0)), g2 = hash2(floor(vW.xz * 41.0) + 7.0);
          diffuseColor.rgb *= 1.0 + near_ * ((g1 - 0.5) * 0.17 + (g2 > 0.965 ? -0.26 : 0.0) + (g2 < 0.03 ? 0.14 : 0.0));
          diffuseColor.rgb *= 0.95 + 0.10 * noise2(vW.xz * 0.9) + 0.05 * noise2(vW.xz * 4.0);
          wet_ = max(smoothstep(0.30, -0.05, d + 0.25 * noise2(vW.xz * vec2(1.4, 2.0))), smoothstep(uWetZ + 0.15, uWetZ - 0.35, vW.z + 0.3 * noise2(vW.xz * 1.7)));
          wet_ *= 1.0 - smoothstep(0.02, 0.4, vW.y);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.70, 0.62, 0.56), wet_ * 0.85); }`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.35, wet_);")
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        { float far = distance(vW, cameraPosition), k = smoothstep(19.0, 5.0, far) * (1.0 - 0.75 * wet_);
          vec2 p = vW.xz; float w = noise2(p * 0.55) * 3.2 + noise2(p * 1.7) * 0.8, a = noise2(p * 0.35 + 9.0);
          vec2 dir = normalize(vec2(0.28 * sin(p.x * 0.4), 1.0));
          float ph = dot(p, dir) * 27.0 + w * 3.0; // ripples the wind has drawn
          vec2 g = dir * cos(ph) * 0.17 * smoothstep(0.30, 0.62, a);
          vec2 q = p * 5.0; float e = 0.12; g += vec2(noise2(q + vec2(e, 0)) - noise2(q - vec2(e, 0)), noise2(q + vec2(0, e)) - noise2(q - vec2(0, e))) * 0.62;
          g += (vec2(hash2(floor(p * 95.0)), hash2(floor(p * 95.0) + 3.0)) - 0.5) * 0.22;
          normal = normalize(normal - (viewMatrix * vec4(g.x, 0.0, g.y, 0.0)).xyz * k); }`);
  };
  sandMat.customProgramCacheKey = () => "sand";
  return sandMat;
}
function seaMaterial() {
  if (seaMat) return seaMat;
  seaMat = new THREE.MeshStandardMaterial({ roughness: 0.2, transparent: true, envMapIntensity: 0.35 });
  seaMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\nvarying vec3 vW; ${SHORE} ${WAVES}`)
      .replace("#include <beginnormal_vertex>", "vec2 p_ = position.xz; float h_ = seaAt(p_); vec3 objectNormal = normalize(vec3(h_ - seaAt(p_ + vec2(0.06, 0.0)), 0.06, h_ - seaAt(p_ + vec2(0.0, 0.06))));")
      .replace("#include <begin_vertex>", "vec3 transformed = vec3(position.x, h_, position.z); vW = transformed;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vW; uniform vec3 uShallow, uMid, uDeep, uSky, uFoam, uGlow, uGlowX; uniform float uNight; ${SHORE} ${WAVES}
      float lace(vec2 p) { float a = abs(noise2(p) - 0.5), b = abs(noise2(p * 2.1 + 5.0) - 0.5); return smoothstep(0.13, 0.02, a) * 0.8 + smoothstep(0.10, 0.01, b) * 0.6; }`)
      .replace("#include <color_fragment>", `
        float d = vW.z - shore(vW.x), dp = vW.y - under(d), far = distance(vW, cameraPosition);
        if (dp < 0.002) discard;
        vec3 col = mix(uShallow, uMid, smoothstep(0.02, 0.55, dp)); col = mix(col, uDeep, smoothstep(2.0, 16.0, -d));
        col *= 0.93 + 0.14 * noise2(vW.xz * vec2(0.18, 0.5) + uT * 0.05);
        float n1 = noise2(vW.xz * 3.0 + vec2(uT * 0.12, -uT * 0.2)), foam = smoothstep(0.075, 0.018, dp + 0.05 * (n1 - 0.5));
        foam += lace(vW.xz * 2.6 + vec2(0.0, -uT * 0.16)) * smoothstep(0.24, 0.05, dp) * 0.75; // what the last wave left
        float w = -d + 0.5 * noise2(vec2(vW.x * 0.45, uT * 0.1)), s = w / 2.7 + uT * 0.16, band = fract(s), id = floor(s);
        float gap = smoothstep(0.30, 0.62, noise2(vec2(vW.x * 0.35 + id * 17.3, id * 3.1)));
        foam += (smoothstep(0.0, 0.07, band) * smoothstep(0.17, 0.07, band) * 0.95 + smoothstep(0.05, 0.12, band) * smoothstep(0.62, 0.12, band) * lace(vW.xz * 2.2) * 0.55) * gap * smoothstep(0.25, 1.0, w) * smoothstep(9.0, 3.5, w);
        float cz = vW.z - crestZ(vW.x); // the big wave: a white head, streaks down its front and behind it
        foam += smoothstep(0.06, 0.4, uCrest) * (smoothstep(-0.55, -0.05, cz) * smoothstep(0.30, 0.0, cz) + smoothstep(-2.4, -0.3, cz) * step(cz, 0.0) * lace(vW.xz * 2.4) * 0.8 + 0.5 * lace(vec2(vW.x * 3.5, vW.y * 4.0)) * step(0.0, cz) * smoothstep(1.2, 0.0, cz));
        foam += step(0.001, uFlood) * step(shore(vW.x), vW.z) * lace(vW.xz * 2.0 + uT * 0.1) * 0.8;
        foam = clamp(foam, 0.0, 1.0);
        vec3 V_ = normalize(cameraPosition - vW);
        vec2 p1 = vW.xz * vec2(1.6, 3.4) + vec2(uT * 0.25, uT * 0.5), p2 = vW.xz * vec2(4.0, 7.0) - vec2(uT * 0.4, -uT * 0.7); float e = 0.15, kf = smoothstep(45.0, 8.0, far);
        vec2 rip = (vec2(noise2(p1 + vec2(e, 0)) - noise2(p1 - vec2(e, 0)), noise2(p1 + vec2(0, e)) - noise2(p1 - vec2(0, e))) * 0.5 + vec2(noise2(p2 + vec2(e, 0)) - noise2(p2 - vec2(e, 0)), noise2(p2 + vec2(0, e)) - noise2(p2 - vec2(0, e))) * 0.32 * smoothstep(20.0, 5.0, far)) * (0.35 + 0.65 * kf);
        float fres = pow(1.0 - clamp(V_.y + rip.y * 0.9, 0.0, 1.0), 4.0);
        col = mix(col, uSky, fres * 0.55);
        // light on the water: a path below the sun or the moon, and glints that come and go
        float path = exp(-pow((vW.x - uGlowX.x - (vW.z + 30.0) * uGlowX.y) / uGlowX.z, 2.0)) * smoothstep(0.30, 0.75, noise2(vW.xz * vec2(0.7, 3.2) + vec2(uT * 0.3, uT * 0.8)) * 0.65 + noise2(vW.xz * vec2(2.0, 8.0) - vec2(uT * 0.5, uT)) * 0.45);
        vec2 cell = floor(vW.xz * vec2(5.0, 9.0)); float tw = hash2(cell), gl = pow(max(0.0, sin(uT * (0.8 + tw) + tw * 80.0)), 24.0) * step(0.86, hash2(cell + 9.0)) * smoothstep(0.42, 0.1, length(fract(vW.xz * vec2(5.0, 9.0)) - 0.5));
        diffuseColor.rgb = mix(col, uFoam, foam);
        diffuseColor.a = max(smoothstep(0.0, 0.03, dp) * mix(0.42, 0.95, smoothstep(0.0, 0.75, dp)), foam);`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.9, foam);")
      .replace("#include <normal_fragment_maps>", "normal = normalize(normal - (viewMatrix * vec4(rip.x, 0.0, rip.y, 0.0)).xyz * (1.0 - 0.6 * foam));")
      .replace("#include <opaque_fragment>", "outgoingLight += (uGlow * path * 0.9 + uFoam * gl * 0.55) * (1.0 - foam);\n#include <opaque_fragment>")
      .replace("#include <fog_fragment>", "gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, 0.5 * smoothstep(fogNear, fogFar, vFogDepth));");
  };
  seaMat.customProgramCacheKey = () => "sea";
  return seaMat;
}

const LOOKS = {
  day: { sand: ["#f3dcae", "#e6c892"], sea: ["#a9efe6", "#4ccbe0", "#2a8fd8"], sky: "#cfeaff", foam: "#ffffff", glow: "#fff6d0", path: [8, 0.0, 5] },
  gold: { sand: ["#f3d7a6", "#e4c08a"], sea: ["#b4ecdc", "#58c4d2", "#3b86cc"], sky: "#ffe6c6", foam: "#fffaf0", glow: "#ffe2a0", path: [6, 0, 5] },
  sunset: { sand: ["#efc79a", "#dda983"], sea: ["#f2b7a4", "#a77fc0", "#5d5cb4"], sky: "#ff9f8a", foam: "#ffe9de", glow: "#ffa84a", path: [0, 0, 2.6] },
  night: { sand: ["#b7a6ae", "#9d8ca0"], sea: ["#6f86c8", "#3f56a6", "#232c74"], sky: "#5a4f9e", foam: "#d9defa", glow: "#cfd6ff", path: [0, 0, 2.4] },
};

let sandGeo, seaGeo;
const warp = (g, fx, fz) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { p.setX(i, fx(p.getX(i))); p.setZ(i, fz(p.getZ(i))); } return g; };

/** the whole beach. z0 = where the water begins (in the middle); boat, light(house), shells, grass... Gives back what can move */
export function beach(p, { z0 = -3, seed = 1, clouds = 6, boat = [7, -21], light = [-12.5, -31], shells = 34, clear = 2.6, sun = [-15, 14], gulls = 2, look = LOOKS[p.light] ? p.light : "day" } = {}) {
  const L = LOOKS[look], r = rand(seed);
  Z0.value = z0;
  Object.assign(U.uFront, { value: -99 }); U.uFlood.value = 0; U.uCrest.value = 0; U.uCrestZ.value = -30; U.uWetZ.value = -99; U.uNight.value = look === "night" ? 1 : 0;
  U.uShallow.value.set(L.sea[0]); U.uMid.value.set(L.sea[1]); U.uDeep.value.set(L.sea[2]); U.uSky.value.set(L.sky); U.uFoam.value.set(L.foam); U.uGlow.value.set(L.glow); U.uGlowX.value.set(...L.path);
  // sand: closely woven near the reader
  sandGeo ??= warp(new THREE.PlaneGeometry(2, 2, 150, 130).rotateX(-PI / 2), (x) => x * (14 + 34 * x * x), (z) => (z < 0 ? -z * z * 40 + z * 8 : z * 13));
  const g = sandGeo.clone(), q = g.attributes.position, col = new Float32Array(q.count * 3), a = new THREE.Color(L.sand[0]), b = new THREE.Color(L.sand[1]), c = new THREE.Color();
  for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i); q.setY(i, sandY(x, z)); c.copy(a).lerp(b, clamp(0.45 + 0.35 * sin(x * 0.6 + sin(z * 0.5) * 1.5) + 0.25 * sin(z * 0.9 + x * 0.2))).toArray(col, i * 3); }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const sand = p.add(new THREE.Mesh(g, sandMaterial())); sand.receiveShadow = true; p.trash.push(g);
  seaGeo ??= warp(new THREE.PlaneGeometry(2, 2, 110, 170).rotateX(-PI / 2), (x) => x * (18 + 52 * x * x), (z) => { const k = (1 - z) / 2; return -(k * 9 + 82 * k ** 4); });
  const sg = seaGeo.clone().translate(0, 0, z0 + 6.5), sea = p.add(new THREE.Mesh(sg, seaMaterial()));
  sea.receiveShadow = true; sea.frustumCulled = false; sea.renderOrder = -1; p.trash.push(sg);
  const S = { sea, sand, U, calm: 1, extra: 0 };
  p.tick((t) => { U.uT.value = t + 20; U.uLevel.value = REST + S.extra + 0.042 * S.calm * sin(t * 0.85) + 0.012 * sin(t * 1.9 + 1); });

  // the back: clouds, a sailing boat, the lighthouse, seagulls far away
  if (look !== "night") p.sky(clouds, r);
  if (sun && look === "day") { 
    p.puff(sun[0], sun[1], -60, 19, "#ffe9a8", 0.5); const m = new THREE.MeshBasicMaterial({ color: "#ffe071", fog: false, toneMapped: false }), g = new THREE.CircleGeometry(2.5, 48), o = p.add(new THREE.Mesh(g, m)); p.trash.push(m, g);
    o.position.set(sun[0], sun[1], -59); let t0 = -9; p.tick((t) => { o.scale.setScalar(1 + 0.03 * sin(t * 1.3) + 0.15 * max(0, 1 - (t - t0)) * sin((t - t0) * 9)); }); p.tap(o, () => { t0 = p.t; sound.magic(); p.glitter(V(sun[0] * 0.33, 5.2, -17), 30, 2.5, null, 0.5); });
  }
  if (boat) {
    const o = p.prop("sailboat", boat[0], 0, boat[1], 1.35, 0.25); let t0 = -9; S.boat = o; o.traverse((m) => { m.castShadow = false; });
    p.tap(o, () => { t0 = p.t; sound.toot(); p.glitter(o.position.clone().add(V(0, 2.5, 1)), 24, 2, null, 0.35); });
    p.tick((t) => { const x = boat[0] - t * 0.10, k = max(0, 1 - (t - t0) / 2); o.position.set(x, seaY(x, boat[1]) + 0.02 + 0.1 * abs(sin((t - t0) * 5)) * k, boat[1]); o.rotation.set(0.05 * sin(t * 1.1), PI + 0.3, 0.05 * sin(t * 0.9 + 1) + 0.16 * k * sin((t - t0) * 6)); });
  }
  if (light) { const o = p.prop("lighthouse", light[0], -0.1, light[1], 1.15); o.traverse((m) => { m.castShadow = false; }); p.tap(o, () => { sound.chime(); p.glitter(o.position.clone().add(V(0, 5.6, 1)), 30, 3, null, 0.6); }); }
  if (gulls) {
    for (let i = 0; i < gulls; i++) { const o = gull(p, { size: 1.5, fly: true }); p.tick((t) => { const a = t * 0.17 + i * 2.3; o.group.position.set(3 + sin(a) * 11, 6.0 + i * 0.9 + sin(t * 0.6 + i) * 0.5, -19 + cos(a) * 5 - i * 3); o.group.rotation.set(0, a + PI / 2, 0.22); o.flap = 0.5 + 0.5 * sin(t * 0.5 + i * 2); }); }
  }
  // dunes with grass, shells and pebbles lying about
  const put = (n, f, ok) => { const out = []; for (let i = 0; i < n * 12 && out.length < n; i++) { const [x, z, s] = f(); if (ok(x, z)) out.push([x, sandY(x, z) - 0.02, z, s, r() * 6.28]); } return out; };
  p.add(many("duneGrass", put(95, () => [lerp(-24, -6.6, r() ** 0.7), lerp(-19, 3.5, r()), lerp(1.0, 2.0, r())], (x, z) => z - shore(x) > 3.2), { shadow: false }));
  const lie = (x, z) => { const d = z - shore(x); return d > 0.3 && Math.hypot(x / 1.4, z - 0.4) > clear && x > -7; };
  ["shellCream", "shellPeach", "shellLilac", "shellPink", "pebbleGrey", "pebbleWhite", "pebbleRose", "pebbleBlue"].forEach((n, i) => { const l = put(i < 4 ? shells / 8 : shells / 5, () => [lerp(-7, 7, r()), i % 2 ? lerp(z0 + 0.3, z0 + 1.6, r()) : lerp(z0 + 0.3, 4.2, r()), lerp(0.7, 1.15, r())], lie).map(([x, y, z, s, a_]) => [x, y + 0.02, z, s, a_]); if (l.length) p.add(many(n, l, { shadow: false })); });
  // the sea glitters
  if (look === "day" || look === "gold") p.jewels(p.scene, 12, { points: Array.from({ length: 70 }, () => { const z = z0 - 1.5 - r() * 13; return [lerp(-1, 1, r()) * (7 - z * 0.5), 0.02, z]; }), size: 0.42 });
  // a tap on the water splashes, a tap on the sand leaves a star
  const plane = new THREE.Plane(V(0, 1, 0), 0.1);
  p.miss = (ray) => {
    const at = ray.intersectPlane(plane, V(0, 0, 0));
    if (!at || at.z < -34) return;
    if (at.z < shore(at.x)) { sound.splash(); drops(p, at.setY(seaY(at.x, at.z)), 14, 1 + abs(at.z) * 0.05); ring(p, at.x, at.z); }
    else { sound.crunch(); puffs(p, at.setY(0.03), 6, 0.25); p.glitter(at, 5, 0.6); }
  };
  return S;
}

/** drops of water that jump up */
export function drops(p, at, n = 14, k = 1, wide = 1) {
  dropGeo ??= new THREE.SphereGeometry(1, 7, 5); dropMat ??= new THREE.MeshStandardMaterial({ color: "#d9f6ff", roughness: 0.15, emissive: "#7fcdf0", emissiveIntensity: 0.35 });
  if (p.bits.length > 380) return;
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(dropGeo, dropMat), a = Math.random() * 6.28, v = V(cos(a) * 0.9 * wide, 1.7 + Math.random() * 1.9, sin(a) * 0.7 * wide).multiplyScalar(k * (0.55 + Math.random() * 0.5)), s = (0.016 + Math.random() * 0.030) * (0.6 + 0.4 * k), life = 0.75 + Math.random() * 0.35;
    m.position.copy(at); m.scale.setScalar(s); p.scene.add(m);
    const b = { m, life, own: [] }; b.step = (dt) => { v.y -= dt * 5.5; m.position.addScaledVector(v, dt); m.scale.set(s, s * (1 + min(1, abs(v.y) * 0.25)), s).multiplyScalar(min(1, b.life * 4)); };
    p.bits.push(b);
  }
  for (let i = 0; i < n / 5; i++) { const o = p.puff(at.x, at.y + 0.05, at.z, 0.1, "#ffffff", 0.7), a = Math.random() * 6.28, life = 0.55 + Math.random() * 0.3, b = { m: o, life, own: [o.material] }; b.step = (dt) => { const q = 1 - b.life / life; o.position.x += cos(a) * dt * 0.6 * k; o.position.y += dt * (1.2 - 2.4 * q) * k; o.scale.setScalar((0.2 + 0.45 * q) * k); o.material.opacity = 0.65 * (1 - q); }; p.bits.push(b); }
}
let dropGeo, dropMat, ringGeo;
/** a ring that runs outwards on the water */
export function ring(p, x, z, s = 1) {
  ringGeo ??= new THREE.RingGeometry(0.86, 1, 40).rotateX(-PI / 2);
  const mat = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.6, depthWrite: false, fog: false }), m = new THREE.Mesh(ringGeo, mat), life = 1.6, b = { m, life, own: [mat] };
  m.position.set(x, seaY(x, z) + 0.03, z); m.scale.setScalar(0.05); p.scene.add(m);
  b.step = () => { const k = 1 - b.life / life; m.scale.setScalar(s * (0.12 + 0.85 * k)); m.position.y = seaY(x, z) + 0.035; mat.opacity = 0.6 * (1 - k); };
  p.bits.push(b);
}
/** flying sand */
export function puffs(p, at, n = 8, s = 0.4, v = 1.0) {
  for (let i = 0; i < n; i++) {
    const m = p.puff(at.x, at.y, at.z, 0.01, i % 2 ? "#f1d6a2" : "#e2bf86", 0.9), a = Math.random() * 6.28, d = V(cos(a) * v, 0.5 + Math.random() * v * 1.1, sin(a) * v * 0.6), life = 0.55 + Math.random() * 0.4, b = { m, life, own: [m.material] };
    b.step = (dt) => { d.y -= dt * 3.2; m.position.addScaledVector(d, dt); const k = b.life / life; m.scale.setScalar(s * (1.15 - k * 0.6)); m.material.opacity = 0.85 * k; };
    p.bits.push(b);
  }
}
/** bare footprints along points [x, z]; upTo(t) 0..1 = how many are there already */
export function steps(p, pts, { step = 0.27, wide = 0.075, size = 1, upTo = null, night = false } = {}) {
  const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => V(x, 0, z))), n = max(2, floor(c.getLength() / step)), q = V(0, 0, 0), d = V(0, 0, 0), g = new THREE.SphereGeometry(1, 12, 6), m = new THREE.MeshStandardMaterial({ color: night ? "#6d6188" : "#c79d64", roughness: 1 });
  const im = p.add(new THREE.InstancedMesh(g, m, n * 3)), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = V(0, 1, 0);
  for (let i = 0; i < n; i++) {
    c.getPointAt(i / n, q); c.getTangentAt(i / n, d);
    const s = i % 2 ? 1 : -1, x = q.x + d.z * wide * s, z = q.z - d.x * wide * s, a = Q.setFromAxisAngle(Y, Math.atan2(d.x, d.z));
    [[-0.045, 0.034, 0.042], [0.05, 0.045, 0.052], [0.115, 0.036, 0.016]].forEach(([f, w, l], j) => im.setMatrixAt(i * 3 + j, M.compose(V(x + d.x * f * size, sandY(x, z) + 0.004, z + d.z * f * size), a, V(w * size, 0.006, l * size))));
  }
  im.receiveShadow = true; p.trash.push(g, m);
  if (upTo) p.tick((t) => { im.count = Math.round(clamp(upTo(t)) * n) * 3; });
  return c;
}

// ---- animals
function critter(p, name, { x = 0, y = 0, z = 0, turn = 0, size = 1 } = {}) {
  const group = p.add(new THREE.Group()), body = rig(name), b = {}, rest = {};
  group.position.set(x, y, z); group.rotation.y = turn; group.scale.setScalar(size); group.add(body);
  body.traverse((o) => { if (o.isBone) { b[o.name] = o; rest[o.name] = o.position.clone(); } });
  const reset = () => { for (const n in b) { b[n].rotation.set(0, 0, 0); b[n].position.copy(rest[n]); b[n].scale.set(1, 1, 1); } };
  return { group, body, b, rest, reset };
}
/** the red crab. Set walk (0..1, sideways), wave, laugh, look [x, y], up (legs tucked in under a stone = 0) */
export function crab(p, o = {}) {
  const C = Object.assign(critter(p, "crab", o), { walk: 0, wave: 0, laugh: 0, look: [0, 0], happy: 0, pace: 1 }), now = { walk: 0, wave: 0, laugh: 0 }; let hop = -9;
  C.jump = () => { hop = p.t; };
  p.tap(C.group, () => { hop = p.t; sound.tick(); p.hearts(C.group.position.clone().add(V(0, 0.45, 0)), "❤️", 2); C.happy = p.t + 1.2; });
  const upd = (t, dt) => {
    const { b, rest } = C, e = 1 - exp(-dt * 8); for (const k in now) now[k] += (C[k] - now[k]) * e;
    C.reset();
    const w = now.walk, glad = t < C.happy ? 1 : now.laugh, ph = t * 15 * C.pace, k = clamp((t - hop) / 0.5);
    b.body.position.y += 0.012 * sin(t * 2.2) + 0.018 * abs(sin(ph)) * w + (k < 1 ? 4 * k * (1 - k) * 0.24 : 0); b.body.rotation.z = 0.05 * sin(ph) * w + 0.06 * sin(t * 1.3) * (1 - w); b.body.rotation.y = 0.1 * sin(t * 0.7) * (1 - w);
    for (const [n, s] of [["L", 1], ["R", -1]]) {
      for (let i = 1; i < 4; i++) { const f = ph + i * 2.1 + (s > 0 ? 0 : 1.2); b[`leg${n}${i}`].rotation.set(0, 0.12 * cos(f) * w, s * (0.30 * max(0, sin(f)) * w - 0.10 * cos(f) * w + (k < 1 ? -0.4 * sin(k * PI) : 0))); }
      const wv = now.wave * (0.5 + 0.5 * sin(t * 7 + (s > 0 ? 0 : 2)));
      b[`claw${n}`].rotation.set(0.08 * sin(t * 1.9 + s), 0, s * (0.28 * wv + 0.08 * sin(t * 1.6 + s)) + s * 0.25 * glad); b[`claw${n}`].position.y += 0.02 * wv;
      b[`pinch${n}`].rotation.z = -s * (0.10 + 0.30 * max(0, sin(t * (glad || now.wave ? 11 : 2.4) + s)));
      const blink = (t + 1.3) % 3.7 < 0.14 ? 0.12 : 1; b[`eye${n}`].rotation.set(0.05 * sin(t * 1.7 + s) + C.look[1], C.look[0], -s * 0.06 + 0.06 * sin(t * 2.3 + s * 0.6)); b[`eye${n}`].scale.y = blink < 1 ? 0.82 : 1;
    }
    b.smile.scale.setScalar(glad > 0.4 ? 0.001 : 1); b.laugh.scale.setScalar(glad > 0.4 ? 1 + 0.12 * sin(t * 12) : 0.001);
  };
  p.tick(upd); return C;
}
/** the seagull. fly = wings spread; call, peck, walk (0..1), look [turn, up] */
export function gull(p, o = {}) {
  const G = Object.assign(critter(p, "gull", o), { fly: o.fly ?? false, flap: 1, call: 0, peck: 0, walk: 0, look: [0, 0], tilt: 0 }), now = { call: 0, peck: 0, walk: 0, tilt: 0, lx: 0, ly: 0 }; let hop = -9;
  G.group.traverse((m) => { if (o.fly) m.castShadow = false; });
  G.jump = () => { hop = p.t; };
  p.tap(G.group, () => { hop = p.t; sound.gull(); p.floatUp("♪", G.group.position.clone().add(V(0, 0.7 * G.group.scale.x, 0.2)), 0.35); });
  p.tick((t, dt) => {
    const { b } = G, e = 1 - exp(-dt * 8); for (const k of ["call", "peck", "walk", "tilt"]) now[k] += (G[k] - now[k]) * e; now.lx += (G.look[0] - now.lx) * e; now.ly += (G.look[1] - now.ly) * e;
    G.reset();
    const k = clamp((t - hop) / 0.7), air = k < 1, open = G.fly || air, f = G.fly && !air ? sin(t * 8.5) * G.flap : sin((t - hop) * 24), w = now.walk, ph = t * 11;
    for (const [n, s] of [["L", 1], ["R", -1]]) {
      b[`fold${n}`].scale.setScalar(open ? 0.001 : 1); b[`wing${n}`].scale.setScalar(open ? 1 : 0.001);
      b[`wing${n}`].rotation.set(0, 0, s * (0.12 + 0.55 * f)); b[`tip${n}`].rotation.set(0, s * 0.15, s * (-0.12 + 0.5 * sin(t * 8.5 - 0.9) * G.flap));
      b[`leg${n}`].rotation.x = G.fly ? 1.35 : s * sin(ph) * 0.5 * w; b[`leg${n}`].scale.y = G.fly ? 0.7 : 1;
    }
    if (air && !G.fly) b.body.position.y += 4 * k * (1 - k) * 0.35;
    b.body.position.y += G.fly ? 0.02 * -f : abs(cos(ph)) * 0.012 * w; b.body.rotation.x = G.fly ? 0.18 : 0.04 * sin(t * 1.8) + 0.55 * now.peck; b.body.rotation.z = 0.08 * sin(ph) * w;
    b.head.rotation.set(-0.35 * now.call + 0.5 * now.peck + now.ly + 0.10 * sin(ph * 2) * w - (G.fly ? 0.18 : 0), now.lx, now.tilt + 0.05 * sin(t * 1.4)); b.jaw.rotation.x = 0.55 * max(now.call * abs(sin(t * 8)), air ? 0.7 : 0);
    b.tail.rotation.set(0, 0.15 * sin(t * 3) * (1 - w), 0);
  });
  return G;
}

// ---- things that several pages have
/** sun shade and what lies under it */
export function camp(p, x, z, { name = "beachShade", s = 0.92, turn = 0, lean = 0.05 } = {}) {
  const o = p.prop(name, x, 0, z, s, turn); let t0 = -9;
  p.tap(o, () => { t0 = p.t; sound.puff(); p.glitter(V(x, 2.2 * s, z + 0.8), 18, 1.4); });
  p.tick((t) => { const k = clamp((t - t0) / 1.4); o.rotation.set(0.012 * sin(t * 1.1), turn + (k < 1 ? k * k * (3 - 2 * k) * PI * 2 : 0), lean + 0.012 * sin(t * 0.8)); });
  return o;
}
/** the sandcastle, in pieces that a page may let grow (parts[name].k = 0..1) or sink */
export function castle(p, x, z, s = 1, { grown = 1, turn = 0, parent = null, taps = true } = {}) {
  const g = new THREE.Group(); (parent ?? p.scene).add(g); g.position.set(x, 0, z); g.scale.setScalar(s); g.rotation.y = turn;
  const parts = {}, add = (k, n, px = 0, py = 0, pz = 0, a = 0) => { const o = prop(n); o.position.set(px, py, pz); o.rotation.y = a; o.userData.home = o.position.clone(); o.userData.a = a; g.add(o); parts[k] = o; return o; };
  add("moat", "sandMoat"); add("water", "moatWater"); add("wall", "sandWall", 0, 0.04, 0);
  add("t1", "sandTower", -0.68, 0.04, 0.5, 0.1); add("t2", "sandTowerCone", 0.68, 0.04, 0.5, -0.1); add("t3", "sandTowerCone", -0.68, 0.04, -0.5, 0.5); add("t4", "sandTower", 0.68, 0.04, -0.5, 0.4);
  add("keep", "sandKeep", 0, 0.04, -0.02); add("flag", "sandFlag", 0, 1.27, -0.02);
  const C = { group: g, parts, k: Object.fromEntries(Object.keys(parts).map((n) => [n, grown])) };
  p.tick((t) => { for (const n in parts) { const o = parts[n], k = C.k[n]; o.visible = k > 0.004; const e = k < 1 ? k + 0.10 * sin(k * PI * 2) * (1 - k) : 1; o.scale.set(lerp(0.8, 1, e), max(0.004, e), lerp(0.8, 1, e)); } parts.flag.rotation.y = 0.35 * sin(t * 1.9) + 0.2 * sin(t * 3.1); });
  if (taps) p.tap(g, () => { sound.chime(); p.glitter(g.localToWorld(V(0, 1.4, 0.3)), 26, 1.6); });
  return C;
}
/** somebody kneels: amount(t) 0..1; k > 1: also bends forward */
export function kneel(d, amount, bend = 0.12) {
  d.extra = (R, me, t) => { const k = typeof amount === "function" ? amount(t) : amount; if (k <= 0) return; me.body.position.y -= 0.262 * k; for (const n of ["L", "R"]) { R(`leg${n}`, 0.06 * k, 0, (n === "L" ? 1 : -1) * 0.12 * k); R(`shin${n}`, 1.52 * k); R(`foot${n}`, 1.1 * k); } R("spine", bend * k); };
  return d;
}
const tmp = V(0, 0, 0);
/** an arm position for `arms`: the hand goes to a point of the world (given by f(v)) */
export const to = (d, side, f) => () => { f(tmp); d.body.worldToLocal(tmp); return [tmp.x * (side === "L" ? 1 : -1), tmp.y, tmp.z]; };
