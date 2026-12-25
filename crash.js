// What stands or lies in the road: rocks and stumps that stop the bus, logs to creep over, barrels and crates that fly.
import * as T from 'three'
import { COURSE } from './course.js'
import { geo, lit, roadX, roadA, height, waterAt, clamp } from './world.js'
const at = (s, d) => { const z = -s; return [roadX(z) + d / Math.cos(roadA(z)), z] }, rnd = (a, b) => a + Math.random() * (b - a)
const rocks = COURSE.rocks.map(([k, s, d, r]) => { const [x, z] = at(s, d); return { x, z, d, s, r } })
const logs = COURSE.logs.map(s => { const [x, z] = at(s, 0), a = roadA(z); return { x, z, s, sin: Math.sin(a), cos: Math.cos(a), y: height(x, z) } })
export const SOFT = 5.4, RB = 0.82, CIRC = [1.05, 0, -1.05]
const along = (l, x, z) => (x - l.x) * l.sin - (z - l.z) * l.cos
// The ground as the wheels feel it, logs included.
export function ground(x, z) { let h = height(x, z); for (const l of logs) if (Math.abs(z - l.z) < 4) { const u = along(l, x, z) / 0.36; if (u > -1 && u < 1) h = Math.max(h, l.y + 0.27 * Math.sqrt(1 - u * u)) } return h }
const v = new T.Vector3(), up = new T.Vector3(0, 1, 0), q1 = new T.Quaternion(), ax = new T.Vector3()
export function course(scene, M, X, fx, sound) {
  const mt = lit(new T.MeshStandardMaterial({ map: X.obs_d, normalMap: X.obs_n, roughness: 0.8, vertexColors: true, envMapIntensity: 0.7, color: '#fff' }), { kind: 'bus', key: 'loose' })
  const HALF = { barrel: [0.38, 0.455, 0.38], crate_a: [0.475, 0.2, 0.235], crate_b: [0.25, 0.22, 0.55] }, G = {}
  const blob = new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;void main(){float d=length(u);gl_FragColor=vec4(.02,.014,.008,.62*smoothstep(1.,.25,d));}' })
  const bg = new T.PlaneGeometry(1, 1); bg.rotateX(-Math.PI / 2)
  const loose = COURSE.loose.map(([k, s, d], i) => { const [x, z] = at(s, d), h = HALF[k], big = k === 'barrel' ? 1 : 1.25; if (!G[k]) { G[k] = geo(M[k]); G[k].translate(0, -h[1], 0); G[k].scale(big, big, big) }
    const m = new T.Mesh(G[k], mt), b = new T.Mesh(bg, blob); m.castShadow = m.receiveShadow = true; b.renderOrder = 3; scene.add(m, b)
    return { k, m, b, x0: x, z0: z, yaw: i * 2.1, h: h.map(e => e * big), r: k === 'barrel' ? 0.42 : 0.5, v: new T.Vector3(), w: new T.Vector3(), hit: 0, wall: s > 470 } })
  const R3 = new T.Matrix4()
  // How far the body reaches down from its centre, turned as it is.
  const reach = o => { R3.makeRotationFromQuaternion(o.m.quaternion); const e = R3.elements, [a, b, c] = o.h; if (o.k === 'barrel') { const t = Math.abs(e[5]); return t * b + Math.sqrt(Math.max(0, 1 - t * t)) * a } return Math.abs(e[1]) * a + Math.abs(e[5]) * b + Math.abs(e[9]) * c }
  const settle = (o, dt) => { let best = 0, t = -1; R3.makeRotationFromQuaternion(o.m.quaternion); const e = R3.elements
    if (o.k === 'barrel') { ax.set(e[4], e[5], e[6]); if (Math.abs(ax.y) > 0.72) v.set(0, Math.sign(ax.y), 0); else v.set(ax.x, 0, ax.z).normalize() }
    else { for (let i = 0; i < 3; i++) if (Math.abs(e[i * 4 + 1]) > t) { t = Math.abs(e[i * 4 + 1]); best = i } ax.set(e[best * 4], e[best * 4 + 1], e[best * 4 + 2]); v.set(0, Math.sign(ax.y), 0) }
    q1.setFromUnitVectors(ax.normalize(), v); q1.slerp(new T.Quaternion(), 1 - Math.min(1, dt * 7)); o.m.quaternion.premultiply(q1) }
  const lay = o => { o.b.position.set(o.m.position.x, height(o.m.position.x, o.m.position.z) + 0.03, o.m.position.z); const f = 1.9 / (1 + Math.max(0, o.m.position.y - o.b.position.y - 0.5)); o.b.scale.set(f, 1, f) }
  const C = {
    hits: 0, clean: 0, next: 0,
    reset() { this.hits = this.clean = 0; for (const o of rocks) o.cool = 0, o.done = o.hit = false; for (const l of logs) l.done = false
      for (const o of loose) { o.m.position.set(o.x0, 0, o.z0); o.m.quaternion.setFromAxisAngle(up, o.yaw); o.m.position.y = height(o.x0, o.z0) + reach(o); o.v.set(0, 0, 0); o.w.set(0, 0, 0); o.live = false; o.cool = 0; o.m.updateMatrixWorld(); lay(o) } },
    // Distance to whatever comes next, for warnings.
    ahead(s) { let m = 1e9, k = ''; for (const l of logs) if (l.s > s && l.s - s < m) m = l.s - s, k = 'log'; for (const o of rocks) if (o.s > s && o.s - s < m) m = o.s - s, k = 'rock'; if (476 > s && 476 - s < m) m = 476 - s, k = 'wall'; return [k, m] },
    step(dt, S, on) {
      const f = [Math.sin(S.a), -Math.cos(S.a)], vx = Math.sin(S.va) * S.v, vz = -Math.cos(S.va) * S.v
      for (const o of rocks) {
        o.cool -= dt; if (Math.abs(o.z - S.z) > 5) continue
        for (const c of CIRC) {
          const dx = S.x + f[0] * c - o.x, dz = S.z + f[1] * c - o.z, l = Math.hypot(dx, dz) || 1e-3, pen = o.r + RB - l; if (pen <= 0) continue
          const nx = dx / l, nz = dz / l, close = -(vx * nx + vz * nz); S.x += nx * pen; S.z += nz * pen
          // Slide towards the open side of the road so nobody is ever stuck.
          const g = Math.abs(o.d) > 0.3 ? -Math.sign(o.d) : (S.side0 >= 0 ? 1 : -1), rx = Math.cos(roadA(o.z)), rz = Math.sin(roadA(o.z)); S.x += rx * g * 2.4 * dt; S.z += rz * g * 2.4 * dt; if (c > 0) S.a += g * 1.3 * dt
          if (close > 1.2 && o.cool <= 0) { const p = clamp(close / 9, 0.15, 1.6); o.cool = 0.9
            S.kx += nx * close * 0.42; S.kz += nz * close * 0.42; S.v *= 1 - 0.78 * clamp(close / Math.max(S.v, 0.1), 0, 1); S.burst = false
            S.vP -= 1.5 * p * Math.sign(c || 1); S.vR += 1.3 * p * Math.sign(nx * Math.cos(S.a) + nz * Math.sin(S.a)); S.vY += 0.7 * p; S.lvx += 1.6 * p; S.shake = Math.max(S.shake, 1.2 * Math.min(1, p)); sound.thump(Math.min(1, p)); sound.crack(p * 0.6)
            for (let i = 0; i < 12 * p; i++) { fx.clod(o.x + nx * o.r, height(o.x, o.z) + 0.4, o.z + nz * o.r, nx * 2, nz * 2, 1); if (i < 6) fx.dust(o.x + nx * o.r, height(o.x, o.z) + 0.2, o.z + nz * o.r, nx * 1.5, nz * 1.5, 1) }
            if (close > 2.2 && on && !o.hit) { o.hit = true; this.hits++ } }
        }
        if (!o.done && S.z < o.z - 2.6) { o.done = true; if (!o.hit && on) { this.clean++; if (!S.burst) S.charge = Math.min(1, S.charge + 0.16) } }
      }
      for (const l of logs) if (!l.done && Math.abs(l.z - S.z) < 6 && along(l, S.x + f[0] * 1.35, S.z + f[1] * 1.35) > -0.2) { l.done = true
        if (S.v > SOFT) { const p = clamp(S.v / 9, 0.6, 1.7); S.v *= S.burst ? 0.5 : 0.46; S.burst = false; S.vP += 1.6 * p; S.vY += 1.1 * p; S.shake = Math.max(S.shake, 1.1); sound.thump(1); sound.crack(0.8); if (on) this.hits++; for (let i = 0; i < 14; i++) fx.clod(S.x + f[0] * 1.6 + rnd(-0.8, 0.8), l.y + 0.3, S.z + f[1] * 1.6, f[0] * 2, f[1] * 2, 1) }
        else { sound.thump(0.35); this.clean++; if (on) S.charge = Math.min(1, S.charge + 0.3) } }
      for (const o of loose) {
        const p = o.m.position; o.m.visible = o.b.visible = Math.abs(p.z - S.z) < 90; if (!o.m.visible) continue; o.cool -= dt
        if (p.y - S.Y < 1.9) for (const c of CIRC) { const dx = p.x - S.x - f[0] * c, dz = p.z - S.z - f[1] * c, l = Math.hypot(dx, dz) || 1e-3, pen = o.r + RB - 0.06 - l; if (pen <= 0) continue
          const nx = dx / l, nz = dz / l, cl = (vx - o.v.x) * nx + (vz - o.v.z) * nz; p.x += nx * pen; p.z += nz * pen; o.live = true
          if (cl > 0) { o.v.x += nx * cl * 1.3 + rnd(-0.6, 0.6); o.v.z += nz * cl * 1.3; if (cl > 1.5) { o.v.y = Math.max(o.v.y, cl * rnd(0.22, 0.46)); o.w.set(o.v.z, rnd(-3, 3), -o.v.x).multiplyScalar(1.1)
            if (o.cool <= 0) { o.cool = 0.4; const k = Math.min(1.4, cl / 9); S.v *= S.burst ? 0.985 : 1 - 0.13 * k; S.shake = Math.max(S.shake, 0.55 * k); S.vP -= 0.35 * k; sound.crack(k); fx.dust(p.x, p.y - 0.2, p.z, nx, nz, 0.9); for (let i = 0; i < 4; i++) fx.clod(p.x, p.y, p.z, nx * 2, nz * 2, 0.9) } } } }
        if (!o.live) continue
        for (const t of loose) if (t !== o) { const dx = t.m.position.x - p.x, dy = t.m.position.y - p.y, dz = t.m.position.z - p.z, l = Math.hypot(dx, dy, dz), pen = o.r + t.r - 0.04 - l; if (pen > 0 && l > 0.01) { v.set(dx / l, dy / l, dz / l); const cl = (o.v.x - t.v.x) * v.x + (o.v.y - t.v.y) * v.y + (o.v.z - t.v.z) * v.z; if (cl > 0.05) { t.live = true; o.v.addScaledVector(v, -cl * 0.62); t.v.addScaledVector(v, cl * 0.62); if (cl > 1.5) t.w.set(t.v.z, 0, -t.v.x) } p.addScaledVector(v, -pen * 0.5); t.m.position.addScaledVector(v, pen * 0.5) } }
        for (const k of rocks) { const dx = p.x - k.x, dz = p.z - k.z, l = Math.hypot(dx, dz) || 1e-3, pen = o.r + k.r - l; if (pen > 0 && p.y < height(k.x, k.z) + 1) { p.x += dx / l * pen; p.z += dz / l * pen; const c = o.v.x * dx / l + o.v.z * dz / l; if (c < 0) { o.v.x -= 1.4 * c * dx / l; o.v.z -= 1.4 * c * dz / l } } }
        o.v.y -= 9.8 * dt; p.addScaledVector(o.v, dt); const w = o.w.length(); if (w > 0.01) { q1.setFromAxisAngle(ax.copy(o.w).divideScalar(w), w * dt); o.m.quaternion.premultiply(q1) }
        const g = height(p.x, p.z), low = g + reach(o), wet = waterAt(p.x, p.z) > g + 0.03
        if (p.y < low) { p.y = low; if (o.v.y < -0.9) { if (o.v.y < -2) sound.crack(Math.min(0.5, -o.v.y * 0.08)); o.v.y *= -0.32 } else o.v.y = 0
          // Roll downhill a little, and lose speed to the ground.
          const e = 0.3; o.v.x += (height(p.x - e, p.z) - height(p.x + e, p.z)) / (2 * e) * 5 * dt; o.v.z += (height(p.x, p.z - e) - height(p.x, p.z + e)) / (2 * e) * 5 * dt
          const d = Math.exp(-dt * (wet ? 4 : o.k === 'barrel' ? 1.3 : 2.8)); o.v.x *= d; o.v.z *= d; const sp = Math.hypot(o.v.x, o.v.z), k = 1 - Math.exp(-dt * 9), s = 1 / Math.max(0.3, o.k === 'barrel' ? 0.38 : 0.5)
          o.w.x += (o.v.z * s - o.w.x) * k; o.w.z += (-o.v.x * s - o.w.z) * k; o.w.y *= d
          if (sp < 1.4) { settle(o, dt); o.w.multiplyScalar(Math.exp(-dt * 6)) } if (sp < 0.12 && o.w.length() < 0.15) { o.v.set(0, 0, 0); if (sp < 0.05) o.live = false } }
        lay(o)
      }
    }
  }
  return C
}
