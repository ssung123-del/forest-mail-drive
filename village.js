// The village at the end of the forest. It is fetched while the title is showing and is only seen after the third letter.
import * as T from 'three'
import { geo, lit, U, height, roadA, clamp } from './world.js?v=dd670b47'
export const END = 606
export function village(R, scene, cam, M, X, way, fx) {
  const g = new T.Group(), folk = [], uWin = { value: 0.4 }, uVL = { value: null }, uDusk = { value: 0 }; let bell, meta, smoke = 0, ready = false
  g.visible = false; scene.add(g)
  const house = (k, m, norm, extra = '') => lit(m, { kind: 'house', key: 'house' + k, uniforms: { uVL, uDusk, uWin, uWarm: U.uLamp }, vhead: 'attribute vec2 aU2;attribute float aL;varying vec2 vU2;varying float vL;', vbody: 'vU2=aU2;vL=aL;', fhead: 'varying vec2 vU2;varying float vL;uniform sampler2D uVL;uniform float uDusk,uWin;', frag: extra ? [['#include <emissivemap_fragment>', extra]] : [] })
  async function load() {
    const tl = new T.TextureLoader(), tx = {}
    const [D] = await Promise.all([fetch('village.json?v=dd670b47').then(r => { if (!r.ok) throw Error('village'); return r.json() }), ...['plaster_d.jpg', 'roof_d.jpg', 'roof_n.jpg', 'stone_d.jpg', 'stone_n.jpg', 'wood_d.jpg', 'vlight.webp'].map(async f => { const t = await tl.loadAsync('tex/' + f + '?v=dd670b47'), k = f.split('.')[0]; if (/_d$/.test(k)) t.colorSpace = T.SRGBColorSpace; if (k !== 'vlight') { t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4 } tx[k] = t })])
    uVL.value = tx.vlight; meta = D.meta; const std = o => new T.MeshStandardMaterial({ roughness: 0.92, vertexColors: true, envMapIntensity: 0.6, ...o }), n2 = k => new T.Vector2(k, k)
    const mats = { plaster: house('p', std({ map: tx.plaster_d })), roof: house('n', std({ map: tx.roof_d, normalMap: tx.roof_n, normalScale: n2(1.2) })), stone: house('n', std({ map: tx.stone_d, normalMap: tx.stone_n, normalScale: n2(1.2) })), wood: house('p', std({ map: tx.wood_d })), flat: house('f', std({ roughness: 0.7, side: T.DoubleSide })),
      glow: house('g', std({ color: '#3a3f3c', roughness: 0.12, envMapIntensity: 1.6 }), 0, 'totalEmissiveRadiance+=vColor.rgb*vec3(1.,.50,.16)*uWin;') }
    for (const k in mats) { const q = geo(D['v_' + k]); q.setAttribute('aU2', q.getAttribute('uv1')); q.deleteAttribute('uv1'); q.setAttribute('aL', glowAt(q.getAttribute('position'), M.lamps, meta.at)); const m = new T.Mesh(q, mats[k]); m.position.set(...meta.at); g.add(m) }
    const cloth = lit(std({ roughness: 0.85 }), { kind: 'bus', key: 'cloth' })
    bell = new T.Mesh(geo(D.bell), cloth); bell.position.set(...meta.bell); g.add(bell)
    for (const p of meta.people) { const b = new T.Group(), a = new T.Mesh(geo(D[p.k + '_a']), cloth), s = way.blot(); a.position.set(...p.arm); b.add(new T.Mesh(geo(D[p.k]), cloth), a); b.position.set(...p.at); b.rotation.y = -roadA(p.at[2]); s.position.set(p.at[0], p.at[1] + 0.04, p.at[2]); s.scale.set(0.8, 1, 0.8); g.add(b, s); folk.push({ b, a, y: p.at[1], t: folk.length * 1.7, k: 0 }) }
    // Get everything onto the graphics chip now, so the first sight of the village does not stutter.
    for (const k in tx) R.initTexture(tx[k]); g.visible = true; try { await R.compileAsync(scene, cam) } catch {} g.visible = false; ready = true
  }
  return {
    load, get ready() { return ready }, group: g,
    mood(k) { uWin.value = { morning: 0.35, dusk: 0.95, night: 1.0 }[k]; uDusk.value = k === 'dusk' ? 1 : 0 },
    step(dt, S, t) {
      if (!ready) return; g.visible = -S.z > 470 || S.mode === 'x'; if (!g.visible) return
      folk.forEach((f, i) => { const dx = S.x - f.b.position.x, dz = S.z - f.b.position.z, d = Math.hypot(dx, dz), want = Math.atan2(dx, dz); f.t += dt; f.k += ((d < 34 && S.home > 0 ? 1 : 0) - f.k) * (1 - Math.exp(-dt * 3))
        f.b.rotation.y += Math.atan2(Math.sin(want - f.b.rotation.y), Math.cos(want - f.b.rotation.y)) * (1 - Math.exp(-dt * 3)); const hop = i === 2 || i === 4 ? Math.abs(Math.sin(f.t * 5.2)) * 0.13 : Math.abs(Math.sin(f.t * 2.4)) * 0.018
        f.b.position.y = f.y + hop * f.k; f.b.rotation.z = Math.sin(f.t * 2.6) * 0.03 * f.k; f.a.rotation.set(0, 0, (1 - f.k) * 2.75 + f.k * (0.32 + Math.sin(f.t * (6 + i * 0.7)) * 0.34)) })
      const r = clamp((t - 9.6) / 0.6, 0, 1) * clamp((24 - t) / 4, 0, 1); bell.rotation.x = S.home > 0 ? Math.sin((t - 9.6) * 2.51) * 0.55 * r : 0
      if ((smoke -= dt) < 0) { smoke = 0.35; for (const p of meta.smoke) if (Math.random() < 0.6) fx.smoke(p[0], p[1], p[2], 0.25, 0.1) }
    }
  }
}
// Warmth from every lantern nearby, worked out once for each corner.
export function glowAt(P, lamps, o = [0, 0, 0]) { const a = new Float32Array(P.count); for (let i = 0; i < P.count; i++) { let s = 0; for (const l of lamps) { const d = (P.getX(i) + o[0] - l[0]) ** 2 + (P.getY(i) + o[1] - l[1]) ** 2 + (P.getZ(i) + o[2] - l[2]) ** 2; if (d < 150) s += Math.max(0, 1 / (0.8 + d) - 0.0066) } a[i] = Math.min(s, 0.9) } return new T.BufferAttribute(a, 1) }
