// The road, the ground and everything that grows on it.
import * as T from 'three'
import { COURSE } from './course.js?v=45aee800'
import { glowAt } from './village.js?v=45aee800'
export const LEN = 640, CH = 40
export const SUN = new T.Vector3(-0.62, 0.60, -0.50).normalize()
const mix = (a, b, t) => a + (b - a) * t
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
export function rng(s) { return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s) }
function noise(x, y) { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return mix(mix(hash(i, j), hash(i + 1, j), a), mix(hash(i, j + 1), hash(i + 1, j + 1), a), b) }

// Road centre line: x for a given z. The bus travels towards -z.
export const roadX = z => 9 * Math.sin(z / 38) + 4.6 * Math.sin(z / 17 + 1) - 4.6 * Math.sin(1)
const roadDX = z => 9 / 38 * Math.cos(z / 38) + 4.6 / 17 * Math.cos(z / 17 + 1)
export const roadA = z => Math.atan2(-roadDX(z), 1) // heading, right turn positive
export const side = (x, z) => (x - roadX(z)) * Math.cos(roadA(z))
// Must stay the same as height() in hq/world.py: Blender baked its light onto this ground.
export const STREAMS = [78, 236, 428]
const BUMPS = [34, 46, 49.5, 104, 121, 190, 203, 206.5, 266, 283, 300, 372, 389, 392, 452, 470, 489, 492.5]
const streamX = STREAMS.map(s => roadX(-s))
export const streamZ = (u, s) => -s + 1.5 * Math.sin(u * 0.21 + s) + 0.5 * Math.sin(u * 0.6 + s * 2)
const bed = (u, s) => 0.9 * Math.sin(-s * 0.021) + 0.45 * Math.sin(-s * 0.047 + 2) - 0.52 + 0.014 * u
export const level = (u, s) => bed(u, s) + 0.27
const nearest = z => STREAMS.findIndex(s => Math.abs(z + s) < 15.5)
// Height of the brook's surface at a place, or -99 where there is none; and distance from its middle.
const PUD = COURSE.puddles.map(([s, d, rx, rz]) => ({ s, d, rx, rz }))
const pr2 = (p, x, z) => ((side(x, z) - p.d) / p.rx) ** 2 + ((z + p.s) / p.rz) ** 2
export const puddles = () => PUD.map(p => { const x = roadX(-p.s) + p.d / Math.cos(roadA(-p.s)); return { ...p, x, z: -p.s, y: p.y ??= height(x, -p.s) + 0.115 } })
export const inPuddle = (p, x, z) => 1 - ss(0.7, 1.25, pr2(p, x, z))
export function waterAt(x, z) { for (const p of PUD) if (Math.abs(z + p.s) < 4 && pr2(p, x, z) < 1.1) return p.y ??= puddles().find(q => q.s === p.s).y
  const i = nearest(z); if (i < 0) return -99; const s = STREAMS[i], u = x - streamX[i]; return Math.abs(z - streamZ(u, s)) < 5 + 0.05 * Math.abs(u) ? level(u, s) : -99 }
// How deep the water is where it can actually be seen: the same edge the surface is drawn with.
export function depthAt(x, z, g) { for (const p of PUD) if (Math.abs(z + p.s) < 4 && pr2(p, x, z) < 1.25) { const e = inPuddle(p, x, z); p.y ??= puddles().find(q => q.s === p.s).y; return (p.y - g) * e - 0.02 * (1 - e) }
  const w = waterAt(x, z); return w > -90 ? w - g : 0 }
export function brook(x, z) { const i = nearest(z); return i < 0 ? 99 : Math.abs(z - streamZ(x - streamX[i], STREAMS[i])) }
export function height(x, z) {
  let h = land(x, z)
  const i = nearest(z)
  if (i >= 0) { const s = STREAMS[i], u = x - streamX[i], d = Math.abs(z - streamZ(u, s)); h += (bed(u, s) + (noise(x * 1.9, z * 1.9) - 0.5) * 0.16 - h) * (1 - ss(1.2, 4.4 + 0.13 * Math.abs(u), d)) }
  return h
}
function land(x, z) {
  const sd = side(x, z), a = Math.abs(sd); let q = 0
  if (a < 6) for (const p of PUD) if (Math.abs(z + p.s) < 12) q -= 0.17 * Math.exp(-1.2 * pr2(p, x, z))
  if (a < 3.8) for (const b of BUMPS) if (Math.abs(z + b) < 4) q += 0.15 * Math.exp(-(((z + b + 0.10 * sd * Math.sin(b * 7)) / 0.52) ** 2))
  const v = ss(560, 578, -z) * (1 - ss(652, 668, -z)) * (1 - ss(18, 30, a))
  return 0.9 * Math.sin(z * 0.021) + 0.45 * Math.sin(z * 0.047 + 2) + (1 - v) * (q * (1 - ss(2.2, 3.8, a)) + (noise(x * 0.8 + 50, z * 0.8) - 0.5) * 0.15 * (1 - ss(2, 3, a))
    + 0.42 * ss(1.9, 3.5, a) + 1.0 * ss(3.2, 9, a) + 3.8 * ss(9, 46, a)
    + (noise(x * 0.21, z * 0.21) - 0.38) * 1.9 * ss(2.6, 7, a) + (noise(x * 0.55, z * 0.55) - 0.5) * 0.55 * ss(2.1, 4.2, a)
    + (noise(x * 1.3, z * 1.3) - 0.5) * (0.07 + 0.14 * ss(2.2, 4, a)) - 0.09 * Math.exp(-(((a - 0.82) / 0.26) ** 2)))
}

// Sunlight, shade and contact shadow were worked out in Blender and are read from one picture:
// red = sun reaching the ground, green = sun under the big trees only, blue = open sky.
export const U = { uT: { value: 0 }, uSun: { value: SUN }, uDap: { value: null }, uLM: { value: null }, uBus: { value: 0 }, uWake: { value: new T.Vector4() }, uSeat: { value: 0 }, uFog: { value: new T.Color(0.30, 0.335, 0.30) }, uGlow: { value: new T.Color(1.75, 1.42, 0.96) },
  uTint: { value: new T.Vector3(1, 1, 1) }, uAmb: { value: new T.Vector3(1, 1, 1) }, uShaft: { value: new T.Vector3() }, uMote: { value: new T.Vector3() }, uFly: { value: 0 }, uHead: { value: new T.Vector4() }, uHeadD: { value: new T.Vector3(0, 0, -1) }, uLamp: { value: new T.Vector4() },
  // Mist thickness, how open the sky is, and its colour straight up: the forest lets go near the village.
  uFogK: { value: 0.0172 }, uOpen: { value: 0 }, uZen: { value: new T.Vector3(0.30, 0.46, 0.62) }, uStar: { value: 0 }, uTown: { value: 0 } }
export const MIST = `
uniform vec3 uSun,uFog,uGlow;uniform float uFogK;
vec3 mist(vec3 d){float s=max(dot(d,uSun),0.);return mix(uFog,uGlow,.13+.26*s*s+.5*pow(s,9.))*(1.+.25*clamp(d.y,0.,1.));}`
export const LM = `vec3 lm(vec2 r){float t=clamp(r.y/170.,0.,3.999),s=floor(t);return textureLod(uLM,vec2((clamp(r.x/32.+.5,0.,1.)*508.+2.+s*512.)/2048.,(4.+(t-s)*2040.)/2048.),0.).rgb;}`
export const ROAD = `
float rX(float z){return 9.*sin(z/38.)+4.6*sin(z/17.+1.)-3.8707680;}
float rC(float z){float d=9./38.*cos(z/38.)+4.6/17.*cos(z/17.+1.);return 1./sqrt(1.+d*d);}
vec2 rc(vec2 p){return vec2((p.x-rX(p.y))*rC(p.y),20.-p.y);}`
export function lit(m, o = {}) {
  const at = o.root === 'inst' ? 'instanceMatrix[3].y' : o.root === 'bus' ? 'uBus' : ''
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, o.uniforms)
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      varying vec3 vWP;varying vec2 vRC;varying float vUp;uniform float uT,uBus;uniform vec3 uSun;${ROAD}${o.vhead || ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      ${o.wind ? `{vec3 q=instanceMatrix[3].xyz;float k=${o.wind};transformed.x+=k*(sin(uT*1.5+q.x*.6+q.z*.4)*.6+sin(uT*3.7+q.z*2.)*.25);transformed.z+=k*sin(uT*1.9+q.x)*.35;}` : ''}${o.vbody || ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
      {vec4 w=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      w=instanceMatrix*w;
      #endif
      vWP=(modelMatrix*w).xyz;vUp=0.;
      ${at ? `vUp=max(vWP.y-${at},0.);` : ''}vRC=rc(vWP.xz-uSun.xz/uSun.y*min(vUp,6.));}`)
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWP;varying vec2 vRC;varying float vUp;uniform sampler2D uDap,uLM;uniform float uT;uniform vec3 uTint,uHeadD;uniform vec4 uHead,uLamp;uniform float uTown,uSeat;${MIST}
      float dapple(vec3 p){vec2 q=p.xz-uSun.xz/uSun.y*p.y;q+=vec2(sin(uT*.5),cos(uT*.41))*.12;
        float a=texture2D(uDap,q/31.).r,b=texture2D(uDap,q.yx/11.3+.37).r;return smoothstep(.24,.66,a*.72+b*.42);}
      ${LM}
      ${o.fhead || ''}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      {vec3 L=lm(vRC);{float e=smoothstep(13.5,15.8,abs(vRC.x));if(e>0.)L=mix(L,vec3(vec2(${o.open ? 'max(dapple(vWP),smoothstep(578.,586.,vRC.y-20.))' : 'dapple(vWP)'}),.85),e);}vec3 sv=normalize((viewMatrix*vec4(uSun,0.)).xyz);
      ${o.kind === 'ground' ? `float nl=max(dot(nonPerturbedNormal,sv),.12);reflectedLight.directDiffuse*=min(L.r*uSun.y/nl,1.7);reflectedLight.directSpecular*=L.r*(1.-.82*uSeat);float ao=L.b*L.b;`
      : o.kind === 'house' ? `vec3 vl=texture2D(uVL,vU2).rgb;float sn=max(dot(nonPerturbedNormal,sv),.08);reflectedLight.directDiffuse=BRDF_Lambert(diffuseColor.rgb)*directionalLights[0].color*mix(vl.r,vl.g,uDusk)*clamp(max(dot(normal,sv),0.)/sn,.3,1.7);reflectedLight.directSpecular*=0.;float ao=mix(.25,1.,vl.b);reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*vec3(.066,.060,.052)*vl.b*(1.-.6*mix(vl.r,vl.g,uDusk));reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,.55,.2)*vL*uLamp.w*1.5;`
      : o.kind === 'trunk' ? `float dp=mix(L.g,dapple(vWP),smoothstep(.0,.6,vUp));reflectedLight.directDiffuse*=dp;reflectedLight.directSpecular*=dp;float ao=mix(.55,1.,smoothstep(0.,2.5,vUp));`
      : `float dp=L.g${o.kind === 'bus' ? '*.92+.08' : ''};reflectedLight.directDiffuse*=dp;reflectedLight.directSpecular*=dp;float ao=mix(L.b,1.,clamp(vUp*.7,0.,1.));${o.kind === 'bus' ? 'reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,.60,.27)*uTown*(.35+.65*max(normal.z,0.));' : ''}`}
      reflectedLight.indirectDiffuse*=ao;reflectedLight.indirectSpecular*=ao;
      ${o.glow ? `vec3 vd=normalize(vWP-cameraPosition);reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.35,1.42,.40)*uTint*${o.glow}*(.22+1.6*pow(max(dot(vd,uSun),0.),2.))*dp;` : ''}
      // The bus's own headlights and the lantern on the next post box.
      ${o.root === 'bus' ? '' : `if(uHead.w>0.){vec3 h=vWP-uHead.xyz;float hd=length(h);h/=hd;float k=smoothstep(.62,.97,dot(h,uHeadD))*uHead.w/(3.+hd*hd*.055);vec3 hv=(viewMatrix*vec4(-h,0.)).xyz;reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,.82,.54)*k*(.25+.75*max(dot(normal,hv),0.));}`}
      if(uLamp.w>0.){vec3 h=uLamp.xyz-vWP;float d2=dot(h,h);if(d2<120.){vec3 hv=(viewMatrix*vec4(h/sqrt(d2),0.)).xyz;reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,.55,.2)*uLamp.w/(.6+d2)*(.3+.7*max(dot(normal,hv),0.));}}}`)
      .replace('#include <fog_fragment>', `{vec3 e=vWP-cameraPosition;float d=length(e);float f=1.-exp(-pow(d*uFogK,2.1));gl_FragColor.rgb=mix(gl_FragColor.rgb,mist(e/d),f);}`)
    if (o.leaf) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
    if (o.frag) for (const [a, b] of o.frag) s.fragmentShader = s.fragmentShader.replace(a, b)
  }
  m.customProgramCacheKey = () => JSON.stringify([o.wind, o.glow, o.kind, o.root, o.key])
  return m
}

export const b64 = (s, A) => new A(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer)
export function geo(o) {
  const g = new T.BufferGeometry(), p = b64(o.p, Int16Array), P = new Float32Array(p.length)
  for (let i = 0; i < p.length; i++) P[i] = p[i] / 32767 * o.s
  g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(b64(o.n, Int8Array), 3, true))
  if (o.c) g.setAttribute('color', new T.BufferAttribute(b64(o.c, Uint8Array), 3, true))
  if (o.u) g.setAttribute('uv', new T.BufferAttribute(b64(o.u, Float32Array), 2)); if (o.u2) g.setAttribute('uv1', new T.BufferAttribute(b64(o.u2, Float32Array), 2))
  g.setIndex(new T.BufferAttribute(b64(o.i, Uint16Array), 1)); return g
}
// A clump of moss, grass or flowers: three crossed pictures rendered in Blender.
function clumpGeo(cell, top) {
  const P = [], V = [], N = [], C = [], I = [], u0 = cell % 2 / 2, v0 = cell < 2 ? 0.5 : 0
  for (let k = 0; k < 3; k++) {
    const a = k * 1.0472 + cell * 0.4, c = Math.cos(a), s = Math.sin(a), off = (k - 1) * 0.10, b = P.length / 3
    for (const [x, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { const f = off + y * 0.05; P.push(c * x * 0.5 - s * f, y * top * 0.5 - 0.03, s * x * 0.5 + c * f); V.push(u0 + (x * 0.496 + 0.5) / 2, v0 + (0.004 + y * top * 0.99) / 2); N.push(c * x * 0.25, 1, s * x * 0.25); const q = 0.45 + 0.75 * y; C.push(q, q, q) }
    I.push(b, b + 1, b + 2, b, b + 2, b + 3)
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(V, 2)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); return g
}
function dappleTex() {
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), r = rng(5)
  x.fillStyle = '#000'; x.fillRect(0, 0, n, n)
  for (let i = 0; i < 95; i++) { const X = r() * n, Y = r() * n, R = 7 + r() * r() * 46, k = 0.25 + r() * 0.6
    for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) { const g = x.createRadialGradient(X + dx, Y + dy, 0, X + dx, Y + dy, R); g.addColorStop(0, `rgba(255,255,255,${k})`); g.addColorStop(0.55, `rgba(255,255,255,${k * 0.7})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(X + dx - R, Y + dy - R, 2 * R, 2 * R) } }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; return t
}

export function build(scene, M, X, stops, big) {
  U.uDap.value = dappleTex(); U.uLM.value = X.light
  const chunks = [], L = [-62, -48, -37, -29, -23.5, -19, -16, -13.5, -11.5, -9.8, -8.4, -7.2, -6.2, -5.4, -4.8, -4.3, -3.9, -3.5, -3.1, -2.75, -2.4, -2.1, -1.8, -1.5, -1.25, -1.03, -0.82, -0.6, -0.4, -0.2]
  const lat = [...L, 0, ...L.map(v => -v).reverse()], RZ = 0.5
  const turf = { turf: { value: X.turf } }
  const groundOf = town => lit(new T.MeshStandardMaterial({ map: X.turf, normalMap: X.dirt_n, roughness: 0.95, normalScale: new T.Vector2(1.7, 1.7), envMapIntensity: 0.5 }), {
    kind: 'ground', key: 'ground' + town, open: town, uniforms: { mossN: { value: X.turf_n }, dirtD: { value: X.dirt_d }, cobD: { value: X.cob_d }, cobN: { value: X.cob_n } }, vhead: `attribute float aD,aW;varying float vD,vW;${town ? 'attribute float aL;varying float vL;' : ''}`, vbody: 'vD=aD;vW=aW;' + (town ? 'vL=aL;' : ''),
    fhead: 'varying float vD,vW;uniform sampler2D mossN,dirtD;float rm,wt;' + (town ? 'varying float vL;uniform sampler2D cobD,cobN;float cb;' : ''),
    frag: [['#include <map_fragment>', `vec2 q=vMapUv;vec3 mo=texture2D(map,q*2.).rgb*1.95,big=texture2D(dirtD,q*.21+.3).rgb,di=texture2D(dirtD,q*1.05).rgb;
      float ad=abs(vD),n=big.g*2.4+(di.r-.3)*1.5-.45;rm=1.-smoothstep(1.95,2.95,ad+n*1.05);
      mo=mix(mo,mo*vec3(1.35,1.18,.62),clamp(big.r*2.2-.25,0.,1.));
      float rut=exp(-pow((ad-.82)/.32,2.));di*=vec3(.88,.79,.68)*(.72+.75*big.r)*(1.-.34*rut)*1.12;di*=mix(1.,.62,smoothstep(1.6,2.5,ad));
      rm=max(rm,1.-smoothstep(.10,.42,vW+(big.g-.3)*.8));wt=1.-smoothstep(.0,.26,vW+(big.r-.35)*.4);di*=mix(vec3(1.),vec3(.44,.42,.40),wt);
      diffuseColor.rgb=mix(mo,di,rm);${town ? `{float s=vRC.y-20.;cb=smoothstep(570.,578.,s+(big.g-.3)*9.)*(1.-smoothstep(6.3,7.3,ad+(big.g-.3)*5.));vec3 c=texture2D(cobD,vWP.xz/2.3).rgb;diffuseColor.rgb=mix(diffuseColor.rgb,c*vec3(1.05,.97,.86)*(.75+.8*big.g),cb);}` : ''}`],
      ['#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.34,wt*rm);'],
      ['#include <normal_fragment_maps>', `vec3 mn=mix(texture2D(mossN,vMapUv*2.).xyz,texture2D(normalMap,vMapUv*1.05).xyz,rm)*2.-1.;${town ? 'mn=mix(mn,texture2D(cobN,vWP.xz/2.3).xyz*2.-1.,cb);' : ''}mn.xy*=normalScale;normal=normalize(tbn*mn);`], ...(town ? [['#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.55,.2)*vL*uLamp.w*1.5;']] : [])] }), ground = groundOf(false), square = groundOf(true)
  const mossy = (hi, lo, up) => [['#include <map_fragment>', `#include <map_fragment>
      {vec3 tw=texture2D(turf,vWP.xz*.62+vWP.y*.31).rgb*2.3;float g=diffuseColor.g;vec3 nw=normalize(cross(dFdx(vWP),dFdy(vWP)));float w=smoothstep(${hi},${lo},vUp-g*2.2+.5*sin(vWP.x*1.7+vWP.z*2.3))*${up};diffuseColor.rgb=mix(diffuseColor.rgb,tw,clamp(w,0.,.92));}`]]
  const mat = (d, n, k) => new T.MeshStandardMaterial({ map: d, normalMap: n, roughness: 0.94, vertexColors: true, normalScale: new T.Vector2(k, k), envMapIntensity: 0.6 })
  const bark = lit(mat(X.bark_d, X.bark_n, 1.7), { kind: 'trunk', root: 'inst', key: 'bark', uniforms: turf, fhead: 'uniform sampler2D turf;', frag: mossy('2.1', '.1', '(.55+.75*smoothstep(-.1,.6,nw.y))') })
  const stone = lit(mat(X.rock_d, X.rock_n, 1.2), { root: 'inst', key: 'rock', uniforms: turf, fhead: 'uniform sampler2D turf;', frag: mossy('3.', '.4', 'smoothstep(.50,.86,nw.y)') })
  const pebM = lit(new T.MeshStandardMaterial({ map: X.rock_d, normalMap: X.rock_n, roughness: 0.92, vertexColors: true, color: '#d9b796', envMapIntensity: 0.6 }), { root: 'inst', key: 'peb' })
  const logM = lit(mat(X.log_d, X.log_n, 1.3), { root: 'inst', key: 'log', uniforms: turf, fhead: 'uniform sampler2D turf;', frag: mossy('3.', '.3', 'smoothstep(.35,.8,nw.y)') })
  const obM = lit(mat(X.obs_d, X.obs_n, 1.3), { root: 'inst', key: 'obs', uniforms: turf, fhead: 'uniform sampler2D turf;', frag: mossy('1.6', '.0', '.55*smoothstep(.55,.95,nw.y)') })
  const leaf = (map, cut, glow, wind, color) => lit(new T.MeshStandardMaterial({ map, color: new T.Color(...color), alphaTest: cut, alphaToCoverage: true, side: T.DoubleSide, roughness: 0.82, vertexColors: true, envMapIntensity: 0.55 }), { glow, wind, root: 'inst', leaf: 1, key: 'leaf' })
  const fernM = leaf(X.frond, 0.42, 0.75, 'max(position.y,0.)*.10', [0.66, 0.70, 0.46]), clumpM = leaf(X.clump, 0.36, 0.7, 'color.r*.03', [1.42, 1.5, 1.05])
  const shroomM = lit(new T.MeshStandardMaterial({ roughness: 0.55, vertexColors: true }), { glow: 0.18, root: 'inst', key: 'shroom' })
  const K = { tree_a: bark, tree_b: bark, tree_c: bark, log: logM, rock_a: stone, rock_b: stone, rock_c: stone, peb_a: pebM, peb_b: pebM, fern_a: fernM, fern_b: fernM, fern_c: fernM, shroom: shroomM }
  const GEO = {}; for (const k in K) GEO[k] = geo(M[k]); const kit = { mat: obM }; for (const k of ['stump_a', 'stump_b', 'boulder', 'logw']) kit[k] = geo(M[k]); const CL = [0.56, 0.62, 0.8, 0.97].map((t, i) => clumpGeo(i, t))
  const o = new T.Object3D(), col = new T.Color(), byChunk = {}
  // Everything Blender planted, at exactly the spot whose shadow it baked.
  o.rotation.order = 'ZYX'
  for (const k in K) { const a = b64(M.place[k], Float32Array); for (let i = 0; i < a.length; i += 8) { const c = Math.floor(-a[i + 2] / CH), l = ((byChunk[c] ||= {})[k] ||= []); l.push(a.subarray(i, i + 8)) } }
  for (let c = -1; c < LEN / CH + 1; c++) {
    const z0 = -c * CH, G = new T.Group(), r = rng(c * 977 + 31), n = lat.length, P = [], N = [], V = [], D = [], W = [], I = [], rows = CH / RZ
    for (let i = 0; i <= rows; i++) for (let j = 0; j < n; j++) {
      const z = z0 - i * RZ, x = roadX(z) + lat[j] / Math.cos(roadA(z)), e = 0.12, y = height(x, z), nx = height(x - e, z) - height(x + e, z), nz = height(x, z - e) - height(x, z + e), l = Math.hypot(nx, 2 * e, nz)
      P.push(x, y, z); N.push(nx / l, 2 * e / l, nz / l); V.push(x / 3.1, -z / 3.1); D.push(lat[j]); { const w = waterAt(x, z); W.push(w > -90 ? Math.min(9, y - w) : 9) }
      if (i < rows && j < n - 1) { const a = i * n + j; I.push(a, a + 1, a + n, a + 1, a + n + 1, a + n) }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(V, 2)); g.setAttribute('aD', new T.Float32BufferAttribute(D, 1)); g.setAttribute('aW', new T.Float32BufferAttribute(W, 1)); g.setIndex(I)
    if (c > 13) g.setAttribute('aL', glowAt(g.getAttribute('position'), M.lamps))
    const m = new T.Mesh(g, c > 13 ? square : ground); m.receiveShadow = true; m.renderOrder = 1; G.add(m); G.userData.thin = []
    const mesh = (g2, mt, list, tint) => { const im = new T.InstancedMesh(g2, mt, list.length); list.forEach((q, i) => { o.position.set(q[0], q[1], q[2]); o.rotation.set(q[6], q[3], q[7]); o.scale.set(q[4], q[4] * q[5], q[4]); o.updateMatrix(); im.setMatrixAt(i, o.matrix); col.setRGB(1 + (r() - 0.4) * tint * 1.5, 1 + (r() - 0.4) * tint, 1 - r() * tint); im.setColorAt(i, col) }); im.computeBoundingSphere(); G.add(im); return im }
    for (const k in byChunk[c] || {}) { const im = mesh(GEO[k], K[k], byChunk[c][k], /fern/.test(k) ? 0.3 : 0.12); if (/peb|shroom/.test(k)) G.userData.small = [...(G.userData.small || []), im] }
    const pl = [[], [], [], []]
    for (let i = 0; i < 2900; i++) {
      const d = (r() < 0.5 ? -1 : 1) * (2.12 + Math.pow(r(), 1.9) * 14), z = z0 - r() * CH, x = roadX(z) + d / Math.cos(roadA(z)), ad = Math.abs(d), n2 = noise(x * 0.35, z * 0.35), u = r(); if (ad < 2.7 && r() < 0.55) continue
      if (stops.some(q => Math.hypot(z + q, d - 3.2) < 0.4)) continue
      if (brook(x, z) < 6 && height(x, z) < waterAt(x, z) + 0.09) continue
      if (-z > 563 && -z < 651 && ad < 7.6 + n2) continue
      const kind = u < 0.40 ? 0 : u < 0.76 ? 1 : u < 0.93 + 0.1 * (0.5 - n2) ? 2 : ad > 2.7 ? 3 : 1
      pl[kind].push([x, height(x, z), z, r() * 6.283, (0.62 + r() * r() * 0.95) * (0.55 + 0.45 * ss(2.1, 3.6, ad)), 0.75 + r() * 0.5, (r() - 0.5) * 0.35, (r() - 0.5) * 0.35])
    }
    for (let i = 0; i < 420; i++) { const d = (r() < 0.5 ? -1 : 1) * (13 + r() * 22), z = z0 - r() * CH, x = roadX(z) + d / Math.cos(roadA(z)); if (brook(x, z) < 3.4) { r(); continue } pl[r() < 0.7 ? 0 : 1].push([x, height(x, z) - 0.05, z, r() * 6.283, 1.8 + r() * 1.3, 0.6, 0, 0]) }
    for (const l of pl) for (let i = l.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]] }
    pl.forEach((l, i) => { if (l.length) { const im = mesh(CL[i], clumpM, l, 0.28); im.receiveShadow = true; im.userData.n = l.length; G.userData.thin.push(im) } })
    G.userData.z = z0 - CH / 2; scene.add(G); chunks.push(G)
  }
  // Sun shafts: soft additive ribbons that always turn their face to the camera.
  const sr = rng(77), n = 110, C = [], Q = [], I = []
  for (let i = 0; i < n; i++) { const z = 10 - sr() * 565, d = (sr() < 0.5 ? -1 : 1) * (2 + sr() * 16), x = roadX(z) + d, y = height(x, z), w = 0.5 + sr() * 1.5; for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { C.push(x, y, z); Q.push(u, v, w) } const b = i * 4; I.push(b, b + 1, b + 2, b, b + 2, b + 3) }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(C, 3)); g.setAttribute('q', new T.Float32BufferAttribute(Q, 3)); g.setIndex(I)
  const shafts = new T.Mesh(g, new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
    vertexShader: `attribute vec3 q;uniform vec3 uSun;varying vec2 v;varying float f;void main(){vec3 c=position,s=normalize(cross(uSun,cameraPosition-c));vec3 p=c+uSun*q.y*24.+s*q.x*q.z*(1.+q.y*.5);v=q.xy;float d=distance(cameraPosition.xz,c.xz);f=smoothstep(7.,17.,d)*(1.-smoothstep(55.,85.,d));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform float uT;uniform vec3 uShaft;varying vec2 v;varying float f;void main(){float a=1.-v.x*v.x;a*=a*smoothstep(0.,.12,v.y)*(1.-v.y);gl_FragColor=vec4(uShaft*a*f,1.);}` }))
  shafts.frustumCulled = false; scene.add(shafts)
  const mp = new Float32Array(150 * 3).map(() => sr()), mg = new T.BufferGeometry(); mg.setAttribute('position', new T.BufferAttribute(mp, 3))
  const motes = new T.Points(mg, new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `uniform float uT,uFly;varying float a;void main(){vec3 b=vec3(22.,8.,22.),p=mod(position*b+vec3(uT*.25,sin(uT*.3+position.x*20.)*.5,uT*.18)-cameraPosition,b)-b*.5+cameraPosition;vec4 m=viewMatrix*vec4(p,1.);a=(.5+.5*sin(uT*1.3+position.y*40.))*smoothstep(1.,4.,-m.z);float w=max(sin(uT*(.7+position.z)+position.x*60.),0.);a=mix(a,w*w*w*2.2*smoothstep(2.,5.,-m.z),uFly);gl_PointSize=clamp(mix(34.,95.,uFly)/-m.z,1.,16.);gl_Position=projectionMatrix*m;}`,
    fragmentShader: `uniform vec3 uMote;varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(uMote*smoothstep(.5,.1,d)*a,1.);}` }))
  motes.frustumCulled = false; scene.add(motes)
  const sky = new T.Mesh(new T.SphereGeometry(150, 24, 12), new T.ShaderMaterial({ uniforms: U, side: T.BackSide, depthWrite: false, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=(projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.)).xyww;}', fragmentShader: `varying vec3 d;uniform float uOpen,uStar;uniform vec3 uZen;${MIST}
    float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
    void main(){vec3 n=normalize(d),c=mist(n);if(uOpen>0.){c=mix(c,uZen+uGlow*.35*pow(max(dot(n,uSun),0.),6.),uOpen*smoothstep(.02,.42,n.y));if(uStar>0.&&n.y>0.){vec3 q=n*95.,i=floor(q);float s=h3(i);c+=uStar*uOpen*step(.985,s)*smoothstep(.42,.08,length(fract(q)-.5))*smoothstep(.04,.3,n.y)*(.35+1.3*fract(s*517.));}}gl_FragColor=vec4(c,1.);}` }))
  sky.frustumCulled = false; sky.renderOrder = 2; scene.add(sky)
  return { kit, cull: (z, back = 32) => { for (const g of chunks) { const a = g.userData.z - z, d = -a - CH / 2; g.visible = a < back && -a < 108; if (g.visible) { for (const m of g.userData.thin) m.count = Math.ceil(m.userData.n * (d < 22 ? 1 : d < 48 ? 0.62 : 0.34)); for (const m of g.userData.small || []) m.visible = d < 45 } } } }
}
