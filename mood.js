// Morning, dusk and night: the same forest under three different skies.
import * as T from 'three'
import { U, SUN } from './world.js?v=dd670b47'
const HIGH = [-0.62, 0.60, -0.50], LOW = [-0.42, 0.38, -0.83]
export const MOOD = {
  morning: { name: '아침', dir: HIGH, sun: ['#ffd9a0', 10.5], hemi: ['#c3d2cf', '#4a4422', 0.95], env: 0.62, es: [1, 1, 1], fog: [0.30, 0.335, 0.30], glow: [1.75, 1.42, 0.96], tint: [1, 1, 1], amb: [1, 1, 1], shaft: [0.15, 0.12, 0.069], mote: [0.5, 0.425, 0.25], fly: 0, grade: [1.02, 1, 0.95], head: 0, lamp: 0.0, lit: 1, zen: [0.27, 0.42, 0.58] },
  dusk: { name: '노을', dir: LOW, sun: ['#ff8f45', 13], hemi: ['#c7a3b8', '#503522', 0.95], env: 0.5, es: [1.1, 0.72, 0.62], fog: [0.34, 0.215, 0.215], glow: [2.5, 1.12, 0.46], tint: [1.25, 0.66, 0.42], amb: [1.05, 0.78, 0.68], shaft: [0.22, 0.10, 0.04], mote: [0.7, 0.4, 0.2], fly: 0.25, grade: [1.04, 0.98, 0.95], head: 5, lamp: 1.2, lit: 1.8, zen: [0.30, 0.22, 0.36] },
  night: { name: '밤', dir: HIGH, sun: ['#8fb0ff', 2.1], hemi: ['#5876b0', '#22303f', 0.85], env: 0.17, es: [0.34, 0.5, 0.95], fog: [0.026, 0.043, 0.075], glow: [0.17, 0.25, 0.40], tint: [0.10, 0.16, 0.26], amb: [0.15, 0.20, 0.30], shaft: [0.012, 0.02, 0.036], mote: [0.75, 1.15, 0.28], fly: 1, grade: [0.94, 1, 1.10], head: 22, lamp: 3.6, lit: 2.3, zen: [0.008, 0.016, 0.045] }
}
export const byClock = (h = new Date().getHours()) => h >= 6 && h < 16 ? 'morning' : h >= 16 && h < 19 ? 'dusk' : 'night'
export function moods({ R, scene, sun, hemi, X, post, lamps }) {
  const es = new T.Scene(), eu = { uSun: U.uSun, m: { value: X.env }, k: { value: new T.Vector3(1, 1, 1) } }, pm = new T.PMREMGenerator(R); let old
  es.add(new T.Mesh(new T.SphereGeometry(10, 32, 20), new T.ShaderMaterial({ side: T.BackSide, uniforms: eu, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D m;uniform vec3 uSun,k;varying vec3 d;void main(){vec3 n=normalize(d);vec3 c=texture2D(m,vec2(atan(n.z,n.x)/6.28318+.5,asin(clamp(n.y,-1.,1.))/3.14159+.5)).rgb;c=c*c*8.;c=c*vec3(1.1,1.,.82)+vec3(5.,3.7,2.)*pow(max(dot(n,uSun),0.),40.);gl_FragColor=vec4(c*k,1.);}' })))
  const day = X.light; let dusk = null
  return {
    now: 'morning',
    // The dusk light is its own picture, fetched the first time it is wanted.
    async set(k) {
      if (k === 'dusk' && !dusk) { dusk = await new T.TextureLoader().loadAsync('tex/' + 'dusk.webp?v=dd670b47'); dusk.wrapS = dusk.wrapT = T.RepeatWrapping; dusk.generateMipmaps = false; dusk.minFilter = T.LinearFilter }
      const m = MOOD[k]; this.now = k; SUN.set(...m.dir).normalize(); U.uLM.value = k === 'dusk' ? dusk : day
      sun.color.set(m.sun[0]); sun.intensity = m.sun[1]; hemi.color.set(m.hemi[0]); hemi.groundColor.set(m.hemi[1]); hemi.intensity = m.hemi[2]; eu.k.value.set(...m.es)
      const e = pm.fromScene(es); scene.environment = e.texture; scene.environmentIntensity = m.env; old?.dispose(); old = e
      U.uFog.value.setRGB(...m.fog); U.uGlow.value.setRGB(...m.glow); for (const [u, v] of [['uTint', m.tint], ['uAmb', m.amb], ['uShaft', m.shaft], ['uMote', m.mote]]) U[u].value.set(...v); U.uFly.value = m.fly; U.uZen.value.set(...m.zen); U.uStar.value = k === 'night' ? 1 : 0; U.uHead.value.w = m.head; U.uLamp.value.w = m.lamp
      post.material.uniforms.gr.value.set(...m.grade); for (const l of lamps) l.emissive.setRGB(...l.userData.e).multiplyScalar(m.lit)
    }
  }
}
