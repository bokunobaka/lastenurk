// Colours of the dinosaurs. The Blender models carry a "zone" attribute (how much of a vertex is main / dark / belly, and its shade),
// so any palette can be baked into a new colour attribute; the player's 14 skins also get a pattern drawn by the material.
import * as THREE from 'three';
import { MATERIALS } from './assets.js';

const found = import.meta.glob('./assets/cast.json', { eager: true, import: 'default' });
/** default palette, height and hat seat of each model, written by the Blender build */
export const CAST = Object.values(found)[0] ?? {};

const c1 = new THREE.Color();
const white = new THREE.Color(0xfffaf0);
const hex = (c) => '#' + c1.set(c).getHexString();

/** fills in what a palette leaves out: { main, dark (or accent), belly } */
export function palette(model, { main, accent, dark = accent, belly } = {}) {
  const base = CAST[model];
  if (!base) return null;
  if (main === undefined && dark === undefined && belly === undefined) return base;
  let d = dark;
  let b = belly;
  if (main !== undefined) {
    d ??= '#' + c1.set(main).offsetHSL(0, 0.04, -0.16).getHexString();
    b ??= '#' + c1.set(main).lerp(white, 0.72).getHexString();
  }
  return { main: hex(main ?? base.main), dark: hex(d ?? base.dark), belly: hex(b ?? base.belly) };
}

/** the same geometry with other colours: only the colour attribute is new, and each look is made once */
export function recolour(geo, model, pal) {
  const zone = geo.attributes._zone;
  const base = CAST[model];
  if (!zone || !base || pal === base) return geo;
  const looks = (geo.userData.looks ??= new Map());
  const key = `${pal.main}${pal.dark}${pal.belly}`;
  if (looks.has(key)) return looks.get(key);
  const diff = ['main', 'dark', 'belly'].map((k) => {
    const from = new THREE.Color(base[k]);
    const to = new THREE.Color(pal[k]);
    return [to.r - from.r, to.g - from.g, to.b - from.b];
  });
  const old = geo.attributes.color;
  const n = old.count;
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const w = zone.getW(i);
    const a = zone.getX(i) * w;
    const b = zone.getY(i) * w;
    const c = zone.getZ(i) * w;
    out[i * 3] = Math.max(0, old.getX(i) + a * diff[0][0] + b * diff[1][0] + c * diff[2][0]);
    out[i * 3 + 1] = Math.max(0, old.getY(i) + a * diff[0][1] + b * diff[1][1] + c * diff[2][1]);
    out[i * 3 + 2] = Math.max(0, old.getZ(i) + a * diff[0][2] + b * diff[1][2] + c * diff[2][2]);
  }
  const g = share(geo);
  g.setAttribute('color', new THREE.BufferAttribute(out, 3));
  looks.set(key, g);
  return g;
}

function share(geo) {
  const g = new THREE.BufferGeometry();
  g.setIndex(geo.index);
  for (const [k, a] of Object.entries(geo.attributes)) g.setAttribute(k, a);
  g.boundingBox = geo.boundingBox;
  g.boundingSphere = geo.boundingSphere;
  g.userData = { ...geo.userData, shared: true, looks: undefined };
  return g;
}

// ------------------------------------------------------------------ the player's skins
// `css` = a small preview for a button (background)
const dots = (c, bg, r = 4, step = 14) => `radial-gradient(circle, ${c} ${r}px, transparent ${r + 1}px) 0 0/${step}px ${step}px, ${bg}`;
const lines = (a, b, w = 7, deg = 115) => `repeating-linear-gradient(${deg}deg, ${a} 0 ${w}px, ${b} ${w}px ${w * 2}px)`;
export const SKINS = [
  { main: 0x6fcb5c, belly: 0xfff0b0, accent: 0xff9f43, pattern: 'stripes', ink: 0x3f9f45, css: lines('#6fcb5c', '#4fae4c') }, // 0 green: leafy stripes
  { main: 0x4ba3f5, belly: 0xe6f6ff, accent: 0xffd23f, pattern: 'waves', ink: 0x9fdcff, css: lines('#4ba3f5', '#9fdcff', 6, 180) }, // 1 blue: sea waves
  { main: 0xff9238, belly: 0xffeac6, accent: 0x7a4bd1, pattern: 'tiger', ink: 0x5a2c5e, css: lines('#ff9238', '#5a2c5e', 6) }, // 2 orange: tiger
  { main: 0xa77bf0, belly: 0xefe4ff, accent: 0x5be3a0, pattern: 'stars', ink: 0xffe46b, css: dots('#ffe46b', '#a77bf0') }, // 3 purple: yellow stars
  { main: 0xff8fc7, belly: 0xffeaf4, accent: 0xff4f86, pattern: 'hearts', ink: 0xf0306f, css: dots('#f0306f', '#ff8fc7') }, // 4 pink: hearts
  { main: 0xe08a2a, belly: 0xfff3c4, accent: 0xff6b6b, pattern: 'giraffe', ink: 0xffe38a, css: dots('#e08a2a', '#ffe38a', 6, 15) }, // 5 sunny: giraffe
  { main: 0xf0453f, belly: 0xffdccb, accent: 0x2a2440, pattern: 'dots', ink: 0x2a2440, css: dots('#2a2440', '#f0453f') }, // 6 red: ladybird
  { main: 0x2fc4b8, belly: 0xdcfff6, accent: 0xff8ac0, pattern: 'scales', ink: 0x7c6bf0, css: `radial-gradient(circle at 50% 0, #7fe9dc 6px, #1f9fa8 7px, transparent 8px) 0 0/14px 9px, #2fc4b8` }, // 7 teal: shiny fish scales
  { main: 0xa9dcff, belly: 0xffffff, accent: 0x4d9bf0, pattern: 'ice', ink: 0xffffff, css: 'conic-gradient(from 20deg, #fff, #9fd6ff, #e8f8ff, #7fc0ff, #fff)' }, // 8 ice: frost that sparkles
  { main: 0xffbf2e, belly: 0xfff0b0, accent: 0xff7a2f, pattern: 'gold', ink: 0xfff6c8, css: 'linear-gradient(135deg, #c97f10, #ffd23f 35%, #fffbe0 48%, #ffc62e 60%, #b86f0c)' }, // 9 gold
  { main: 0x43303f, belly: 0xff8a3a, accent: 0xffb52e, pattern: 'lava', lash: 0xffc070, ink: 0xff6a14, css: 'repeating-conic-gradient(#43303f 0 20deg, #ff7a1a 23deg 26deg, #43303f 29deg 60deg)' }, // 10 lava: glowing cracks
  { main: 0x2a2f86, belly: 0xa9a6ff, accent: 0xffe066, pattern: 'galaxy', lash: 0xfff0b8, ink: 0xe05ad0, css: 'radial-gradient(circle at 30% 30%, #fff 1.5px, transparent 2.5px), radial-gradient(circle at 70% 60%, #ffe066 2px, transparent 3px), radial-gradient(circle at 60% 30%, #c04fd0, #2a2f86 60%, #161a55)' }, // 11 night: galaxy
  { main: 0xff8fcb, belly: 0xc9f5ff, accent: 0xffe35a, pattern: 'candy', ink: 0xffffff, css: lines('#ff8fcb', '#fff', 7, 135) }, // 12 candy swirl
  { main: 0x6f9a3c, belly: 0xdbe6a4, accent: 0xa8642f, pattern: 'camo', ink: 0x3f6b2c, css: 'radial-gradient(circle at 25% 35%, #3f6b2c 9px, transparent 10px), radial-gradient(circle at 75% 70%, #8a6a3a 10px, transparent 11px), radial-gradient(circle at 70% 20%, #a9c45a 8px, transparent 9px), #6f9a3c' }, // 13 jungle
];

const NOISE = /* glsl */ `
varying vec3 vRest; varying vec4 vZone; uniform vec3 uInk; uniform float uTime;
float h1(vec3 p){ p = fract(p*.3183099+.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
vec3 h3(vec3 p){ return vec3(h1(p), h1(p+19.7), h1(p+47.3)); }
float vn(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ return vn(p)*.55+vn(p*2.1+3.)*.3+vn(p*4.3+7.)*.15; }
// nearest two cell points: distance to the nearest, distance to the border, and the cell's own number
vec3 cells(vec3 p, float jitter){ vec3 i=floor(p), f=fract(p); float a=9., b=9., id=0.;
  for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) for(int z=-1;z<=1;z++){ vec3 g=vec3(x,y,z), o=.5+(h3(i+g)-.5)*jitter; float d=length(g+o-f);
    if(d<a){ b=a; a=d; id=h1(i+g+5.); } else if(d<b) b=d; } return vec3(a,b-a,id); }
float star(vec2 p){ float a=atan(p.x,p.y), k=6.2831853/5.; a=abs(mod(a+k*.5,k)-k*.5); vec2 q=length(p)*vec2(sin(a),cos(a)); vec2 e=vec2(.2245,.309)*1.2; // a chubby star of radius 1
  vec2 t=vec2(0.,1.), n=normalize(vec2(t.y-e.y, e.x)); return dot(q-t,n)-.03; }
float heart(vec2 p){ p.x=abs(p.x); p.y+=.5; if(p.y+p.x>1.) return length(p-vec2(.25,.75))-.3535534; return sqrt(min(dot(p-vec2(0.,1.),p-vec2(0.,1.)), dot(p-.5*max(p.x+p.y,0.),p-.5*max(p.x+p.y,0.))))*sign(p.x-p.y); }
// a sticker on the skin: where the point is on a flat plate laid at c (both sides of the body at once)
vec3 plate(vec3 c, vec3 n, float r, float turn){ vec3 q=vec3(abs(vRest.x),vRest.yz)-c; n=normalize(n); vec3 u=normalize(cross(vec3(0,1,0),n)), v=cross(n,u);
  float s=sin(turn), k=cos(turn); vec2 w=vec2(dot(q,u),dot(q,v))/r; return vec3(k*w.x-s*w.y, s*w.x+k*w.y, step(abs(dot(q,n)), r*1.5)); }
`;
// where the stickers sit on Rex: place, which way it looks, size, turn
const PLATES = [
  [[0.41, 0.93, -0.16], [1, 0, -0.35], 0.155, 0.2], [[0.36, 0.66, -0.36], [0.8, 0, -0.8], 0.11, -0.4], [[0.44, 1.76, -0.13], [1, 0.1, -0.5], 0.15, -0.3],
  [[0.26, 2.06, -0.1], [0.5, 1, -0.5], 0.1, 0.4], [[0.5, 0.5, 0.02], [1, 0, 0.1], 0.12, 0.3], [[0.27, 1.27, -0.24], [0.7, 0, -0.9], 0.1, 0.1], [[0.2, 0.5, -0.66], [1, 0.3, 0], 0.1, 0.5], [[0.12, 0.42, -1.0], [1, 0.4, 0], 0.075, 0],
  [[0.3, 1.62, -0.4], [0.4, -0.1, -1], 0.085, 0.6],
];
const f = (n) => Number(n).toFixed(4);
const eachPlate = (shape) => PLATES.map(([c, n, r, t]) => `{ vec3 w=plate(vec3(${c.map(f)}),vec3(${n.map(f)}),${f(r)},${f(t)}); k=max(k,w.z*(1.-smoothstep(-.04,.04,${shape}))); }`).join('\n');

// each: sets `col` (the skin), and may set glow, rough, shine. p = place on the body, back = 0 at the chest .. 1 on the back
const PATTERN = {
  stripes: `float s=sin((p.y-p.z*.95)*17.+vn(p*4.)*2.); col=mix(col,uInk,smoothstep(-.15,.15,s-1.+back*1.5));`,
  tiger: `float s=sin((p.y-p.z*.95)*15.+vn(p*vec3(5.,3.,5.))*3.2); col=mix(col,uInk,smoothstep(-.08,.08,s-1.35+back*1.15+.25*vn(p*7.)));`,
  waves: `float y=p.y-p.z*.5+.045*sin(atan(p.x,p.z+.2)*9.)+.02*sin(p.z*11.); float s=fract(y*4.2); col=mix(col,uInk,smoothstep(.55,.6,s)*smoothstep(1.,.95,s)*.95); col=mix(col,vec3(1.),smoothstep(.5,.53,s)*smoothstep(.61,.58,s)*.85);`,
  stars: `float k=0.; ${eachPlate('star(w.xy)')} col=mix(col,uInk,k); glow+=uInk*k*.12;`,
  hearts: `float k=0.; ${eachPlate('heart(w.xy*.62+vec2(0.,.08))')} col=mix(col,uInk,k);`,
  dots: `float k=0.; ${eachPlate('length(w.xy)-.78')} col=mix(col,uInk,k); rough=.3;`,
  giraffe: `vec3 c=cells(p*vec3(4.6,4.2,4.6)+2.3,.75); col=mix(uInk,col*(.9+.2*c.z),smoothstep(.1,.15,c.y));`,
  scales: `float a=atan(p.x,-p.z-.05)/6.2831853; float ny=(p.y-p.z*.55)*8., row=floor(ny); vec2 g=vec2(fract(a*16.+mod(row,2.)*.5)-.5,fract(ny)); float d=length(vec2(g.x*1.75,g.y-1.)); // scallops, row over row
    float e=smoothstep(.55,1.02,d)*.6+.4*smoothstep(.9,1.,d); vec3 sheen=.5+.5*cos(6.2831853*(dot(normal,normalize(vViewPosition))*.9+row*.05+vec3(0.,.33,.67)));
    col=mix(col*1.12,uInk*.75+col*.2,e*.62)+sheen*.16*(1.-e); rough=.28;`,
  ice: `vec3 c=cells(p*5.,1.); float e=1.-smoothstep(0.,.055,c.y); col=mix(col*(.86+.3*c.z),uInk,e*.85); col=mix(col,vec3(1.),smoothstep(1.5,2.2,p.y)*.35);
    vec3 b=cells(p*17.,1.); float tw=pow(max(0.,sin(uTime*2.2+b.z*40.)),12.); glow+=vec3(.85,.95,1.)*tw*(1.-smoothstep(.12,.2,b.x))*.9; rough=.16;`,
  gold: `float up=normal.y*.5+.5; vec3 d=vec3(.52,.2,.02), l=vec3(1.,.86,.42); col=mix(d,col,smoothstep(.1,.5,up)); col=mix(col,l,smoothstep(.62,.95,up)*.8);
    float sw=fract(uTime*.22)*5.-1.; float q=p.y+p.x*.6; glow+=vec3(1.,.9,.6)*(1.-smoothstep(0.,.11,abs(q-sw)))*.55;
    vec3 b=cells(p*14.,1.); glow+=vec3(1.,.95,.7)*pow(max(0.,sin(uTime*2.5+b.z*50.)),20.)*(1.-smoothstep(.1,.18,b.x)); rough=.2; metal=.25;`,
  lava: `vec3 w=p+.12*vec3(vn(p*5.),vn(p*5.+9.),vn(p*5.+4.)); vec3 c=cells(w*4.4,.95); float e=1.-smoothstep(.02,.1,c.y); float pulse=.75+.25*sin(uTime*1.8+p.y*4.); col*=.8+.5*c.z;
    col=mix(col,uInk,e); glow+=mix(uInk,vec3(1.,.8,.2),smoothstep(.5,1.,e))*e*pulse*.95+uInk*(1.-smoothstep(.0,.3,c.y))*.12*pulse;`,
  galaxy: `float a=fbm(p*2.4+vec3(0.,uTime*.03,0.)), b=fbm(p*3.1+20.); col=mix(col,uInk,smoothstep(.45,.75,a)*.8); col=mix(col,vec3(.12,.62,.9),smoothstep(.5,.78,b)*.65); glow+=col*.22;
    vec3 c=cells(p*9.,1.); float tw=.6+.4*sin(uTime*3.+c.z*60.); float r=.05+.09*c.z*c.z; glow+=mix(vec3(1.),vec3(1.,.85,.4),step(.6,c.z))*(1.-smoothstep(r,r+.05,c.x))*tw; rough=.35;`,
  candy: `float a=atan(p.x,p.z+.1)/6.2831853; float s=sin(6.2831853*(a*2.+p.y*2.3-p.z*.6)); col=mix(col,uInk,smoothstep(-.12,.12,s)); float t=sin(6.2831853*(a*2.+p.y*2.3-p.z*.6)+1.57); col=mix(col,vec3(.45,.9,.82),smoothstep(.93,.97,t)*.9); rough=.22;`,
  camo: `float a=fbm(p*3.6), b=fbm(p*3.9+11.), c=fbm(p*4.4+31.); col=mix(col,vec3(.42,.58,.16),smoothstep(.55,.57,a)); col=mix(col,uInk,smoothstep(.53,.55,b)); col=mix(col,vec3(.27,.14,.05),smoothstep(.6,.62,c));`,
};
export const clock = { value: 0 };

const made = new Map();
/** the vinyl skin of the other dinosaurs, with a pattern on its main colour */
export function patternMaterial({ pattern, ink }) {
  if (made.has(pattern)) return made.get(pattern);
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 });
  m.name = 'skin';
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uInk = { value: new THREE.Color(ink) };
    sh.uniforms.uTime = clock;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 _zone; attribute vec3 rest; varying vec3 vRest; varying vec4 vZone;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = rest; vZone = _zone;');
    // the normal is known only later, so the pattern is worked out there and the lighting reads the changed colour
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${NOISE}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { vec3 p=vRest; float ax=abs(p.x); float spot=vZone.y*smoothstep(.1,.16,ax); float m=clamp(vZone.x+spot,0.,1.); // the spots of the model make way for the pattern
          float back=clamp(.5-p.z*1.1+(p.y>1.3?.35:0.),0.,1.); vec3 col=uMain; vec3 glow=vec3(0.); float rough=roughnessFactor, metal=0.;
          ${PATTERN[pattern]}
          diffuseColor.rgb=mix(diffuseColor.rgb, col*vZone.w, m); totalEmissiveRadiance+=glow*m; roughnessFactor=mix(roughnessFactor,rough,m); metalnessFactor=metal*m; }`)
      .replace('#include <opaque_fragment>', `float rimK = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0);
        outgoingLight += diffuseColor.rgb * rimK * 0.7;
        #include <opaque_fragment>`)
      .replace('varying vec3 vRest;', 'uniform vec3 uMain; varying vec3 vRest;');
    sh.uniforms.uMain = { value: new THREE.Color(SKINS.find((s) => s.pattern === pattern).main) };
  };
  m.customProgramCacheKey = () => `dinoskin-${pattern}`;
  made.set(pattern, m);
  return m;
}

/** dresses a rig: palette for all, pattern on the skin for the player */
export function dress(model, meshes, skin, rest) {
  const pal = palette(model, skin);
  for (const o of meshes) {
    const src = (o.userData.plain ??= o.geometry);
    let g = recolour(src, model, pal);
    if (skin.pattern && o.userData.kind === 'skin' && src.attributes._zone) {
      if (!g.attributes.rest) g.setAttribute('rest', rest(o));
      o.material = patternMaterial(skin);
    } else o.material = MATERIALS[o.userData.kind] ?? MATERIALS.skin;
    if (skin.lash && !g.userData.lashed) { // the line of a closed eye has to show on a dark face
      g.userData.lashed = true;
      const lash = o.skeleton.bones.flatMap((b, i) => (/^lash/.test(b.name) ? [i] : []));
      const { skinIndex, color } = g.attributes;
      c1.set(skin.lash);
      for (let i = 0; i < color.count; i++) if (lash.includes(skinIndex.getX(i))) color.setXYZ(i, c1.r, c1.g, c1.b);
    }
    o.geometry = g;
  }
}
