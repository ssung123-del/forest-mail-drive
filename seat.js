// The view from the driver's seat. The truck is driven open here: no roof, no pillars, no glass, so that the road stays wide and clear.
import * as T from 'three'
import { geo, lit } from './world.js?v=dd670b47'
const PX = -0.36, BELT = 1.235, W = 1024, H = 420
export function seat({ body, car, X, big }) {
  // The same models, less every triangle that would stand in the way. Only the index differs, so nothing is loaded twice.
  const open = (mesh, drop) => { const g = mesh.geometry, p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count, out = [], at = i => ix ? ix.getX(i) : i
    for (let i = 0; i < n; i += 3) { const t = [at(i), at(i + 1), at(i + 2)]; if (!drop(t.map(j => [p.getX(j), p.getY(j), p.getZ(j)]))) out.push(...t) }
    const q = new T.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(out); q.boundingSphere = g.boundingSphere; return [mesh, g, q] }
  const top = t => Math.max(...t.map(v => v[1])), all = (t, f) => t.every(f)
  const swap = [
    open(car.shell, t => top(t) > BELT || all(t, v => Math.abs(v[0]) > 0.80 && v[1] > 1.2 && v[2] < -0.4) || all(t, v => Math.abs(v[0]) > 0.77 && v[1] > 1.2 && v[2] > -0.56 && v[2] < -0.44)),
open(car.cabin, t => top(t) > 1.3 || all(t, v => v[2] > -0.12 && v[1] > 0.99) || all(t, v => v[2] < -0.36 && v[1] > 0.785) || all(t, v => Math.abs(v[0]) > 0.70))
  ]
  // Working dials on the dashboard: speed, booster, the letters still to bring, the indicator.
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'), tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4
  const face_ = new T.MeshBasicMaterial({ map: tex, transparent: true }), dials = new T.Mesh(new T.PlaneGeometry(0.40, 0.40 * H / W), face_), glass = new T.MeshStandardMaterial({ color: '#000', roughness: 0.08, envMapIntensity: 1.1, transparent: true, depthWrite: false, blending: T.AdditiveBlending }); dials.position.set(0, 0, 0.003)
  const pod = new T.Group(); pod.position.set(PX, 1.247, -0.70); pod.rotation.x = -0.42; pod.scale.setScalar(0.88); pod.add(dials); body.add(pod); pod.visible = false
  { const m = new T.Mesh(new T.PlaneGeometry(0.42, 0.18), glass); m.position.z = 0.034; m.renderOrder = 5; pod.add(m) }
  // The rest of the driver's place was modelled in Blender (hq/cockpit.py) and is fetched the first time it is wanted.
  const room = new T.Group(); room.visible = false; body.add(room); const mine = []
  const LEA = 'float lg=dot(texture2D(leaD,vNormalMapUv).rgb,vec3(.3,.6,.1));', skin = (key, p, k, n, mark = '') => lit(new T.MeshStandardMaterial({ vertexColors: true, normalMap: X.leather_n, normalScale: new T.Vector2(n, n), ...p }), { kind: 'bus', root: 'bus', key, uniforms: { leaD: { value: X.leather_d }, uCab: car.uCab }, fhead: 'uniform sampler2D leaD;uniform float uCab;', vhead: '', frag: [['#include <color_fragment>', `#include <color_fragment>\n${LEA}lg/=.054;${mark}diffuseColor.rgb*=mix(1.,lg,${k});`], ['#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*mix(1.25,.85,clamp(lg*.5,0.,1.)),.05,1.);`], ['#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.66,.34)*(uCab*.55+.05);']] })
  const flat = (key, p) => lit(new T.MeshStandardMaterial({ vertexColors: true, ...p }), { kind: 'bus', root: 'bus', key, uniforms: { uCab: car.uCab }, fhead: 'uniform float uCab;', frag: [['#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.66,.34)*uCab*.5;']] })
  function build(M, big) {
    // [material, texture repeats per metre]
    const MAT = { grain: [skin('grain', { roughness: 0.62, envMapIntensity: 1.25 }, '.45', 1.1), 6], leather: [skin('leather', { roughness: 0.55, envMapIntensity: 0.8 }, '.8', 1.2), 4.4], cloth: [skin('cloth', { roughness: 0.95, envMapIntensity: 0.5 }, '.5', 0.7), 9], paint: [flat('redpaint', { roughness: 0.34, envMapIntensity: 1.1 }), 0], metal: [flat('metal', { roughness: 0.26, metalness: 0.9, envMapIntensity: 1.7 }), 0], trim: [flat('trim', { roughness: 0.7, envMapIntensity: 0.6 }), 0], rubber: [flat('rubber', { roughness: 0.85, envMapIntensity: 0.4 }), 0], glow: [new T.MeshBasicMaterial({ vertexColors: true }), 0] }
    const wheel = new T.Group(), hands = {}; car.spin.add(wheel); mine.push(wheel)
    for (const k in M) { const [p, n] = k.includes('_') ? k.split('_') : ['', k], [m, rep] = MAT[n], g = geo(M[k]), uv = g.attributes.uv; if (rep) for (let i = 0; i < uv.array.length; i++) uv.array[i] *= rep
      const o = new T.Mesh(g, m); o.receiveShadow = true; o.castShadow = ['paint', 'leather', 'grain'].includes(n)
      if (p === 'w') wheel.add(o); else if (p === 's') { for (const a of car.arms) { const q = o.clone(); a.sleeve.add(q) } } else if (p) { (hands[p] ||= (() => { const h = new T.Group(); car.ring.add(h); mine.push(h); return h })()).add(o) } else room.add(o) }
    car.hands = [hands.gl, hands.gr]; ready = true
  }
  let ready = false, asked = null
  // Working mirrors: one small picture of the road behind, shared by all three.
  const mt = new T.WebGLRenderTarget(big ? 512 : 256, big ? 256 : 128, { type: T.HalfFloatType }), mc = new T.PerspectiveCamera(34, 2, 0.5, 90), mm = new T.MeshBasicMaterial({ map: mt.texture, vertexColors: true }); let turn = 0
  // Slightly convex glass: it bulges, squeezes the picture toward its rim, and darkens where the housing shades it.
  const pane = (w, h, u0, u1, v0, v1, p, r) => {
    const g = new T.PlaneGeometry(w, h, 12, 12), a = g.attributes.uv, q = g.attributes.position, c = []
    for (let i = 0; i < a.count; i++) { const x = a.getX(i) * 2 - 1, y = a.getY(i) * 2 - 1, d = x * x + y * y, m = (0.80 + 0.10 * d) / 1.0, e = Math.min(1, (1 - Math.abs(x)) * w / 0.022, (1 - Math.abs(y)) * h / 0.022), s = (0.50 + 0.50 * Math.max(0, e)) * (y > 0.7 ? 1 - (y - 0.7) * 0.9 : 1); q.setZ(i, (1 - d / 2) * 0.003); a.setXY(i, u1 + (u0 - u1) * (x * m + 1) / 2, v0 + (v1 - v0) * (y * m + 1) / 2); c.push(0.74 * s, 0.80 * s, 0.84 * s) }
    g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); const o = new T.Mesh(g, mm); o.position.set(...p); o.rotation.y = r; room.add(o)
  }
  pane(0.134, 0.182, 0.58, 0.98, 0, 1, [-0.9610, 1.365, -0.4835], 0.122); pane(0.134, 0.182, 0.02, 0.42, 0, 1, [0.9610, 1.365, -0.4835], -0.122); pane(0.182, 0.042, 0.04, 0.96, 0.28, 0.72, [0.018, 1.901, -0.5885], 0)
  // Glass you only notice at its edges: a dark rim, a little dust in the corners outside the wipers' reach, a faint sheen.
  const gm = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { k: { value: 1 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float k;varying vec2 v;
    float h(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    void main(){vec2 e=min(v,1.-v);float rim=1.-smoothstep(.0,.016,min(e.x*1.8,e.y));vec2 p=vec2(v.x*1.9,v.y);float r=min(length(p-vec2(.52,-.04)),length(p-vec2(1.28,-.04)));float d=smoothstep(.80,.96,r)*(.4+.6*n(p*9.))*(.6+.4*n(p*60.))*.16;d+=smoothstep(.10,.0,min(e.x*1.8,e.y))*.07*n(p*24.);float s=smoothstep(.10,.0,abs(v.x+v.y*.35-.93))*.035+smoothstep(.04,.0,abs(v.x+v.y*.35-1.07))*.03;vec3 c=vec3(.62,.55,.42)*d*k+vec3(.9,.95,1.)*s*k;gl_FragColor=vec4(c*(1.-rim),max(rim*.92,d));}`, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor })
  { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-0.71, 1.200, -0.800, 0.71, 1.200, -0.800, 0.66, 1.950, -0.640, -0.66, 1.950, -0.640], 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); const o = new T.Mesh(g, gm); o.renderOrder = 6; o.frustumCulled = false; room.add(o) }
  const A0 = 0.75 * Math.PI, A1 = 2.25 * Math.PI, arc = (cx, cy, r, a, b, w, c) => { x.beginPath(); x.arc(cx, cy, r, a, b); x.lineWidth = w; x.strokeStyle = c; x.stroke() }
  const text = (s, px, py, size, c = '#fff3d6') => { x.font = `700 ${size}px "Gowun Dodum",sans-serif`; x.fillStyle = c; x.textAlign = 'center'; x.fillText(s, px, py) }
  const face = (cx, r) => { const cy = H / 2; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fillStyle = '#17140f'; x.fill(); arc(cx, cy, r - 4, 0, 7, 8, '#cfc6b0') }
  const hand = (cx, a, r) => { const cy = H / 2; x.save(); x.translate(cx, cy); x.rotate(a); x.fillStyle = '#ff7a3c'; x.fillRect(-26, -5, r + 26, 10); x.beginPath(); x.arc(0, 0, 17, 0, 7); x.fillStyle = '#cfc6b0'; x.fill(); x.restore() }
  let was = ''
  function paint(S, blink, km) {
    const n = Math.round(km), c = Math.round(S.charge * 40), key = [n, c, S.stop, blink, S.packs, S.burst].join(); if (key === was) return; was = key
    x.clearRect(0, 0, W, H); const cy = H / 2
    face(W / 2, 204); arc(W / 2, cy, 176, A0 + (A1 - A0) * 45 / 70, A1, 12, '#e2572b')
    for (let i = 0; i <= 7; i++) { const a = A0 + (A1 - A0) * i / 7, u = Math.cos(a), v = Math.sin(a); x.beginPath(); x.moveTo(W / 2 + u * 180, cy + v * 180); x.lineTo(W / 2 + u * 156, cy + v * 156); x.lineWidth = 7; x.strokeStyle = '#fff3d6'; x.stroke(); text(i * 10, W / 2 + u * 124, cy + v * 124 + 13, 36) }
    hand(W / 2, A0 + (A1 - A0) * Math.min(1, km / 70), 142); text('km/h', W / 2, cy - 62, 26, '#cfc6b0')
    face(148, 140); arc(148, cy, 108, A0, A1, 20, '#4a4236'); arc(148, cy, 108, A0, A0 + (A1 - A0) * Math.max(0.001, S.charge), 20, S.burst ? '#ff7a3c' : S.charge >= 1 ? '#ffd257' : '#c79a45'); x.save(); x.translate(148 - 38, cy - 48); x.scale(2.5, 2.5); x.fillStyle = S.charge >= 1 || S.burst ? '#ffd257' : '#8d8371'; x.fill(new Path2D('M16.5 2L6 17h7l-1.500 11L23 12h-7.500z')); x.restore(); text('부스터', 148, cy + 92, 30)
    face(W - 148, 140); for (let i = 0; i < 3; i++) { const e = W - 148 + (i - 1) * 62; x.lineWidth = 5; x.strokeStyle = x.fillStyle = i < S.stop ? '#ffd257' : '#8d8371'; x.strokeRect(e - 24, cy - 46, 48, 34); x.beginPath(); x.moveTo(e - 24, cy - 46); x.lineTo(e, cy - 24); x.lineTo(e + 24, cy - 46); x.stroke() } text(`소포 ${S.packs}`, W - 148, cy + 36, 36)
    x.fillStyle = blink ? '#6dff7a' : '#39402f'; x.beginPath(); x.moveTo(W - 148 + 34, cy + 74); x.lineTo(W - 148, cy + 52); x.lineTo(W - 148, cy + 96); x.fill(); x.fillRect(W - 148 - 30, cy + 66, 32, 16)
    tex.needsUpdate = true
  }
  const eye = new T.Vector3(), rot = new T.Euler(0, 0, 0, 'YXZ'); let yaw = 0, pit = 0, rol = 0, on = false
  return {
    get on() { return on },
    get ready() { return ready },
    mirror(R, scene, bus, sun, every) {
      if (!on || turn++ % every) return; const au = sun.shadow.autoUpdate; mc.position.set(0, 1.55, 0.6).applyMatrix4(bus.matrixWorld); rot.set(-0.06, -bus.rotation.y * -1 + Math.PI, 0); mc.quaternion.setFromEuler(rot); mc.updateMatrixWorld()
      bus.visible = false; sun.shadow.autoUpdate = false; R.setRenderTarget(mt); R.render(scene, mc); bus.visible = true; sun.shadow.autoUpdate = au; if (au) sun.shadow.needsUpdate = true
    },
    load() { return asked ||= fetch('cockpit.json?v=dd670b47').then(r => { if (!r.ok) throw Error('cockpit'); return r.json() }).then(build).catch(e => { asked = null; console.warn(e) }) },
    set(v) { if (v === on) return; on = v; for (const [m, a, b] of swap) m.geometry = v ? b : a; car.inside(v); pod.visible = room.visible = v; for (const m of mine) m.visible = v; was = '' },
    // gaze: how far to turn the head from the way the truck points. Steep tilts reach the eyes only in part, which is easier on the stomach.
    look(cam, bus, S, dt, { gaze, V, tall, calm, snap, dim, blink }) {
      // Turning the wheel turns the head: quickly enough to feel, slowly enough that a short tap hardly moves it.
      const want = gaze + S.st * (1 - S.look) * V.turn * (calm ? 0.12 : 0.34) * Math.min(1, 0.35 + S.v / 8), k = snap ? 1 : 1 - Math.exp(-dt * (Math.abs(want) > Math.abs(yaw) ? 3.4 : 2.4)), q = snap ? 1 : 1 - Math.exp(-dt * 6); yaw += (want - yaw) * k; pit += (S.P * 0.55 - pit) * q; rol += (-S.R * 0.5 - rol) * q
      // Leaning clears the view: to the left the driver comes forward and inward, so the near pillar slides off the road; to the right, across.
      const lean = Math.max(-1, Math.min(1, yaw / 0.34)) * (calm ? 0.4 : 1), L = Math.max(0, -lean), Rr = Math.max(0, lean); eye.set(PX + L * 0.085 + Rr * 0.07, V.eye - Math.abs(lean) * 0.008, 0.02 - L * 0.11 - Rr * 0.05).applyMatrix4(bus.matrixWorld); const sh = calm || !V.on ? 0 : S.shake * 0.012 + S.kick * 0.002; eye.y += Math.sin(S.t * 73) * sh; eye.x += Math.sin(S.t * 61) * sh * 0.6
      cam.position.copy(eye); rot.set(pit + (tall ? -0.045 : -0.075), -S.a - yaw, rol - lean * 0.022); cam.quaternion.setFromEuler(rot); face_.color.setScalar(dim); gm.uniforms.k.value = dim < 0.7 ? 0.14 : 1; paint(S, blink, S.v * 3.6)
    }
  }
}
