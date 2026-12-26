// The mail truck's looks: paint that gathers mud, real glass, the cabin, the postman at the wheel and the lamps.
import * as T from 'three'
import { geo, lit, clamp } from './world.js?v=b2df705f'
import { MOOD } from './mood.js?v=b2df705f'
export const WR = 0.405
const PX = -0.36
export function truck(M, X, body, lamps) {
  const uMud = { value: 0.1 }, uCab = { value: 0 }, dirt = `float mk=texture2D(roughnessMap,vRoughnessMapUv).r,mq=smoothstep(1.02-uMud,1.16-uMud,mk);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.19,.122,.066)*(.6+.55*mk),mq*.94);roughnessFactor=mix(roughnessFactor,.96,mq);metalnessFactor*=1.-mq;`
  const paint = lit(new T.MeshStandardMaterial({ map: X.bus_c, roughnessMap: X.bus_m, metalnessMap: X.bus_m, roughness: 1, metalness: 1, envMapIntensity: 2.2 }), { kind: 'bus', root: 'bus', key: 'paint', uniforms: { uMud }, fhead: 'uniform float uMud;', frag: [['#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + dirt]] })
  // At dusk and at night a small lamp burns in the cabin.
  const cab = lit(new T.MeshStandardMaterial({ roughness: 0.82, vertexColors: true, envMapIntensity: 0.8 }), { kind: 'bus', root: 'bus', key: 'cabin', uniforms: { uCab }, fhead: 'uniform float uCab;', frag: [['#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.66,.34)*uCab;']] })
  const glass = lit(new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.05, envMapIntensity: 2.4, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor }), { kind: 'bus', root: 'bus', key: 'glass', uniforms: { uMud }, vhead: 'varying vec3 vOP;', vbody: 'vOP=position;', fhead: 'varying vec3 vOP;uniform float uMud;',
    frag: [['#include <opaque_fragment>', `vec3 vv=normalize(vViewPosition);float fr=pow(1.-min(abs(dot(normal,vv)),1.),4.);
      // Dust, with the arcs the wipers keep clean
      float ds=uMud*smoothstep(1.95,1.20,vOP.y)*(.35+.9*texture2D(uDap,vOP.zy*.55+vOP.xx*.31).r);
      if(vOP.z>1.6){float r=length(vOP.xy-vec2(0.,1.39));ds*=1.-.88*smoothstep(.02,.05,r)*smoothstep(.385,.365,r);}
      if(vOP.z<-.6&&vOP.y>1.1){float r=min(abs(length(vOP.xy-vec2(-.42,1.21))-.22),abs(length(vOP.xy-vec2(.20,1.21))-.22));ds*=1.-.9*smoothstep(.215,.19,r);}
      vec3 sp=reflectedLight.directSpecular+reflectedLight.indirectSpecular,df=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse;gl_FragColor=vec4(sp*(1.+fr)+df*vec3(.40,.31,.21)*ds,clamp(.15+.45*fr+ds*.85,0.,.95));`]] })
  const add = (k, m, p = body, shadow = false) => { const o = new T.Mesh(geo(M[k]), m); o.receiveShadow = true; o.castShadow = shadow; p.add(o); return o }
  const cabin = add('cabin', cab), panes = []; for (const k of ['glass', 'lens2']) { const g = add(k, glass); if (k === 'glass') panes.push(g); g.receiveShadow = false; g.renderOrder = 4 }
  const L = {}
  for (const [k, c, e] of [['headlight', '#fff3d2', [1.15, 0.96, 0.62]], ['taillight', '#a8120c', [0.55, 0.026, 0.012]], ['ind_l', '#d97716', [0.16, 0.06, 0.004]], ['ind_r', '#d97716', [0.16, 0.06, 0.004]], ['revlight', '#d9d6cd', [0.03, 0.03, 0.028]]]) { const m = new T.MeshStandardMaterial({ color: c, roughness: 0.14, envMapIntensity: 1.6, vertexColors: true }); m.userData.e = e; lamps.push(m); L[k] = m; add(k, lit(m, { kind: 'bus', root: 'bus', key: 'lamp', frag: [['#include <emissivemap_fragment>', 'totalEmissiveRadiance*=vColor.rgb;']] })) }
  // Dark strips behind the edges of the back door, so that no light slips through the gap
  { const g = new T.BoxGeometry(0.05, 1.3, 0.012), m = new T.MeshBasicMaterial({ color: '#0b0706' }); for (const x of [-0.558, 0.558]) { const q = new T.Mesh(g, m); q.position.set(x, 1.22, 1.783); body.add(q) } }
  // The glow around the brake lights
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; { const x = cv.getContext('2d'), r = x.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.2, 'rgba(255,255,255,.30)'); r.addColorStop(0.5, 'rgba(255,255,255,.07)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64) }
  const halo = new T.SpriteMaterial({ map: new T.CanvasTexture(cv), color: '#ff2412', blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }), halos = [[-0.69, 0.833, 0.72], [0.69, 0.833, 0.72], [0, 1.877, 0.42]].map(([x, y, s]) => { const q = new T.Sprite(halo); q.position.set(x, y, 1.96); q.scale.setScalar(s); q.visible = false; body.add(q); return q })
  // The postman
  const head = add('head', cab), wheel = add('swheel', cab); head.position.set(PX, 1.425, 0.085); head.rotation.order = 'YXZ'; const ring = new T.Group(), spin = new T.Group(); ring.add(spin); ring.position.set(PX, 1.135, -0.445); ring.rotation.x = 62 * Math.PI / 180; ring.add(wheel); body.add(ring)
  const arms = [-1, 1].map(s => ({ s, at: new T.Vector3(PX + s * 0.165, 1.325, 0.10), u: add('arm_u', cab), f: add('arm_f', cab), h: new T.Vector3(), sleeve: new T.Group() })), A = 0.27, up = new T.Vector3(0, 1, 0), d = new T.Vector3(), e = new T.Vector3(), t = new T.Vector3(), hint = new T.Vector3()
  function reach(a, hand, out, B = 0.285) { d.copy(hand).sub(a.at); let l = d.length(); const max = (A + B) * 0.995; if (l > max) { d.multiplyScalar(max / l); l = max } d.normalize(); const x = (A * A - B * B + l * l) / (2 * l), h = Math.sqrt(Math.max(0, A * A - x * x)); hint.set(...out).addScaledVector(d, -d.dot(hint)).normalize(); e.copy(d).multiplyScalar(x).addScaledVector(hint, h); a.u.position.copy(a.at); a.u.quaternion.setFromUnitVectors(up, t.copy(e).normalize()); a.f.position.copy(a.at).add(e); t.copy(d).multiplyScalar(l).sub(e).normalize(); a.f.quaternion.setFromUnitVectors(up, t) }
  let inn = false; for (const a of arms) { a.sleeve.visible = false; body.add(a.sleeve) }
  let w = 0, clock = 0, yaw = 0, ph = 0, br = 0
  return {
    paint, L, cabin, uCab, ring, arms, blinking: false, hands: null, get spin() { return spin },
    inside(v) { inn = v; head.visible = wheel.visible = !v; for (const a of arms) { a.f.visible = !v; a.sleeve.visible = v }  for (const g of panes) g.visible = !v },
    step(dt, S, o) {
      clock += dt; uMud.value = S.mud; const m = MOOD[o.mood], lit_ = m.lit; uCab.value = { morning: 0.10, dusk: 0.55, night: 0.75 }[o.mood]
      br += ((o.stop ? 1 : 0) - br) * (1 - Math.exp(-dt * 25)); L.taillight.emissive.setRGB(...L.taillight.userData.e).multiplyScalar(lit_ * 0.22 + br * 6); halo.opacity = br * (o.mood === 'morning' ? 0.5 : 0.75); for (const h of halos) h.visible = br > 0.02; ph = o.blink ? ph + dt : 0; this.blinking = !!o.blink && ph % 0.72 < 0.4; L.ind_r.emissive.setRGB(1, 0.36, 0.02).multiplyScalar(o.blink && ph % 0.72 < 0.4 ? 3.2 : 0.14 * lit_)
      wheel.rotation.y = spin.rotation.y = -S.st * (inn ? 0.6 : 1.5) + (S.v > 1 ? Math.sin(clock * 31) * Math.sin(clock * 7.3) * 0.006 * Math.min(1.6, S.v / 8) : 0); w += (S.wave - w) * (1 - Math.exp(-dt * 6)); ring.updateMatrix()
      const want = o.look ?? -S.st * 0.35; yaw += (want - yaw) * (1 - Math.exp(-dt * 5)); head.rotation.set(-0.05 + S.lon * 0.012 + w * 0.05, yaw + Math.sin(clock * 0.9) * 0.04, Math.sin(clock * 6.5) * 0.05 * w - S.lat * 0.012)
      // From the seat: gloves closed on the rim, and each sleeve runs to its own wrist.
      if (inn && this.hands) { arms.forEach((a, i) => { const q = -(a.s * 1.12 + S.st * 0.6), h = this.hands[i]; h.position.set(-Math.sin(q) * 0.19, 0, -Math.cos(q) * 0.19); h.rotation.y = q; h.updateMatrix(); a.h.set(0, 0.052, -0.092).applyMatrix4(h.matrix).applyMatrix4(ring.matrix); const z = a.at.z; a.at.z = -0.10; reach(a, a.h, [a.s * 0.9, -1, 0.25], 0.232); a.at.z = z; a.sleeve.position.copy(a.f.position); a.sleeve.quaternion.copy(a.f.quaternion) }); return }
      for (const a of arms) { const q = a.s * 0.95 + S.st * 1.1; a.h.set(Math.sin(q) * 0.19, 0.01, -Math.cos(q) * 0.19).applyMatrix4(ring.matrix); if (a.s < 0) { t.set(-0.965, 1.60 + Math.cos(clock * 13) * 0.02, -0.06 + Math.sin(clock * 6.5) * 0.13); a.h.lerp(t, w) } reach(a, a.h, [a.s * (0.8 + (a.s < 0 ? w * 0.9 : 0)), -1, 0.25]) }
    }
  }
}
