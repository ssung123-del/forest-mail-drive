// Forest mail truck: loading, driving, deliveries, camera and the final picture.
import * as T from 'three'
import { build, geo, lit, U, SUN, LEN, roadX, roadA, side, height, waterAt, depthAt, brook, clamp, ss } from './world.js?v=45aee800'
import { effects, PX } from './fx.js?v=45aee800'
import { course, ground, SOFT } from './crash.js?v=45aee800'
import { sound } from './sound.js?v=45aee800'
import { COURSE } from './course.js?v=45aee800'
import { mem, LETTERS, got, draw as letter, ghost } from './keep.js?v=45aee800'
import { animals } from './animal.js?v=45aee800'
import { moods, MOOD, byClock } from './mood.js?v=45aee800'
import { village, END } from './village.js?v=45aee800'
import { truck, WR } from './truck.js?v=45aee800'
import { look, softShadows, TONE } from './look.js?v=45aee800'
import { seat } from './seat.js?v=45aee800'
const $ = i => document.getElementById(i), calm = matchMedia('(prefers-reduced-motion:reduce)').matches
const STOPS = [150, 330, 520]
const S = { home: 0, hc: 0, mud: 0.1, wave: 0, park: 0, last: null, res: '', mode: 'load', x: 0, z: 0, a: 0, v: 0, st: 0, stop: 0, t: 0, fly: 0, key: 0, touch: new Map(), spin: 0, camA: 0,
  va: 0, Y: 0, vY: 0, P: 0, vP: 0, R: 0, vR: 0, h: null, wy: [0, 0, 0, 0], air: 0, lat: 0, lon: 0, wet: 0, drip: 0, slope: 0, cy: 0, shake: 0, lx: 0, lvx: 0, lz: 0, lvz: 0, ly: 0, lvy: 0,
  brake: false, burst: false, charge: 1, kick: 0, lk: 0, kx: 0, kz: 0, side0: 0, time: 0, said: '', look: 0, flag: null, note: 0, lose: 0, say: null, packs: 5, leapT: 0, leapt: -1, j0: null, jump: 0, far: 0, dry: true, pop: 0, splits: [], seen: [] }
const ENV = '<svg width="26" height="20" viewBox="0 0 26 20" fill="none" stroke="currentColor" stroke-width="2"><rect x="1.5" y="1.5" width="23" height="17" rx="2"/><path d="M2 3l11 8 11-8"/></svg>'
const SPK = on => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/>${on ? '<path d="M16.5 8.5a5 5 0 010 7M19 6a9 9 0 010 12"/>' : '<path d="M17 9l5 6M22 9l-5 6"/>'}</svg>`
$('mail').innerHTML = STOPS.map(() => ENV).join(''); $('mute').innerHTML = SPK(true)

let R, scene, cam, sun, rt, post, world, bus, body, wheels = {}, boxes = [], env, fx, cargo, way, rival, zoo, sky, beam, town, car, finish, chair, shell, lamps = [], packs = [], strewn, ratio = 1
async function load() {
  const names = ['dirt_d.jpg', 'dirt_n.jpg', 'turf.jpg', 'turf_n.jpg', 'bark_d.jpg', 'bark_n.jpg', 'rock_d.jpg', 'rock_n.jpg', 'log_d.jpg', 'log_n.jpg', 'obs_d.jpg', 'obs_n.jpg', 'bus_c.jpg', 'bus_m.jpg', 'cob_d.jpg', 'cob_n.jpg', 'light.webp', 'env.png', 'fox.jpg', 'clump.webp', 'frond.webp', 'leather_d.jpg', 'leather_n.jpg'], X = {}
  let n = 0; const tick = () => $('load').textContent = `숲을 준비하고 있습니다 ${Math.round(++n / (names.length + 1) * 100)}%`
  const tl = new T.TextureLoader()
  const [M] = await Promise.all([fetch('models.json?v=45aee800').then(r => { if (!r.ok) throw Error('models'); return r.json() }).then(m => (tick(), m)),
    ...names.map(async f => { const t = await tl.loadAsync('tex/' + f + '?v=45aee800'), k = f.split('.')[0]; if (!/_n$|_m$|light|env/.test(k)) t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = /dirt|turf|bus|cob/.test(k) ? 8 : 4; if (/light|env/.test(k)) { t.generateMipmaps = false; t.minFilter = T.LinearFilter } X[k] = t; tick() })])
  return [M, X]
}
function part(o) { const e = o.mat.e, m = new T.MeshStandardMaterial({ metalness: o.mat.m, roughness: o.mat.r, envMapIntensity: 1.5 }); m.color.setRGB(...o.mat.c); if (e) m.emissive.setRGB(...e).multiplyScalar(1.6); const q = new T.Mesh(geo(o), lit(m, { kind: 'bus', root: 'bus', key: 'part' })); q.receiveShadow = true; q.castShadow = true; return q }
function setup([M, X]) {
  R = new T.WebGLRenderer({ canvas: $('c'), antialias: false, powerPreference: 'high-performance' }); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.toneMapping = T.NoToneMapping
  scene = new T.Scene(); cam = new T.PerspectiveCamera(42, 1, 0.3, 220)
  // The forest's own shadows are baked, so the live shadow only ever has to follow the bus.
  sun = new T.DirectionalLight('#ffd9a0', 10.5); sun.castShadow = true; const big = Math.min(screen.width, screen.height) > 700; softShadows(big)
  Object.assign(sun.shadow.camera, { left: -4.2, right: 4.2, top: 4.2, bottom: -4.2, near: 1, far: 40 }); const hemi = new T.HemisphereLight(); scene.add(sun, sun.target, hemi)
  world = build(scene, M, X, STOPS, big)
  bus = new T.Group(); body = new T.Group(); bus.add(body); scene.add(bus)
  car = truck(M, X, body, lamps); const paint = car.paint
  const solid = k => { const m = new T.Mesh(geo(M[k]), paint); m.castShadow = m.receiveShadow = true; return m }
  body.add(shell = solid('bus')); car.shell = shell; chair = seat({ body, car, X, big, sound }); cargo = new T.Group(); cargo.position.set(0, 2.09, 0.25); for (let i = 0; i < 5; i++) { const o = M['pc' + i], m = solid('pc' + i); m.position.set(o.at[0], o.at[1] - 2.09, o.at[2] - 0.25); m.userData.h = o.half; cargo.add(m); packs.push(m) } body.add(cargo)
  strewn = lit(new T.MeshStandardMaterial({ map: X.bus_c, roughnessMap: X.bus_m, metalnessMap: X.bus_m, roughness: 1, metalness: 1, envMapIntensity: 1.6 }), { kind: 'bus', key: 'strewn' })
  for (const [n, x, z] of [['wheel_fr', 0.8, -1.13], ['wheel_rr', 0.8, 1.13], ['wheel_fl', -0.8, -1.13], ['wheel_rl', -0.8, 1.13]]) { const w = wheels[n] = new T.Group(); w.position.set(x, WR, z); w.rotation.order = 'YXZ'; const m = solid('wheel'); if (x < 0) m.rotation.y = Math.PI; w.add(m); bus.add(w) }
  for (const s of STOPS) { const g = new T.Group(); let flag; for (const k of ['mb_post', 'mb_box', 'mb_door', 'mb_flag']) { const m = part(M[k]); if (k === 'mb_flag') { flag = new T.Group(); flag.position.set(...M[k].pivot); flag.rotation.z = -1.5; flag.add(m); g.add(flag) } else g.add(m) }
    const z = -s, x = roadX(z) + 3.2 / Math.cos(roadA(z)); g.position.set(x, height(x, z), z); g.rotation.y = -roadA(z); g.scale.setScalar(1.25); scene.add(g); boxes.push({ g, flag }) }
  fx = effects(scene, X); way = course(scene, M, X, fx, sound, STOPS, world.kit); rival = ghost(scene, M); zoo = animals(scene, M, X, way, STOPS, sound)
  // A lantern stands on every post box, so it shows through the mist.
  const wood = lit(new T.MeshStandardMaterial({ map: X.obs_d, normalMap: X.obs_n, roughness: 0.8, vertexColors: true }), { kind: 'bus', key: 'loose' }), glow = new T.MeshBasicMaterial({ color: new T.Color(4.2, 2.2, 0.7) })
  for (const b of boxes) { b.g.updateMatrixWorld(true); const top = new T.Box3().setFromObject(b.g.children[1]).max.y, m = new T.Mesh(geo(M.lantern), wood), w = new T.Mesh(new T.SphereGeometry(0.045, 10, 8), glow); m.castShadow = true; m.position.y = (top - b.g.position.y) / 1.25 - 0.01; w.position.y = m.position.y + 0.17; b.g.add(m, w) }
  env = new T.Mesh(new T.BoxGeometry(0.46, 0.02, 0.3), lit(new T.MeshStandardMaterial({ color: '#fff4da', emissive: '#6b5a38', roughness: 0.6 }), { kind: 'bus', root: 'bus', key: 'part' })); env.visible = false; scene.add(env)
  rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter })
  post = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, uniforms: { gr: { value: new T.Vector3(1, 1, 1) }, mini: { value: 1 }, bo: { value: 0 }, t: { value: rt.texture }, px: { value: new T.Vector2() }, asp: { value: 1 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `uniform sampler2D t;uniform vec2 px;uniform float bo,mini;uniform vec3 gr;varying vec2 v;
    ${TONE}
    void main(){float r=(smoothstep(.60,1.,v.y)*1.+smoothstep(.13,0.,v.y)*.8)*mini;vec3 c=textureLod(t,v,0.).rgb;
      vec2 rad=(v-vec2(.5,.46))*bo*smoothstep(.18,.62,length(v-vec2(.5,.46)));if(r+dot(rad,rad)*400.>.02){float R=r*.0085;vec3 s=c;for(int i=1;i<14;i++){float f=float(i),a=f*2.39996;s+=min(textureLod(t,v+vec2(cos(a)*px.y/px.x,sin(a))*sqrt(f/14.)*R-rad*f/14.*.16,0.).rgb,vec3(4.));}c=s/14.;}
      if(uAOk>0.){float a=pow(max(occ(v),.38),uAOk);if(uAOonly){gl_FragColor=vec4(vec3(a),1.);return;}c*=mix(a,1.,smoothstep(1.5,5.,max(c.r,max(c.g,c.b))));}
      vec3 b=textureLod(t,v,4.).rgb*.35+textureLod(t,v,5.5).rgb*.4+textureLod(t,v,7.).rgb*.25;c+=max(b-.42,0.)*.38;c=mix(c,b,.03);
      c=tone(c);c=pow(c,vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.6);c*=gr;vec2 q=v-.5;c*=1.-dot(q,q)*.62;
      c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5)-.5)/160.;gl_FragColor=vec4(c,1.);}` })); post.frustumCulled = false
  finish = look({ R, rt, post, sun, cam, big }); finish.changed = () => chair.on && lens()
  // Light hanging in the mist in front of the headlights
  { const g = new T.CylinderGeometry(0.16, 2.3, 11, 20, 1, true); g.translate(0, -5.5, 0); g.rotateX(Math.PI / 2 - 0.05); beam = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { k: { value: 0 } }, vertexShader: 'varying vec3 n,e;varying float t;void main(){t=uv.y;vec4 w=modelMatrix*vec4(position,1.);n=mat3(modelMatrix)*normal;e=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: 'uniform float k;varying vec3 n,e;varying float t;void main(){float r=abs(dot(normalize(n),normalize(e)));gl_FragColor=vec4(vec3(1.,.84,.56)*k*r*r*t*t,1.);}' })); beam.position.set(0, 0.905, -1.85); beam.renderOrder = 9; body.add(beam) }
  town = village(R, scene, cam, M, X, way, fx); sky = moods({ R, scene, sun, hemi, X, post, lamps })
  addEventListener('resize', size); size(); reset()
}
let tall = false, snap = false
// On a big sharp screen every pixel costs as much as on a phone and can be told apart far less.
const MAXPX = 3.4e6
function size() { const w = innerWidth, h = innerHeight; tall = h > w; const p = Math.min(devicePixelRatio, 2, Math.max(1, Math.sqrt(MAXPX / (w * h)))) * ratio; R.setPixelRatio(p); R.setSize(w, h, false); rt.setSize(Math.round(w * p), Math.round(h * p)); finish.size(); post.material.uniforms.px.value.set(w, h); cam.aspect = w / h; lens() }
function lens() { cam.fov = chair.on ? finish.L.view.wide + (tall ? 14 : 0) + (calm ? 0 : 6 * S.kick) : (tall ? 56 : 42) + (calm ? 0 : 10 * S.kick); cam.updateProjectionMatrix(); PX.value = rt.height / 2 / Math.tan(cam.fov * Math.PI / 360) }
function reset() { S.tour = false; S.dip = [9, 9, 9, 9]; S.pane = null; S.pan = S.sv = S.yr = 0; chair?.front.clear(); Object.assign(S, { x: roadX(0), z: 0, a: roadA(0), v: 0, st: 0, stop: 0, fly: 0, va: roadA(0), h: null, vY: 0, P: 0, vP: 0, R: 0, vR: 0, charge: 1, burst: false, brake: false, kick: 0, drip: 0, wet: 0, kx: 0, kz: 0, time: 0, said: '', look: 0, flag: null, note: 0, lose: 0, say: null, packs: 5, leapT: 0, leapt: -1, j0: null, jump: 0, far: 0, dry: true, pop: 0 }); packs.forEach(m => m.visible = true); packed(); $('pop').className = $('pk').className = ''; $('note').className = ''; env.visible = false; fx.clear(); way.reset(); S.splits = []; S.seen = []; rival.load(COURSE.day); rival.reset(); zoo.reset(); S.fox = 0; S.foxy = ''; Object.assign(S, { home: 0, hc: 0, mud: 0.1, wave: 0, park: 0, last: null }); $('skip').hidden = true; today_(); count(); $('say').className = ''; S.camA = S.a; for (const b of boxes) b.flag.rotation.z = -1.5; mail() }
const mail = () => [...$('mail').children].forEach((e, i) => e.classList.toggle('on', i < S.stop))

const BOX = '<svg width="24" height="22" viewBox="0 0 24 22" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M2 6l10-4 10 4v10l-10 4-10-4zM2 6l10 4 10-4M12 10v10"/></svg>'
function packed() { $('pk').innerHTML = `${BOX}<b>${S.packs}</b>`; $('pk').setAttribute('aria-label', `남은 소포 ${S.packs}개`) }
function pop(t, n = 1, bad) { const e = $('pop'); e.textContent = t; e.className = ''; void e.offsetWidth; e.className = bad ? 'on ' + (bad === true ? 'bad' : bad) : 'on'; S.pop = bad === 'slow' ? 2.2 : 1.3; if (!bad) sound.nice(n) }
// The top of the pile goes first.
const ORDER = [4, 3, 1, 0, 2]
function lose() {
  let n = 0; while (S.lose > 0) { S.lose--; if (!S.packs) continue; const m = packs[ORDER[5 - S.packs]]; S.packs--; n++; m.visible = false; m.updateWorldMatrix(true, false); const p = new T.Vector3(), q = new T.Quaternion(); m.matrixWorld.decompose(p, q, v1)
    const o = Math.random() < 0.5 ? -1 : 1, u = 1.2 + Math.random() * 1.6; way.drop(m.geometry, strewn, p, q, m.userData.h, new T.Vector3(Math.sin(S.va) * S.v * 0.8 + Math.cos(S.a) * o * u, 2.2 + Math.random(), -Math.cos(S.va) * S.v * 0.8 + Math.sin(S.a) * o * u)) }
  if (n) { packed(); $('pk').className = ''; void $('pk').offsetWidth; $('pk').className = 'hit'; S.pkT = 1; pop(S.packs ? `소포가 떨어졌어요! ${S.packs}개 남음` : '소포를 모두 잃었어요', 1, true) }
}
const input = () => { let k = S.key; for (const x of S.touch.values()) k += x; return clamp(k, -1, 1) }
const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a))
const PAN = 1.1, CRUISE = 8.6, BURST = 16.5
function boost() { if (S.mode === 'drive' && S.charge >= 1 && !S.brake && (STOPS[S.stop] ?? 1e9) + S.z > 34) { S.burst = true; S.shake = Math.max(S.shake, 0.4); sound.boost() } }
function drive(dt) {
  const d = side(S.x, S.z), ra = roadA(S.z), home = S.mode === 'home', rem = (home ? END : STOPS[S.stop] ?? 1e9) + S.z, off = Math.abs(d) > 2.4, coming = rem < 15, on = S.mode === 'drive', go = on || home, v0 = S.v, a0 = S.a
  if (S.brake || !on || rem < 24) S.burst = false
  if (S.burst) { S.charge -= dt / 2.0; if (S.charge <= 0) { S.charge = 0; S.burst = false } } else S.charge = Math.min(1, S.charge + dt / 11)
  let want = !go || S.brake ? 0 : home ? 7.6 : S.burst ? BURST : off ? 5 : CRUISE, k = on ? input() : 0, stop = !go ? 6 : S.brake ? 9.5 : S.v > CRUISE + 0.5 ? 3 : 4.5
  want *= 1 - 0.42 * S.wet
  if (rem < 45 && go) { if (home && rem < 1) S.park += dt; const lim = Math.sqrt(Math.max(0, 2 * 3 * (rem - 0.05))); if (lim < want) { want = lim; stop = 9 } if (S.v > lim) stop = 12 }
  if (coming && on || home) k = clamp(((home ? 0 : 0.9) - d) * 0.5 + wrapA(roadA(S.z - 3) - S.a) * 2.5, -1, 1)
  const grounded = S.air < 0.08
  // Flat out at the bank of a brook, the bus takes off.
  if (S.leapT > 0) S.leapT -= dt
  if (S.burst && S.v > 13 && grounded) { const i = Math.round(-S.z / 150), w = brook(S.x + Math.sin(S.a) * 1.2, S.z - Math.cos(S.a) * 1.2); if (w < 5.2 && S.leapt !== i) { S.leapt = i; S.leapT = 0.9; S.vY = 3.5; S.vP = 0.5; S.dry = true; sound.boost() } }
  if (grounded) { S.v += clamp(want - S.v, -stop * dt, (S.burst ? 11 : 3) * dt); if (on && want > 0) S.v -= (S.slope * 3.4 + S.wet * S.v * 0.9) * dt }
  S.v = Math.max(0, S.v); if (S.v < 0.02 && want < 0.3) S.v = 0
  // The wheel is wound on by hands that need a moment: it gathers speed, runs at a steady rate and eases into the lock,
  // then runs back by itself a little quicker. The body follows later still, once the tyres have taken up the load.
  const F = finish.L.drive, heavy = on && !coming && F.on ? F.weight : 0
  if (heavy) { const rate = (k && k * S.st >= 0 ? 2.4 : 4.0) / heavy, hurry = (k && k * S.st >= 0 ? 17 : 26) / heavy * dt; S.sv += clamp(clamp((k - S.st) * 8, -rate, rate) - S.sv, -hurry, hurry); S.st = clamp(S.st + S.sv * dt, -1, 1) }
  else { const was = S.st; S.st += (k - S.st) * Math.min(1, dt * 6); S.sv = clamp((S.st - was) / dt, -3, 3) }
  S.yr += (S.v / 2.26 * Math.tan(S.st * 0.27 / (1 + (S.v / 13) ** 2)) * (grounded ? 1 : 0.2) - S.yr) * (1 - Math.exp(-dt * (heavy ? 14 / heavy : 60)))
  S.a += S.yr * dt
  // The bus helps a little: it leans back towards the road, harder the further it strays.
  const e = wrapA(roadA(S.z - S.v * 0.5) - S.a) * (S.v > 0.05 ? 1 : 0), h = heavy ? 1.05 - 0.7 * Math.min(1, Math.abs(S.st) * 1.6) : k ? 0.35 : 1.05
  S.a += e * h * Math.min(1.6, S.v / 5) * dt; const over = Math.abs(d) - 2.1; if (over > 0 && !coming) S.a -= Math.sign(d) * over * 0.75 * Math.min(1.8, S.v / 4) * dt
  S.a = ra + clamp(wrapA(S.a - ra), -0.62, 0.62)
  // Tyres on dirt: the way it moves trails the way it points, more so when braking, wet or flat out.
  S.va += wrapA(S.a - S.va) * (1 - Math.exp(-dt * (coming ? 14 : S.brake ? 3 : S.wet > 0.3 ? 2.6 : S.burst ? 3.6 : off ? 4 : 5.5))); if (S.v < 0.5) S.va = S.a
  S.x += Math.sin(S.va) * S.v * dt; S.z -= Math.cos(S.va) * S.v * dt
  S.x += S.kx * dt; S.z += S.kz * dt; const kd = Math.exp(-dt * 5); S.kx *= kd; S.kz *= kd
  S.side0 = d; way.step(dt, S, on); meet(zoo.step(dt, S, on)); if (on) { S.time += dt; tick(); warn(-S.z) }
  const nd = side(S.x, S.z); if (Math.abs(nd) > 4.2) S.x += (Math.sign(nd) * 4.2 - nd) / Math.cos(ra)
  const f = 1 - Math.exp(-dt * 12); S.lon += ((S.v - v0) / dt - S.lon) * f; S.lat += (clamp(wrapA(S.a - a0) / dt, -2, 2) * S.v - S.lat) * f
  S.kick += ((S.burst ? 1 : 0) - S.kick) * (1 - Math.exp(-dt * (S.burst ? 7 : 2.2)))
  sound.drive(S.v, off, S.burst, S.wet, grounded ? (S.brake && S.v > 1.5 ? 1 : Math.min(1, Math.abs(wrapA(S.a - S.va)) * 5)) : 0)
  if (home && rem < 0.6 && S.v < 0.7) S.v = 0
  if (on && rem < 0.6 && S.v < 0.7) { S.mode = 'give'; S.fly = 0; S.v = 0 }
  $('dist').textContent = Math.max(0, Math.round(rem < 1e8 ? rem : 0)); const from = S.stop ? STOPS[S.stop - 1] : 0; $('bar').firstChild.style.transform = `scaleX(${clamp((-S.z - from) / ((STOPS[S.stop] ?? 1e9) - from), 0, 1)})`
  dial()
}
// A word before the first of each kind, and before every log.
const SAY = { brook: '개울! 부스터로 뛰어넘기', rock: '바위를 피하세요', wall: '부스터로 뚫고 가세요!' }
// A fox on the road: waiting for it earns back a lost parcel, or a full booster.
function meet(w) {
  if (w === 'warn') { if (S.foxy !== 'on') { S.foxy = 'on'; $('hint').hidden = true; $('say').textContent = '여우가 건너요! 멈춰 주세요'; $('say').className = 'on red' } }
  else if (S.foxy === 'on') { S.foxy = ''; $('say').className = '' }
  if (w === 'gift') { S.fox++; S.charge = 1; if (S.packs < 5) { S.packs++; packs[ORDER[5 - S.packs]].visible = true; packed(); pop('여우가 소포를 찾아 줬어요!', 4) } else pop('여우가 고맙대요! +100', 4) }
  if (w === 'fled') pop('여우가 놀라 달아났어요', 1, 'slow')
}
function warn(s) { if (S.foxy === 'on') return; const [k, m] = way.ahead(s), id = k + Math.round(s + m), far = (k === 'wall' || k === 'brook' ? 34 : 24) + (chair.on ? 6 : 0); if (k === 'brook' && S.charge < 1 && !S.burst && S.said !== id) { if (S.said) $('say').className = ''; return } if (m < far && m > 3 && S.said !== id) { S.said = id; if (k !== 'rock' || !S.rock) { if (k === 'rock') S.rock = true; $('hint').hidden = true; $('say').textContent = SAY[k]; $('say').className = 'on' + (k === 'log' ? ' red' : '') } } else if (S.said && m > far + 1 || m <= 3) $('say').className = '' }
let tsec = -1
function tick() { const n = Math.floor(S.time); if (n !== tsec) { tsec = n; $('time').textContent = `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}` } }
// Speedometer and the booster's charge
const A0 = -120, A1 = 120, VMAX = 70, pt = (a, r) => { const t = a * Math.PI / 180; return `${(60 + Math.sin(t) * r).toFixed(1)} ${(60 - Math.cos(t) * r).toFixed(1)}` }, arc = (a, b, r) => `M${pt(a, r)}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${pt(b, r)}`
$('dial').innerHTML = `<svg viewBox="0 0 120 100" aria-hidden="true"><path d="${arc(A0, A1, 50)}" class="rim"/><path d="${arc(A0 + 240 * 45 / VMAX, A1, 50)}" class="hot"/>${Array.from({ length: 8 }, (_, i) => { const a = A0 + i * 240 / 7; return `<path d="M${pt(a, 46)}L${pt(a, 40)}" class="tick"/>` }).join('')}<path id="needle" d="M60 64L60 18" /><circle cx="60" cy="60" r="5"/></svg><b id="kmh">0</b><span>km/h</span>`
let shown = -1, sc = -1
function dial() { const k = S.v * 3.6, n = Math.round(k); $('needle').setAttribute('transform', `rotate(${(A0 + 240 * Math.min(1, k / VMAX)).toFixed(1)} 60 60)`); if (n !== shown) $('kmh').textContent = shown = n
  const c = Math.floor(S.charge * 60); if (c !== sc) { sc = c; $('boost').style.setProperty('--c', c / 60); $('boost').classList.toggle('full', S.charge >= 1); $('boost').classList.toggle('hot', S.burst) } }
const v1 = new T.Vector3(), v2 = new T.Vector3()
// Three stamps: arrived, kept the parcels, was quick.
const FAST = 70, KEEP = 4, clock = t => `${Math.floor(t / 60)}분 ${String(Math.floor(t % 60)).padStart(2, '0')}초`
const points = () => 300 + S.packs * 100 + way.near * 30 + S.fox * 100 + Math.round(S.jump) * 5 + Math.max(0, Math.round(120 - S.time)) * 10
function result(l) {
  const p = points(), d = mem.get('day', {}), old = d.day === COURSE.day ? d : {}, first = !old.top
  mem.set('day', { day: COURSE.day, best: Math.min(old.best || 1e9, S.time), top: Math.max(old.top || 0, p) }); rival.save(COURSE.day, S.time, S.splits)
  const st = [['배달', true], ['짐지킴', S.packs >= KEEP], ['신속', S.time <= FAST]]
  return `<div class="st">${st.map(([t, ok]) => `<i class="${ok ? 'ok' : ''}">${t}</i>`).join('')}</div><div class="pts"><b>${p.toLocaleString()}</b>점${first ? '' : p > old.top ? ' <em>오늘 새 기록!</em>' : ''}</div><div class="nums">시간 <b>${clock(S.time)}</b> · 소포 <b>${S.packs}/5</b><br>아슬아슬 <b>${way.near}번</b> · 점프 <b>${Math.round(S.far)}m</b> · 여우 <b>${S.fox}번</b></div><div class="nums dim">${first ? '다시 달리면 방금 달린 내 우편차가 함께 달려요' : `오늘 최고 ${old.top.toLocaleString()}점 · ${clock(old.best)}`}<br>짐지킴: 소포 ${KEEP}개 이상 · 신속: ${clock(FAST)} 안에</div>`
}
// The box of letters
let back = null
function book(i = -1) {
  const have = got(), n = LETTERS.length, l = have.includes(i) ? LETTERS[i] : null
  $('bk').innerHTML = `<small>편지함 ${have.length}/${n}</small><div class="read">${l ? `<small>${l[0]}</small><p>${l[1]}</p>` : `<p class="dim">${have.length ? '봉투를 누르면 편지가 열려요' : '우체통에 도착하면 편지를 한 통씩 받아요'}</p>`}</div><div class="env">${LETTERS.map((q, j) => have.includes(j) ? `<button data-i="${j}" class="${j === i ? 'sel' : ''}" aria-label="${q[0]}">${ENV}</button>` : `<span aria-hidden="true">${ENV}</span>`).join('')}</div><button class="go" id="shut">닫기</button><small class="by">여우: PixelMannen, tomkranis, @AsoboStudio·@scurest · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>, 다듬어 씀</small>`
  if ($('book').hidden) { back = document.activeElement; $('book').hidden = false }
  if (i < 0) $('shut').focus({ preventScroll: true }); else $('bk').querySelector('.sel')?.focus({ preventScroll: true })
}
function shut() { $('book').hidden = true; count(); back?.focus?.({ preventScroll: true }) }
$('book').onclick = e => { const b = e.target.closest('button'); if (b?.dataset.i) book(+b.dataset.i); else if (b || e.target === $('book')) shut() }
$('book').addEventListener('keydown', e => { if (e.key === 'Escape') shut(); e.stopPropagation() })
const count = () => { for (const b of document.querySelectorAll('.box')) b.innerHTML = `${ENV}편지함 ${got().length}/${LETTERS.length}` }
const today_ = () => { const [, m, d] = COURSE.day.split('-'); $('day').textContent = `${+m}월 ${+d}일의 길${MOOD[sky?.now] ? ' · ' + MOOD[sky.now].name : ''}` }
function give(dt) {
  const f0 = S.fly; S.fly += dt; const b = boxes[S.stop], t = clamp((S.fly - 0.35) / 1.15, 0, 1); env.visible = S.fly > 0.35 && t < 1
  v1.set(...(chair.on ? [0.05, 1.3, -0.75] : [0.1, 2.55, 0.2])).applyMatrix4(bus.matrixWorld); v2.set(-0.32, 1.2, 0).applyMatrix4(b.g.matrixWorld); env.position.lerpVectors(v1, v2, t); env.position.y += Math.sin(t * Math.PI) * 1.3; env.rotation.set(t * 5, t * 7, 0.4)
  if (f0 < 1.5 && S.fly >= 1.5) { sound.chime(); S.flag = { b, t: 0 } }
  // On the way, the letter opens above the road and the bus is off again at once from where it stands.
  if (S.fly >= 1.6 && !S.splits[S.stop]) S.splits[S.stop] = +S.time.toFixed(2)
  // The last one: the road is done, so the truck drives itself on into the village.
  if (S.fly >= 1.6 && S.stop === STOPS.length - 1 && town.ready) { const l = letter(S.seen); S.seen.push(l.i); S.stop++; mail(); env.visible = false; S.last = l; S.res = result(); S.mode = 'home'; S.home = 0.001; S.park = 0; S.note = 7.5; $('nt').innerHTML = `${l.from}${l.fresh ? ' <em>새 편지</em>' : ''}`; $('np').textContent = l.text; $('note').className = 'on'; $('say').className = $('pop').className = ''; $('hud').hidden = $('ctl').hidden = $('hint').hidden = true; pedal(false); label('건너뛰기'); $('skip').hidden = false; $('eye').hidden = true; sound.home(); return }
  if (S.fly >= 1.6 && S.stop < STOPS.length - 1) { sound.ready(); const gap = rival.split(S.stop, S.time), l = letter(S.seen); S.seen.push(l.i); S.stop++; mail(); env.visible = false; S.mode = 'drive'; S.note = 7.5; $('nt').innerHTML = `${l.from}${l.fresh ? ' <em>새 편지</em>' : ''}`; $('np').textContent = l.text; if (gap !== null) pop(Math.abs(gap) < 0.1 ? '최고 기록과 나란히!' : `최고 기록보다 ${Math.abs(gap).toFixed(1)}초 ${gap > 0 ? '빨라요' : '늦어요'}`, 2, gap < 0 ? 'slow' : false); $('note').className = 'on'; return }
  if (S.fly > 2.2) { S.stop++; mail(); S.last = letter(S.seen); S.seen.push(S.last.i); S.res = result(); card() }
}
function label(t) { $('skip').innerHTML = t + '<kbd>엔터</kbd>' }
function card() {
  { S.mode = 'letter'; S.tour = false; $('eye').hidden = true; const l = S.last; $('note').className = ''; S.note = 0; $('skip').hidden = true; $('ln').innerHTML = `${l.from}${l.fresh ? ' <em>새 편지</em>' : ''}`; $('lt').textContent = l.text; $('next').textContent = '다시 달리기'; $('res').innerHTML = S.res; count(); $('say').className = ''; $('letter').hidden = false; $('hud').hidden = $('ctl').hidden = true; S.brake = false; $('brake').classList.remove('on'); $('next').focus({ preventScroll: true }) }
}
const CF = [1.13, 1.13, -1.13, -1.13], CR = [-0.8, 0.8, -0.8, 0.8], WN = ['wheel_fl', 'wheel_fr', 'wheel_rl', 'wheel_rr'], rnd = (a, b) => a + Math.random() * (b - a)
// Four springs hold the body up. Each pushes by how far its own wheel is squeezed, and none can pull the bus down,
// so over a sharp root the wheels really do leave the ground.
function springs(dt, H) {
  const n = 5, q = dt / n, K = 30, D = 1.75, was = S.h || H, hv = H.map((y, i) => clamp((y - was[i]) / dt, -4, 4)); let touch = 0, ay = 0
  for (let s = 1; s <= n; s++) {
    ay = 0; let ap = S.lon * 0.95, ar = -S.lat * (finish.L.drive.on ? 0.85 : 0.50); touch = 0
    for (let i = 0; i < 4; i++) {
      const g = was[i] + (H[i] - was[i]) * s / n, sq = g - (S.Y + S.P * CF[i] - S.R * CR[i]), up = hv[i] - (S.vY + S.vP * CF[i] - S.vR * CR[i])
      let F = K * sq + D * up + (sq > 0.13 ? 170 * (sq - 0.13) : 0); if (F <= -2.45) F = -2.45; else touch++; if (F > 9) F = 9 + (F - 9) * 0.22
      ay += F; ap += F * CF[i]; ar -= F * CR[i]
    }
    S.vY += ay * q; S.vP += ap / 1.25 * q; S.vR += ar / 0.62 * q; S.vY = Math.min(S.vY, S.leapT > 0 ? Math.max(1.7, 3.5 - (0.9 - S.leapT) * 9) : 1.7); S.vP = clamp(S.vP, -1.7, 1.7); S.vR = clamp(S.vR, -1.8, 1.8); S.Y += S.vY * q; S.P += S.vP * q; S.R += S.vR * q
  }
  { const belly = height(S.x, S.z) - 0.12; if (S.Y < belly) { S.Y = belly; S.vY = Math.max(0, S.vY) } }
  S.P = clamp(S.P, -0.5, 0.5); S.R = clamp(S.R, -0.4, 0.4); S.h = H
  const flew = S.air; S.air = touch ? 0 : S.air + dt
  if (!touch && !flew) S.j0 = [S.x, S.z]
  if (touch && flew && S.j0 && S.mode === 'drive') { const m = Math.hypot(S.x - S.j0[0], S.z - S.j0[1]); if (m >= 6) { S.jump += m; S.far = Math.max(S.far, m); S.charge = Math.min(1, S.charge + 0.2); pop(`점프! ${Math.round(m)}m`, 3) } S.j0 = null }
  if (touch && flew > 0.09 && S.mode === 'drive') { const p = Math.min(1, flew * 3); sound.thump(p); S.shake = Math.max(S.shake, p * 0.8); return [ay, p] }
  return [ay, 0]
}
// A wheel goes in: a sheet of water off that tyre, out to its side and up. It leaves the tyre a little faster than the
// truck runs, so from the seat it rises beside the bonnet before it comes back at the glass.
function plunge(x, w, z, sd, back, s, c, bx, bz) {
  const p = Math.min(1, S.v / 11) * (back ? 0.6 : 1)
  for (let n = 0; n < 75 * p; n++) { const o = rnd(0.5, 4.2) * p * (n % 5 ? sd : -sd * 0.5), f = rnd(0.35, back ? 0.8 : 1.3) * S.v, l = rnd(-0.12, 0.2); fx.splash(x + s * l + c * sd * 0.12, w + 0.03, z - c * l + s * sd * 0.12, c * o - bx * f, rnd(1.5, 5.6) * p, s * o - bz * f, 1); if (n % 6 === 0) fx.spray(x + s * l + c * sd * 0.18, w + 0.08, z - c * l + s * sd * 0.18, c * o * 0.6 - bx * f * 0.75, rnd(1.5, 3.8) * p, s * o * 0.6 - bz * f * 0.75, 1) }
}
function pose(dt) {
  const s = Math.sin(S.a), c = Math.cos(S.a), X4 = CF.map((f, i) => S.x + s * f + c * CR[i]), Z4 = CF.map((f, i) => S.z - c * f + s * CR[i]), H = X4.map((x, i) => ground(x, Z4[i]))
  if (!S.h) { S.Y = (H[0] + H[1] + H[2] + H[3]) / 4; S.P = (H[0] + H[1] - H[2] - H[3]) / 4 / 1.13; S.R = (H[0] + H[2] - H[1] - H[3]) / 4 / 0.8; S.cy = S.Y }
  S.slope = (H[0] + H[1] - H[2] - H[3]) / 2 / 2.26
  const [ay, land] = springs(dt, H), avg = (H[0] + H[1] + H[2] + H[3]) / 4; S.cy += (avg - S.cy) * (1 - Math.exp(-dt * 5)); const y = S.cy
  bus.position.set(S.x, S.Y, S.z); bus.rotation.set(S.P, -S.a, -S.R, 'YXZ')
  body.position.y = S.mode !== 'load' ? Math.sin(S.t * 46) * (S.burst ? 0.006 : S.v < 0.3 ? 0.0022 : 0.001) : 0
  // The luggage has a will of its own.
  S.lvz += (-190 * S.lz - 3.4 * S.lvz + S.lat * 2.6 + S.vR * 9) * dt; S.lvx += (-190 * S.lx - 3.4 * S.lvx + S.lon * 1.5 - S.vP * 8) * dt; S.lz = clamp(S.lz + S.lvz * dt, -0.10, 0.10); S.lx = clamp(S.lx + S.lvx * dt, -0.07, 0.07)
  S.lvy += (-9.8 * 0.7 - clamp(ay, -9.8, 30) * 0.9) * dt; S.ly += S.lvy * dt; if (S.ly <= 0) { S.ly = 0; S.lvy = S.lvy < -0.5 ? -S.lvy * 0.25 : 0 } if (S.ly > 0.13) { S.ly = 0.13; S.lvy = Math.min(0, S.lvy) }
  cargo.position.y = 2.09 + S.ly; cargo.rotation.set(S.lx, 0, S.lz)
  S.spin -= S.v * dt / WR * (S.brake && S.v > 1 ? 0.25 : 1)
  WN.forEach((w, i) => { const o = wheels[w]; o.rotation.x = S.spin; if (i < 2) o.rotation.y = -S.st * 0.42; const t = WR + clamp(H[i] - (S.Y + S.P * CF[i] - S.R * CR[i]), -0.13, 0.14); o.position.y += (t - o.position.y) * (1 - Math.exp(-dt * 40)) })
  bus.updateMatrixWorld()
  { const w = waterAt(S.x, S.z) > -90, deep = S.wet > 0.2 && brook(S.x, S.z) < 6; S.mud = clamp(S.mud + dt * (deep ? -0.30 * S.wet : w && S.wet > 0.2 ? 0.45 : S.mode === 'drive' ? S.v / 8.6 * (Math.abs(S.side0) > 2.4 ? 0.035 : 0.009) + (S.kick > 0.5 ? 0.02 : 0) : 0), 0.08, 0.62)
    S.wave = S.mode === 'give' && S.fly > 0.3 || S.home > 0 && S.hc > 0.55 ? 1 : 0; const near = S.mode === 'drive' && (STOPS[S.stop] ?? 1e9) + S.z < 26 || S.mode === 'give'; car.step(dt, S, { stop: S.mode !== 'title' && (S.brake || S.lon < -1.6 && S.v > 0.3 || S.mode === 'give' || S.home > 0 && S.v < 0.3), blink: near, look: S.home > 0 ? S.hc * 1.05 : near ? -0.5 : zoo.active ? 0 : null, mood: sky.now }) }
  // What the wheels throw up
  let wet = 0, wx = 0, wz = 0; for (let i = 0; i < 4; i++) S.dip[i] += dt; const bx = -Math.sin(S.va), bz = Math.cos(S.va), slip = Math.abs(wrapA(S.a - S.va)), chance = p => Math.random() < p * dt
  if (S.mode !== 'load') for (let i = 0; i < 4; i++) {
    // Only a tyre that is really down in water that can be seen throws any of it.
    const x = X4[i], z = Z4[i], g = H[i], low = S.Y + S.P * CF[i] - S.R * CR[i], sole = low + clamp(g - low, -0.13, 0.14), w = waterAt(x, z), dp = w > -90 && sole < w ? depthAt(x, z, g) : 0, back = i > 1, sd = Math.sign(CR[i])
    if (dp > 0.014) { wet += 0.25; wx += x; wz += z
      if (S.dip[i] > 0.5 && S.v > 2) plunge(x, w, z, sd, back, s, c, bx, bz)
      S.dip[i] = 0
      if (S.v > 0.8) { let n = S.v * (back ? 9 : 16) * dt * (1 + S.kick); for (n += Math.random(); n >= 1; n--) { const o = rnd(0.5, 2.6) * Math.min(1.5, S.v / 7), f = rnd(-0.1, 0.55) * S.v; fx.splash(x + c * sd * 0.15, w + 0.03, z + s * sd * 0.15, c * sd * o - bx * f, rnd(1, 3.9) * Math.min(1.35, S.v / 7), s * sd * o - bz * f, 1); if (Math.random() < 0.26) fx.spray(x + c * sd * 0.2, w + 0.1, z + s * sd * 0.2, c * sd * o * 0.8 - bx * f * 0.6, rnd(0.8, 2.2), s * sd * o * 0.8 - bz * f * 0.6, Math.min(1, S.v / 7)) } }
    } else if (S.air < 0.02 && back) {
      const k = clamp(S.v / 9, 0, 1.5) * (1 - 0.97 * ss(568, 577, -S.z)) * (S.drip > 0.3 ? 0.25 : 1), hard = S.burst || S.brake && S.v > 1.5 ? 1.7 : 1 + slip * 4
      if (S.v > 1 && chance(15 * k * hard)) fx.dust(x, g + 0.12, z, bx * S.v * -0.25 + c * sd * 0.3, bz * S.v * -0.25 + s * sd * 0.3, Math.min(1.35, k * hard * 0.85))
      if (S.v > 3 && chance(7 * k * hard * hard)) fx.clod(x, g + 0.05, z, bx * S.v * 0.2, bz * S.v * 0.2, Math.min(1.3, k * hard * 0.7))
      if (S.drip > 0.2 && chance(26 * S.drip)) fx.splash(x, g + 0.35, z, -bx * S.v * 0.5, rnd(0.2, 1), -bz * S.v * 0.5)
    } else if (S.brake && S.v > 2 && !back && chance(12)) fx.dust(x, g + 0.1, z, -bx * S.v * 0.4, -bz * S.v * 0.4, 0.7)
    if (land) for (let n = 0; n < 5; n++) fx.dust(x, g + 0.08, z, c * sd * rnd(0.6, 1.8), s * sd * rnd(0.6, 1.8), 0.9 * land, 0.4)
  }
  // The first wheel in: the jolt and the sound come at once, the glass only when the water has flown that far.
  if (wet > 0.2 && S.wet < 0.05 && S.v > 2.5) { const p = Math.min(1, S.v / 11); sound.splash(p); S.shake = Math.max(S.shake, 0.55 * p); S.v *= 1 - 0.16 * p; if (chair.on) S.pane = { t: 0.24, p, brk: brook(S.x, S.z) < 9 } }
  if (S.pane && (S.pane.t -= dt) <= 0) { const { p, brk } = S.pane; S.pane = null; if (chair.on) { chair.front.water((brk ? 0.95 : 0.5) * p); if (!brk) { chair.front.muck(p, Math.round(34 * p)); sound.muck(p) } } }
  if (chair.on && S.mode === 'drive' && S.v > 4 && S.air < 0.05 && !wet && chance((S.burst ? 2.6 : 0.3 + S.drip * 1.6) + slip * 5)) { chair.front.muck(S.burst ? 0.35 : 0.18, 1); if (Math.random() < 0.5) sound.muck(0.35) }
  if (chair.on && wet && !S.pane && S.v > 3 && chance(9)) chair.front.water(0.05)
  S.wet += (wet - S.wet) * (1 - Math.exp(-dt * 14)); S.drip = wet ? 1 : Math.max(0, S.drip - dt / 3.5)
  if (wet) { S.wkx = wx / wet / 4; S.wkz = wz / wet / 4 }
  U.uWake.value.set(S.wkx ?? S.x, S.wkz ?? S.z, S.wet * Math.min(1, S.v / 5), 0)
  if (S.mode !== 'load') fx.track([2, 3].map(i => [X4[i], Z4[i], S.air > 0 || waterAt(X4[i], Z4[i]) > H[i] || -S.z > 574 ? 0 : 0.34 + 0.4 * S.drip + (S.brake ? 0.25 : 0)]), S.a, S.v * dt)
  if (S.kick > 0.05 || S.v < 3 && chance(6)) { v1.set(-0.5, 0.33, 2.02).applyMatrix4(bus.matrixWorld); if (S.burst) { fx.fire(v1.x, v1.y, v1.z, bx * -S.v * 0.6, bz * -S.v * 0.6); fx.fire(v1.x + bx * 0.15, v1.y, v1.z + bz * 0.15, -bx * S.v * 0.5, -bz * S.v * 0.5) } else fx.smoke(v1.x, v1.y, v1.z, bx * 0.6, bz * 0.6) }
  fx.step(dt)
  // Camera. From the seat, low eyes look straight into the sun's glare on water, so uSeat softens it.
  { if (S.view && !chair.ready) chair.load(); const v = S.view && chair.ready && (S.mode === 'drive' || S.mode === 'give'); if (v !== chair.on) { chair.set(v); snap = true; cam.near = v ? 0.07 : 0.3; post.material.uniforms.mini.value = v ? 0 : 1; U.uSeat.value = v ? 1 : 0; finish.apply(); lens(); document.body.classList.toggle('seat', v) } }
  S.camA += wrapA(S.a - S.camA) * (1 - Math.exp(-dt * 2.4)); let A = S.camA, D = (tall ? 9.6 : 8.4) + S.kick * 0.9 + clamp(S.lon, -6, 6) * 0.05, Y = tall ? 4.3 : 3.5; const HM = S.home > 0
  // Into the village the camera rises a little, then swings round to the front to meet the postman's wave.
  if (HM) { S.hc = Math.min(1, S.hc + (-S.z > 591 ? dt / 6 : 0)); const h = ss(0, 1, S.hc); A += 2.42 * h; D += ((tall ? 8.6 : 6.6) - D) * h; Y += 0.5 * ss(528, 560, -S.z) * (1 - h) + ((tall ? 2.3 : 1.75) - Y) * h; if (S.tour) { S.pan = clamp(S.pan + input() * dt * 0.7, -PAN, PAN); if (S.home > 36) sound.again() } else S.pan *= Math.exp(-dt * 2); A += S.pan * h; Y += Math.abs(S.pan) * 0.5 * h }
  if (S.mode === 'title') { A += calm ? 0.45 : 0.42 + Math.sin(S.t * 0.13) * 0.18; D *= 0.95; Y = tall ? 3.4 : 2.7 } S.look += ((S.mode === 'give' || S.mode === 'letter' && !S.home ? 1 : 0) - S.look) * (1 - Math.exp(-dt * 2.2)); A -= 0.24 * S.look
  let cx = S.x - Math.sin(A) * D, cz = S.z + Math.cos(A) * D
  // Keep the camera over the road, out of the trunks on either side.
  if (S.mode !== 'title' && !S.hc) { const d = side(cx, cz), e = 3.3 * Math.tanh(d / 3.3) - d, r = roadA(cz); cx += e * Math.cos(r); cz += e * Math.sin(r) }
  const ty = y + Y; v1.set(cx, Math.max(ty, height(cx, cz) + 1.2), cz); if (S.t < 0.1 || snap || cam.position.distanceTo(v1) > 14) cam.position.copy(v1); else { cam.position.x = v1.x; cam.position.z = v1.z; cam.position.y += (v1.y - cam.position.y) * (1 - Math.exp(-dt * 4)) }
  const f = tall ? 5 : 4.2; S.shake *= Math.exp(-dt * 5); const sh = calm ? 0 : S.shake * 0.10 + S.kick * 0.012
  cam.position.x += Math.sin(S.t * 61) * sh; cam.position.y += Math.sin(S.t * 73 + 1) * sh; { const h = HM ? ss(0, 1, S.hc) : 0, L = h ? S.camA : A, q = f * (1 - h); cam.lookAt(S.x + Math.sin(L) * q, y + (tall ? 0.9 : 1.15) + 0.25 * h, S.z - Math.cos(L) * q) }
  // From the driver's seat: the eyes go a little ahead into a bend, and to the post box while a letter is handed over.
  if (chair.on) { const b = boxes[Math.min(S.stop, boxes.length - 1)].g.position, m = clamp(wrapA(Math.atan2(b.x - S.x, S.z - b.z) - S.a), -0.7, 0.7), g = clamp(wrapA(roadA(S.z - 11) - S.a) * 0.45, -0.24, 0.24); chair.look(cam, bus, S, dt, { gaze: g + (m * 0.75 - g) * S.look, V: finish.L.view, tall, calm, snap, dim: { morning: 0.9, dusk: 1, night: 0.62 }[sky.now], blink: car.blinking }) } snap = false
  { const o = ss(535, 588, -S.z); U.uFogK.value = 0.0172 - 0.0075 * o; U.uOpen.value = o; U.uTown.value = ss(566, 590, -S.z) * MOOD[sky.now].lamp * 0.13 }
  { const m = MOOD[sky.now], q = Math.sin(S.a) , w = -Math.cos(S.a), b = boxes[Math.min(S.stop, boxes.length - 1)]; U.uHead.value.set(S.x + q * 2, S.Y + 0.95, S.z + w * 2, m.head); U.uHeadD.value.set(q, -0.09 + S.P * 0.8, w).normalize(); beam.material.uniforms.k.value = m.head * 0.0042 * (1 - ss(0, 0.4, S.hc)); beam.visible = m.head > 0; v2.set(0, 1.75, 0).applyMatrix4(b.g.matrixWorld); U.uLamp.value.set(v2.x, v2.y, v2.z, m.lamp) }
  post.material.uniforms.bo.value = calm ? 0 : S.kick * (chair.on ? 0.45 : 1); if (Math.abs(S.kick - S.lk) > 0.004) { S.lk = S.kick; lens() }
  U.uBus.value = avg; sun.target.position.set(S.x - SUN.x * 1.2, y + 0.6, S.z - SUN.z * 1.2); sun.position.copy(sun.target.position).addScaledVector(SUN, 20)
}
function draw() { world.cull(S.z, S.hc > 0 ? 100 : 32); chair.mirror(R, scene, bus, sun, ratio < 1 || spare ? 6 : 2); R.setRenderTarget(rt); R.render(scene, cam); finish.occlusion(); R.setRenderTarget(null); R.render(post, cam) }
function step(dt) { S.t += dt; U.uT.value = S.t; if (S.mode === 'give') give(dt); if (S.mode === 'home') { S.home += dt; if (!S.tour && (S.park > 5.2 || S.home > 32)) card() } else if (S.home > 0) S.home += dt
  sound.mix(S.mode === 'drive' ? S.v : 0, S.burst); town.step(dt, S, S.home)
  if (S.flag) { S.flag.t += dt; S.flag.b.flag.rotation.z = -1.5 * (1 - ss(0, 0.5, S.flag.t)); if (S.flag.t > 0.5) S.flag = null }
  if (S.lose) lose()
  if (S.say) { pop(...S.say); S.say = null }
  if (S.pkT > 0 && (S.pkT -= dt) <= 0) $('pk').className = ''
  if (S.pop > 0 && (S.pop -= dt) <= 0) $('pop').className = ''
  if (S.note > 0 && (S.note -= dt) <= 0) $('note').className = ''
  if (S.mode !== 'load') drive(dt); pose(dt); rival.step(S, dt, S.mode === 'drive') }
// Everything that is hidden now but will be met on the way is shown to the graphics chip once, so that nothing has to be prepared under way.
async function warm() {
  const p = new T.Mesh(packs[0].geometry, strewn); p.castShadow = p.receiveShadow = true; p.visible = false; scene.add(p) // a parcel that has fallen off
  const show = f => { const o_ = []; scene.traverse(o => { o_.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false }); R.setRenderTarget(rt); try { return f() } finally { R.setRenderTarget(null); for (const [o, v, c] of o_) { o.visible = v; o.frustumCulled = c } } }
  try { await show(() => R.compileAsync(scene, cam)); show(() => R.render(scene, cam)) } catch (e) { console.warn('warm', e) }
  scene.remove(p)
}
let last = 0, spare = 0, base = 1, half = false, fixed = false, prior = null; const seen_ = []
function frame(t) {
  requestAnimationFrame(frame); const raw = (t - last) / 1000
  // An even 60 a second looks smoother than 120 with gaps, so a fast screen that cannot be kept filled gets every other frame.
  if (half && raw < base * 1.5) return
  last = t; if (document.hidden) return
  // A slow phone gets two short steps instead of one long one, so nothing can be driven through.
  { const d = clamp(raw, 0.001, 0.05); if (d > 0.034) step(d / 2); step(d > 0.034 ? d / 2 : d) } draw(); pace(raw)
}
// Watches for dropped frames and gives something up until they stop: first every other frame of a fast screen, then the occlusion, then pixels.
// Whatever turns out not to help is given back.
function pace(raw) {
  if (fixed) return; if (raw > 0.2) { seen_.length = 0; return } seen_.push(raw); if (seen_.length < 70) return
  const v = seen_.splice(0).slice(10), ms = v.reduce((a, b) => a + b) / v.length; if (!half) base = Math.min(base, Math.max(1 / 165, [...v].sort((a, b) => a - b)[12]))
  const aim = base * (half ? 2 : 1), miss = v.filter(r => r > aim * 1.4).length / v.length, bad = miss > 0.12 || ms > 0.0235
  if (prior) { const p = prior; prior = null; if (ms > p.ms * 0.93 && miss > p.miss * 0.7) { if (p.next) p.next(); else p.undo(); return } }
  if (!bad) return
  if (!half && base < 0.0095) { half = true; return }
  if (!spare && finish.L.ao.on && finish.save(true)) { spare = 1; prior = { ms, miss, undo() { spare = 2; finish.save(false) } }; return }
  spare ||= 2; const was = ratio; if (ratio <= 0.5) return
  const from = { ms, miss, undo() { ratio = was; size(); fixed = true } }, less = () => { ratio = Math.max(0.5, ratio * 0.75); size() }
  // Frames only ever get faster in whole steps of the screen, so look one size further before calling it no gain. Then the screen itself is capped: keep it sharp.
  less(); prior = { ...from, next: ratio > 0.5 ? () => { less(); prior = from } : null }
}
function go() { document.activeElement?.blur(); sound.start(); chair.load(); S.mode = 'drive'; $('title').hidden = $('letter').hidden = true; $('hud').hidden = $('side').hidden = $('ctl').hidden = $('eye').hidden = false; if (!S.stop) { $('hint').hidden = false; $('hint').style.opacity = 1; setTimeout(() => $('hint').style.opacity = 0, 5000) } }
$('start').onclick = go
async function when(k) { await sky.set(k); way.relay(); town.mood(k); sound.music(k); sound.night = k === 'night'; today_() }
// The forest keeps the player's own hour. It never changes under a drive, only on the title or once the round is over.
let turning = false
async function clock_() { if (turning || document.hidden || !['title', 'letter'].includes(S.mode) && !S.tour) return; const k = byClock(); if (k === sky.now) return; turning = true; try { await when(k) } catch (e) { console.error(e) } turning = false }
setInterval(clock_, 15000); document.addEventListener('visibilitychange', clock_)
for (const b of document.querySelectorAll('.box')) b.onclick = () => book()
$('next').onclick = () => { if (S.stop === STOPS.length) reset(); sound.again(); go() }
const skip = () => { if (S.tour || S.mode === 'home' && S.home > 1.2) card() }; $('skip').onclick = skip
// Put the result away and stay in the village; an arrival that was skipped plays on to its end.
function tour() { document.activeElement?.blur(); $('letter').hidden = true; S.tour = true; if (S.home > 0) S.mode = 'home'; label('결과 보기'); $('skip').hidden = false; if (S.home > 0) { $('say').textContent = '좌우를 눌러 둘러보세요'; $('say').className = 'on'; setTimeout(() => { if (S.tour) $('say').className = '' }, 4000) } }
function first() { reset(); sound.again(); S.mode = 'title'; snap = true; $('letter').hidden = $('side').hidden = $('hud').hidden = $('ctl').hidden = true; $('title').hidden = false; document.activeElement?.blur() }
$('close').onclick = tour; $('first').onclick = first; $('letter').onclick = e => { if (e.target === $('letter')) tour() }
$('mute').onclick = () => { const on = sound.toggle(); $('mute').innerHTML = SPK(on); $('mute').setAttribute('aria-label', on ? '소리 끄기' : '소리 켜기') }
const EYE = v => v ? '<svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2"><circle cx="13" cy="13" r="9.500"/><circle cx="13" cy="13" r="2.500"/><path d="M3.500 13h7M15.500 13h7M13 15.500v7"/></svg>' : '<svg width="28" height="24" viewBox="0 0 28 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 11h20v7H4zM6 11l2-6h12l2 6"/><path d="M7 18v3M21 18v3" stroke-width="3.500"/></svg>'
function view(v) { S.view = v; mem.set('view', v); $('eye').innerHTML = `<span class="${v ? 'now' : ''}">1인칭</span><span class="${v ? '' : 'now'}">3인칭</span><kbd>C</kbd>`; $('eye').setAttribute('aria-label', v ? '지금 1인칭, 3인칭으로 바꾸기' : '지금 3인칭, 1인칭으로 바꾸기') } view(!!mem.get('view', false))
$('eye').onclick = () => { view(!S.view); $('eye').blur() }
addEventListener('keydown', e => { if (e.code === 'KeyC' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && S.mode === 'drive') view(!S.view) })
// Keys go by their place on the keyboard, so Korean and English input work alike.
const keys = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }, held = new Set(), upd = () => S.key = [...held].reduce((s, k) => s + keys[k], 0)
const pedal = on => { S.brake = on && S.mode === 'drive'; $('brake').classList.toggle('on', S.brake); if (S.brake) S.burst = false }
for (const [n, f] of [['pointerdown', 1], ['pointerup', 0], ['pointercancel', 0], ['lostpointercapture', 0]]) $('brake').addEventListener(n, e => { pedal(!!f); if (f) try { $('brake').setPointerCapture(e.pointerId) } catch {} })
$('boost').addEventListener('pointerdown', boost); for (const b of ['brake', 'boost']) $(b).addEventListener('contextmenu', e => e.preventDefault())
const UP = ['Space', 'ArrowUp', 'KeyW'], DOWN = ['ArrowDown', 'KeyS']
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return
  if (S.mode === 'title' && e.code === 'Enter' && document.activeElement === document.body && !$('start').hidden && $('book').hidden) return go()
  if (S.mode === 'letter' && !S.tour && e.code === 'Escape' && $('book').hidden) { e.preventDefault(); return tour() }
  if ((S.mode === 'home' || S.tour) && ['Enter', 'Space', 'Escape'].includes(e.code)) { e.preventDefault(); return skip() }
  if (S.mode !== 'drive') return; if (UP.includes(e.code)) { e.preventDefault(); if (!e.repeat) boost() } else if (DOWN.includes(e.code)) { e.preventDefault(); pedal(true) }
}); addEventListener('keyup', e => { if (DOWN.includes(e.code)) pedal(false); if (e.code === 'Space' && S.mode === 'drive') e.preventDefault() }); addEventListener('blur', () => pedal(false))
addEventListener('keydown', e => { if (keys[e.code] && !e.ctrlKey && !e.metaKey && !e.altKey) { held.add(e.code); upd(); e.preventDefault() } }); addEventListener('keyup', e => { held.delete(e.code); upd() }); addEventListener('blur', () => { held.clear(); S.touch.clear(); upd() })
const c = $('c'), press = e => S.touch.set(e.pointerId, e.clientX < innerWidth / 2 ? -1 : 1)
c.addEventListener('pointerdown', e => { press(e); try { c.setPointerCapture(e.pointerId) } catch {} }); c.addEventListener('pointermove', e => S.touch.has(e.pointerId) && press(e)); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) c.addEventListener(n, e => S.touch.delete(e.pointerId))
c.addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('visibilitychange', () => sound.pause(document.hidden)); addEventListener('pointerdown', () => sound.wake(), { passive: true })

try {
  setup(await load()); await when(byClock()); await warm(); town.load().catch(e => console.warn('village', e)).then(() => chair.load()).then(warm); S.mode = 'title'; step(0.016); draw(); $('load').hidden = true; $('start').hidden = false
  const h = window.claude?.hot, back = d => { if (d?.z < 0) { Object.assign(S, { x: d.x, z: d.z, a: d.a, stop: d.stop, time: d.time || 0 }); S.camA = S.a; boxes.forEach((b, i) => { if (i < d.stop) b.flag.rotation.z = 0 }); mail() } }
  h?.snapshot?.(() => S.stop < STOPS.length && S.mode !== 'title' ? { x: S.x, z: S.z, a: S.a, stop: S.stop, time: S.time } : {}); h?.ready ? h.ready(back) : back(h?.data)
  requestAnimationFrame(t => { last = t; frame(t) })
} catch (e) { console.error(e); $('load').textContent = '이 기기에서 숲을 그리지 못했습니다. 다른 브라우저에서 열어 주세요.' }
