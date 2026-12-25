// Forest mail bus: loading, driving, deliveries, camera and the final picture.
import * as T from 'three'
import { build, geo, lit, U, SUN, LEN, roadX, roadA, side, height, clamp, ss } from './world.js'
import { sound } from './sound.js'
const $ = i => document.getElementById(i), calm = matchMedia('(prefers-reduced-motion:reduce)').matches
const STOPS = [150, 330, 520]
const LETTERS = ['오늘도 여기까지 잘 왔어요. 천천히 가도 길은 이어집니다.', '당신이 건넨 안부 한마디가 누군가에게는 하루를 버틸 힘이 되었대요.', '숲이 깊어 보여도 빛은 늘 잎사귀 사이로 들어옵니다. 힘내요!']
const S = { mode: 'load', x: 0, z: 0, a: 0, v: 0, st: 0, stop: 0, t: 0, fly: 0, key: 0, touch: new Map(), bounce: 0, bv: 0, spin: 0, roll: 0, pitch: 0, camA: 0 }
const ENV = '<svg width="26" height="20" viewBox="0 0 26 20" fill="none" stroke="currentColor" stroke-width="2"><rect x="1.5" y="1.5" width="23" height="17" rx="2"/><path d="M2 3l11 8 11-8"/></svg>'
const SPK = on => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/>${on ? '<path d="M16.5 8.5a5 5 0 010 7M19 6a9 9 0 010 12"/>' : '<path d="M17 9l5 6M22 9l-5 6"/>'}</svg>`
$('mail').innerHTML = STOPS.map(() => ENV).join(''); $('mute').innerHTML = SPK(true)

let R, scene, cam, sun, rt, post, world, bus, body, wheels = {}, boxes = [], env, dust, ratio = 1
async function load() {
  const names = ['dirt_d.jpg', 'dirt_n.jpg', 'turf.jpg', 'turf_n.jpg', 'bark_d.jpg', 'bark_n.jpg', 'rock_d.jpg', 'rock_n.jpg', 'log_d.jpg', 'log_n.jpg', 'bus_c.jpg', 'bus_m.jpg', 'light.webp', 'env.png', 'clump.webp', 'frond.webp'], X = {}
  let n = 0; const tick = () => $('load').textContent = `숲을 준비하고 있습니다 ${Math.round(++n / (names.length + 1) * 100)}%`
  const tl = new T.TextureLoader()
  const [M] = await Promise.all([fetch('models.json').then(r => { if (!r.ok) throw Error('models'); return r.json() }).then(m => (tick(), m)),
    ...names.map(async f => { const t = await tl.loadAsync('tex/' + f), k = f.split('.')[0]; if (!/_n$|_m$|light|env/.test(k)) t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = /dirt|turf|bus/.test(k) ? 8 : 4; if (/light|env/.test(k)) { t.generateMipmaps = false; t.minFilter = T.LinearFilter } X[k] = t; tick() })])
  return [M, X]
}
function part(o) { const e = o.mat.e, m = new T.MeshStandardMaterial({ metalness: o.mat.m, roughness: o.mat.r, envMapIntensity: 1.5 }); m.color.setRGB(...o.mat.c); if (e) m.emissive.setRGB(...e).multiplyScalar(1.6); const q = new T.Mesh(geo(o), lit(m, { kind: 'bus', root: 'bus', key: 'part' })); q.receiveShadow = true; q.castShadow = true; return q }
function setup([M, X]) {
  R = new T.WebGLRenderer({ canvas: $('c'), antialias: false, powerPreference: 'high-performance' }); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.toneMapping = T.NoToneMapping
  scene = new T.Scene(); cam = new T.PerspectiveCamera(42, 1, 0.3, 220)
  // The forest's own shadows are baked, so the live shadow only ever has to follow the bus.
  sun = new T.DirectionalLight('#ffd9a0', 10.5); sun.castShadow = true; const big = Math.min(screen.width, screen.height) > 700; sun.shadow.mapSize.setScalar(1024)
  Object.assign(sun.shadow.camera, { left: -4.2, right: 4.2, top: 4.2, bottom: -4.2, near: 1, far: 40 }); sun.shadow.normalBias = 0.02; sun.shadow.bias = -0.0006; sun.shadow.radius = 2.5; scene.add(sun, sun.target, new T.HemisphereLight('#c3d2cf', '#4a4422', 0.95))
  // Reflections come from a real forest photograph.
  const es = new T.Scene(); es.add(new T.Mesh(new T.SphereGeometry(10, 32, 20), new T.ShaderMaterial({ side: T.BackSide, uniforms: { ...U, m: { value: X.env } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D m;uniform vec3 uSun;varying vec3 d;void main(){vec3 n=normalize(d);vec3 c=texture2D(m,vec2(atan(n.z,n.x)/6.28318+.5,asin(clamp(n.y,-1.,1.))/3.14159+.5)).rgb;c=c*c*8.;c=c*vec3(1.1,1.,.82)+vec3(5.,3.7,2.)*pow(max(dot(n,uSun),0.),40.);gl_FragColor=vec4(c,1.);}' })))
  const pm = new T.PMREMGenerator(R); scene.environment = pm.fromScene(es).texture; scene.environmentIntensity = 0.62
  world = build(scene, M, X, STOPS, big)
  bus = new T.Group(); body = new T.Group(); bus.add(body); scene.add(bus)
  const paint = lit(new T.MeshStandardMaterial({ map: X.bus_c, roughnessMap: X.bus_m, metalnessMap: X.bus_m, roughness: 1, metalness: 1, envMapIntensity: 2.2 }), { kind: 'bus', root: 'bus', key: 'paint' })
  const solid = k => { const m = new T.Mesh(geo(M[k]), paint); m.castShadow = m.receiveShadow = true; return m }
  body.add(solid('bus'))
  for (const [k, c, e] of [['headlight', '#fff3d2', [1.3, 1.08, 0.7]], ['taillight', '#b8140d', [0.95, 0.05, 0.02]], ['indicator', '#e07d18', [0.42, 0.16, 0.01]]]) { const m = new T.MeshStandardMaterial({ color: c, roughness: 0.15, envMapIntensity: 1.6 }); m.emissive.setRGB(...e); body.add(new T.Mesh(geo(M[k]), lit(m, { kind: 'bus', root: 'bus', key: 'lamp' }))) }
  for (const [n, x, z] of [['wheel_fr', 0.8, -1.13], ['wheel_rr', 0.8, 1.13], ['wheel_fl', -0.8, -1.13], ['wheel_rl', -0.8, 1.13]]) { const w = wheels[n] = new T.Group(); w.position.set(x, 0.36, z); w.rotation.order = 'YXZ'; const m = solid('wheel'); if (x < 0) m.rotation.y = Math.PI; w.add(m); bus.add(w) }
  for (const s of STOPS) { const g = new T.Group(); let flag; for (const k of ['mb_post', 'mb_box', 'mb_door', 'mb_flag']) { const m = part(M[k]); if (k === 'mb_flag') { flag = new T.Group(); flag.position.set(...M[k].pivot); flag.rotation.z = -1.5; flag.add(m); g.add(flag) } else g.add(m) }
    const z = -s, x = roadX(z) + 3.2 / Math.cos(roadA(z)); g.position.set(x, height(x, z), z); g.rotation.y = -roadA(z); g.scale.setScalar(1.25); scene.add(g); boxes.push({ g, flag }) }
  // Dust that the back wheels kick up; it glows only where the sun gets through.
  const dn = 46, da = new Float32Array(dn * 4), dp = new Float32Array(dn * 3), dg = new T.BufferGeometry(); dg.setAttribute('position', new T.BufferAttribute(dp, 3).setUsage(T.DynamicDrawUsage)); dg.setAttribute('a', new T.BufferAttribute(da, 4).setUsage(T.DynamicDrawUsage))
  dust = new T.Points(dg, new T.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'attribute vec4 a;varying float k;void main(){vec4 m=viewMatrix*vec4(position,1.);k=a.y*smoothstep(0.,.12,a.x)*(1.-a.x);gl_PointSize=min((.35+a.x*1.5)*a.z*560./-m.z,240.);gl_Position=projectionMatrix*m;}', fragmentShader: 'varying float k;void main(){float d=length(gl_PointCoord-.5)*2.;float s=1.-smoothstep(0.,1.,d);gl_FragColor=vec4(vec3(.78,.58,.38),s*s*k);}' })); dust.frustumCulled = false; dust.userData = { i: 0, t: 0, v: Array.from({ length: dn }, () => [0, 0, 0]) }; scene.add(dust)
  env = new T.Mesh(new T.BoxGeometry(0.46, 0.02, 0.3), lit(new T.MeshStandardMaterial({ color: '#fff4da', emissive: '#6b5a38', roughness: 0.6 }), { kind: 'bus', root: 'bus', key: 'part' })); env.visible = false; scene.add(env)
  rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter })
  post = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, uniforms: { t: { value: rt.texture }, px: { value: new T.Vector2() }, asp: { value: 1 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `uniform sampler2D t;uniform vec2 px;varying vec2 v;
    vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    void main(){float r=smoothstep(.60,1.,v.y)*1.+smoothstep(.13,0.,v.y)*.8;vec3 c=textureLod(t,v,0.).rgb;
      if(r>.02){float R=r*.0085;vec3 s=c;for(int i=1;i<14;i++){float f=float(i),a=f*2.39996;s+=min(textureLod(t,v+vec2(cos(a)*px.y/px.x,sin(a))*sqrt(f/14.)*R,0.).rgb,vec3(4.));}c=s/14.;}
      vec3 b=textureLod(t,v,4.).rgb*.35+textureLod(t,v,5.5).rgb*.4+textureLod(t,v,7.).rgb*.25;c+=max(b-.42,0.)*.38;c=mix(c,b,.03);
      c=aces(c*.92);c=pow(c,vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.6);c*=vec3(1.02,1.,.95);vec2 q=v-.5;c*=1.-dot(q,q)*.62;
      c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5)-.5)/160.;gl_FragColor=vec4(c,1.);}` })); post.frustumCulled = false
  addEventListener('resize', size); size(); reset()
}
let tall = false
function size() { const w = innerWidth, h = innerHeight; tall = h > w; const p = Math.min(devicePixelRatio, 2) * ratio; R.setPixelRatio(p); R.setSize(w, h, false); rt.setSize(Math.round(w * p), Math.round(h * p)); post.material.uniforms.px.value.set(w, h); cam.aspect = w / h; cam.fov = tall ? 56 : 42; cam.updateProjectionMatrix() }
function reset() { Object.assign(S, { x: roadX(0), z: 0, a: roadA(0), v: 0, st: 0, stop: 0, fly: 0 }); S.camA = S.a; for (const b of boxes) b.flag.rotation.z = -1.5; mail() }
const mail = () => [...$('mail').children].forEach((e, i) => e.classList.toggle('on', i < S.stop))

const input = () => { let k = S.key; for (const x of S.touch.values()) k += x; return clamp(k, -1, 1) }
const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a))
function drive(dt) {
  const d = side(S.x, S.z), ra = roadA(S.z), rem = (STOPS[S.stop] ?? 1e9) + S.z, off = Math.abs(d) > 2.3, coming = rem < 15
  let want = S.mode === 'drive' ? (off ? 3 : 7.6) : 0, k = S.mode === 'drive' ? input() : 0
  if (coming && S.mode === 'drive') { want = Math.min(want, Math.sqrt(Math.max(0, 2 * 1.9 * (rem - 0.05)))); k = clamp((0.9 - d) * 0.5 + wrapA(roadA(S.z - 3) - S.a) * 2.5, -1, 1) }
  S.v += clamp(want - S.v, -4.5 * dt, 2.4 * dt); if (S.v < 0.02 && want < 0.3) S.v = 0
  S.st += (k - S.st) * Math.min(1, dt * 5)
  S.a += S.v / 2.26 * Math.tan(S.st * 0.23) * dt
  // The bus helps a little: it leans back towards the road, harder the further it strays.
  const e = wrapA(roadA(S.z - S.v * 0.5) - S.a), h = k ? 0.35 : 0.95
  S.a += e * h * Math.min(1, S.v / 4) * dt; const over = Math.abs(d) - 2.1; if (over > 0 && !coming) S.a -= Math.sign(d) * over * 0.75 * Math.min(1, S.v / 3) * dt
  S.a = ra + clamp(wrapA(S.a - ra), -0.62, 0.62)
  S.x += Math.sin(S.a) * S.v * dt; S.z -= Math.cos(S.a) * S.v * dt
  const nd = side(S.x, S.z); if (Math.abs(nd) > 4.2) S.x += (Math.sign(nd) * 4.2 - nd) / Math.cos(ra)
  sound.drive(S.v, off)
  if (S.mode === 'drive' && rem < 0.6 && S.v < 0.55) { S.mode = 'give'; S.fly = 0; S.v = 0 }
  $('dist').textContent = Math.max(0, Math.round(rem < 1e8 ? rem : 0)); const from = S.stop ? STOPS[S.stop - 1] : 0; $('bar').firstChild.style.transform = `scaleX(${clamp((-S.z - from) / ((STOPS[S.stop] ?? 1e9) - from), 0, 1)})`
}
const v1 = new T.Vector3(), v2 = new T.Vector3()
function give(dt) {
  const f0 = S.fly; S.fly += dt; const b = boxes[S.stop], t = clamp((S.fly - 0.35) / 1.15, 0, 1); env.visible = S.fly > 0.35 && t < 1
  v1.set(0.1, 2.55, 0.2).applyMatrix4(bus.matrixWorld); v2.set(-0.32, 1.2, 0).applyMatrix4(b.g.matrixWorld); env.position.lerpVectors(v1, v2, t); env.position.y += Math.sin(t * Math.PI) * 1.3; env.rotation.set(t * 5, t * 7, 0.4)
  b.flag.rotation.z = -1.5 * (1 - ss(1.5, 2.0, S.fly))
  if (f0 < 1.5 && S.fly >= 1.5) sound.chime()
  if (S.fly > 2.2) { S.stop++; mail(); S.mode = 'letter'; const last = S.stop === STOPS.length; $('ln').textContent = last ? '마지막 편지를 전했습니다' : `${S.stop}번째 편지를 전했습니다`; $('lt').textContent = LETTERS[S.stop - 1]; $('next').textContent = last ? '처음부터 다시 달리기' : '계속 달리기'; $('letter').hidden = false; $('hud').hidden = true; $('next').focus({ preventScroll: true }) }
}
function pose(dt) {
  const s = Math.sin(S.a), c = Math.cos(S.a), H = (f, r) => height(S.x + s * f + c * r, S.z - c * f + s * r), fl = H(1.13, -0.8), fr = H(1.13, 0.8), rl = H(-1.13, -0.8), rr = H(-1.13, 0.8)
  const k = 1 - Math.exp(-dt * 9), y = (fl + fr + rl + rr) / 4; S.pitch += (Math.atan2((fl + fr - rl - rr) / 2, 2.26) - S.pitch) * k; S.roll += (Math.atan2((fl + rl - fr - rr) / 2, 1.6) - S.roll) * k
  bus.position.set(S.x, y - 0.0, S.z); bus.rotation.set(S.pitch, -S.a, -S.roll, 'YXZ')
  const bump = S.v * (Math.sin(S.z * 3.1) + Math.sin(S.z * 7.7 + 1)) * 0.35; S.bv += (-S.bounce * 90 - S.bv * 7 + bump) * dt; S.bounce += S.bv * dt
  body.position.y = S.bounce + (S.v < 0.3 && S.mode !== 'load' ? Math.sin(S.t * 46) * 0.0016 : 0); body.rotation.z = S.st * S.v * 0.0055; body.rotation.x = S.bounce * 0.35
  S.spin -= S.v * dt / 0.36; for (const w in wheels) { wheels[w].rotation.x = S.spin; if (w[6] === 'f') wheels[w].rotation.y = -S.st * 0.34 }
  bus.updateMatrixWorld()
  { const g = dust.geometry.attributes, D = dust.userData, a = g.a.array, p = g.position.array; D.t += dt * S.v * 2.6
    while (D.t > 1) { D.t--; const i = D.i++ % 46; v1.set((D.i % 2 ? 0.8 : -0.8) + (Math.random() - 0.5) * 0.2, 0.08, 1.35).applyMatrix4(bus.matrixWorld); p.set([v1.x, v1.y, v1.z], i * 3); a.set([0.001, 0.20 * clamp(S.v / 6, 0, 1), 0.7 + Math.random() * 0.7, 0], i * 4); D.v[i] = [(Math.random() - 0.5) * 0.7, 0.35 + Math.random() * 0.5, (Math.random() - 0.5) * 0.7] }
    for (let i = 0; i < 46; i++) if (a[i * 4] > 0) { a[i * 4] += dt / 1.7; if (a[i * 4] >= 1) { a[i * 4] = 0; a[i * 4 + 1] = 0 } else for (let j = 0; j < 3; j++) p[i * 3 + j] += D.v[i][j] * dt }
    g.a.needsUpdate = g.position.needsUpdate = true }
  // Camera
  S.camA += wrapA(S.a - S.camA) * (1 - Math.exp(-dt * 2.4)); let A = S.camA, D = tall ? 9.6 : 8.4, Y = tall ? 4.3 : 3.5
  if (S.mode === 'title') { A += calm ? 0.45 : 0.42 + Math.sin(S.t * 0.13) * 0.18; D *= 0.95; Y = tall ? 3.4 : 2.7 } if (S.mode === 'give' || S.mode === 'letter') A -= 0.24 * ss(0, 1.4, S.fly)
  const cx = S.x - Math.sin(A) * D, cz = S.z + Math.cos(A) * D, ty = y + Y; v1.set(cx, Math.max(ty, height(cx, cz) + 1.2), cz); if (S.t < 0.1 || cam.position.distanceTo(v1) > 14) cam.position.copy(v1); else { cam.position.x = v1.x; cam.position.z = v1.z; cam.position.y += (v1.y - cam.position.y) * (1 - Math.exp(-dt * 4)) }
  const f = tall ? 5 : 4.2; cam.lookAt(S.x + Math.sin(A) * f, y + (tall ? 0.9 : 1.15), S.z - Math.cos(A) * f)
  U.uBus.value = y; sun.target.position.set(S.x - SUN.x * 1.2, y + 0.6, S.z - SUN.z * 1.2); sun.position.copy(sun.target.position).addScaledVector(SUN, 20)
}
function draw() { world.cull(S.z); R.setRenderTarget(rt); R.render(scene, cam); R.setRenderTarget(null); R.render(post, cam) }
function step(dt) { S.t += dt; U.uT.value = S.t; if (S.mode === 'give') give(dt); if (S.mode !== 'load') drive(dt); pose(dt) }
let last = 0, slow = 0, cnt = 0, before = 0, tuned = false
function frame(t) {
  requestAnimationFrame(frame); const raw = (t - last) / 1000; last = t; if (document.hidden) return
  step(clamp(raw, 0.001, 0.05)); draw()
  // If the phone cannot keep up, draw fewer pixels instead of dropping frames.
  if (raw < 0.2 && !tuned && ++cnt > 20) { slow += raw; if (cnt === 65) { const ms = slow / 45
    if (before && ms > before * 0.93) { ratio = Math.min(1, ratio / 0.8); size(); tuned = true } // no gain: the screen itself is capped, keep it sharp
    else if (ms > 0.0235 && ratio > 0.5) { before = ms; ratio *= 0.8; size() } else before = 0
    slow = cnt = 0 } }
}
function go() { sound.start(); S.mode = 'drive'; $('title').hidden = $('letter').hidden = true; $('hud').hidden = $('side').hidden = false; if (!S.stop) { $('hint').hidden = false; $('hint').style.opacity = 1; setTimeout(() => $('hint').style.opacity = 0, 5000) } }
$('start').onclick = go
$('next').onclick = () => { if (S.stop === STOPS.length) reset(); go() }
$('mute').onclick = () => { const on = sound.toggle(); $('mute').innerHTML = SPK(on); $('mute').setAttribute('aria-label', on ? '소리 끄기' : '소리 켜기') }
const keys = { ArrowLeft: -1, a: -1, A: -1, 'ㅁ': -1, ArrowRight: 1, d: 1, D: 1, 'ㅇ': 1 }, held = new Set(), upd = () => S.key = [...held].reduce((s, k) => s + keys[k], 0)
addEventListener('keydown', e => { if (keys[e.key]) { held.add(e.key); upd(); e.preventDefault() } }); addEventListener('keyup', e => { held.delete(e.key); upd() }); addEventListener('blur', () => { held.clear(); S.touch.clear(); upd() })
const c = $('c'), press = e => S.touch.set(e.pointerId, e.clientX < innerWidth / 2 ? -1 : 1)
c.addEventListener('pointerdown', e => { press(e); try { c.setPointerCapture(e.pointerId) } catch {} }); c.addEventListener('pointermove', e => S.touch.has(e.pointerId) && press(e)); for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, e => S.touch.delete(e.pointerId))
c.addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('visibilitychange', () => sound.pause(document.hidden))

try {
  setup(await load()); S.mode = 'title'; step(0.016); draw(); $('load').hidden = true; $('start').hidden = false
  const h = window.claude?.hot, back = d => { if (d?.z < 0) { Object.assign(S, { x: d.x, z: d.z, a: d.a, stop: d.stop }); S.camA = S.a; boxes.forEach((b, i) => { if (i < d.stop) b.flag.rotation.z = 0 }); mail() } }
  h?.snapshot?.(() => S.stop < STOPS.length && S.mode !== 'title' ? { x: S.x, z: S.z, a: S.a, stop: S.stop } : {}); h?.ready ? h.ready(back) : back(h?.data)
  requestAnimationFrame(t => { last = t; frame(t) })
} catch (e) { console.error(e); $('load').textContent = '이 기기에서 숲을 그리지 못했습니다. 다른 브라우저에서 열어 주세요.' }
