// What stands or lies in the road: rocks and stumps that stop the bus, logs to creep over, barrels and crates that fly.
import * as T from 'three'
import { COURSE, roll, today } from './course.js?v=62e6bc25'
import { U, geo, lit, b64, side, roadX, roadA, height, waterAt, clamp, SUN } from './world.js?v=62e6bc25'
const at = (s, d) => { const z = -s; return [roadX(z) + d / Math.cos(roadA(z)), z] }, rnd = (a, b) => a + Math.random() * (b - a)
const rocks = [], logs = [], newLog = s => { const [x, z] = at(s, 0), a = roadA(z); return { x, z, s, sin: Math.sin(a), cos: Math.cos(a), y: height(x, z) } }
export const SOFT = 5.4, NEAR = 0.32, RB = 0.82, CIRC = [1.05, 0, -1.05]
const along = (l, x, z) => (x - l.x) * l.sin - (z - l.z) * l.cos
// The ground as the wheels feel it, logs included.
export function ground(x, z) { let h = height(x, z); for (const l of logs) if (Math.abs(z - l.z) < 4) { const u = along(l, x, z) / 0.36; if (u > -1 && u < 1) h = Math.max(h, l.y + 0.27 * Math.sqrt(1 - u * u)) } return h }
const v = new T.Vector3(), up = new T.Vector3(0, 1, 0), q1 = new T.Quaternion(), ax = new T.Vector3()
export function course(scene, M, X, fx, sound, stops, kit) {
  const mt = lit(new T.MeshStandardMaterial({ map: X.obs_d, normalMap: X.obs_n, roughness: 0.8, vertexColors: true, envMapIntensity: 0.7, color: '#fff' }), { kind: 'bus', key: 'loose' })
  const HALF = { barrel: [0.38, 0.455, 0.38], crate_a: [0.475, 0.2, 0.235], crate_b: [0.25, 0.22, 0.55] }, G = {}
  const blob = new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;void main(){float d=length(u);gl_FragColor=vec4(.02,.014,.008,.62*smoothstep(1.,.25,d));}' })
  const bg = new T.PlaneGeometry(1, 1); bg.rotateX(-Math.PI / 2)
  const loose = COURSE.loose.map(([k, s, d], i) => { const [x, z] = at(s, d), h = HALF[k], big = k === 'barrel' ? 1 : 1.25; if (!G[k]) { G[k] = geo(M[k]); G[k].translate(0, -h[1], 0); G[k].scale(big, big, big) }
    const m = new T.Mesh(G[k], mt), b = new T.Mesh(bg, blob); m.castShadow = m.receiveShadow = true; b.renderOrder = 3; scene.add(m, b)
    return { k, m, b, x0: x, z0: z, yaw: i * 2.1, h: h.map(e => e * big), r: k === 'barrel' ? 0.42 : 0.5, v: new T.Vector3(), w: new T.Vector3(), hit: 0 } })
  // Everything solid that grows beside the road stops the bus too, though it is not held against the driver.
  const edge = [], RAD = { rock_a: 0.42, rock_b: 0.42, rock_c: 0.42, tree_a: 0.75, tree_b: 1.05, tree_c: 0.5 }
  for (const k in RAD) { const a = b64(M.place[k], Float32Array); for (let i = 0; i < a.length; i += 8) { const d = side(a[i], a[i + 2]), r = RAD[k] * a[i + 4]; if (r > 0.13 && Math.abs(d) - r < 5.2) edge.push({ x: a[i], z: a[i + 2], d, s: -a[i + 2], r, soft: true, cool: 0 }) } }
  for (const s of stops) { const [x, z] = at(s, 3.2); edge.push({ x, z, d: 3.2, s, r: 0.16, soft: true, cool: 0 }) }
  let solid = edge
  // The day's obstacles, each with a soft shadow draped over the ground and drawn out away from the sun.
  const veil = new T.ShaderMaterial({ uniforms: { uFogK: U.uFogK }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'uniform float uFogK;varying vec2 u;varying float f;void main(){u=uv*2.-1.;f=exp(-pow(distance(position,cameraPosition)*uFogK,2.1));gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;varying float f;void main(){float d=length(u);gl_FragColor=vec4(.02,.014,.008,.66*f*smoothstep(1.,.3,d));}' })
  const things = [], N = 8, thing = k => { const m = new T.InstancedMesh(kit[k], kit.mat, 1), g = new T.PlaneGeometry(1, 1, N, N), b = new T.Mesh(g, veil); m.receiveShadow = true; b.renderOrder = 2; b.frustumCulled = false; scene.add(m, b); const o = { k, m, b, s: 0 }; things.push(o); return o }
  for (const [k, n] of [['boulder', 6], ['stump_a', 4], ['stump_b', 3], ['logw', 3]]) for (let i = 0; i < n; i++) thing(k)
  const M4 = new T.Matrix4()
  const drape = (b, x, z, a, w, l) => { const p = b.geometry.attributes.position, c = Math.cos(a), s = Math.sin(a); for (let j = 0, i = 0; j <= N; j++) for (let e = 0; e <= N; e++, i++) { const q = (e / N - 0.5) * w, r = (j / N - 0.5) * l, X = x + c * q + s * r, Z = z - s * q + c * r; p.setXYZ(i, X, height(X, Z) + 0.035, Z) } p.needsUpdate = true }
  const place = (o, s, x, z, y, a) => { o.s = s; q1.setFromAxisAngle(up, a); M4.makeRotationFromQuaternion(q1).setPosition(x, y, z); o.m.setMatrixAt(0, M4); o.m.instanceMatrix.needsUpdate = true; o.m.computeBoundingSphere() }
  function lay_out() {
    rocks.length = logs.length = 0; const pool = [...things], take = k => pool.splice(pool.findIndex(o => o.k === k), 1)[0], sun = Math.atan2(-SUN.x, -SUN.z), len = Math.hypot(SUN.x, SUN.z) / SUN.y
    for (const [k, s, d, r] of COURSE.rocks) { const [x, z] = at(s, d), o = take(k), e = Math.min(0.75, 0.32 * len); rocks.push({ x, z, d, s, r }); place(o, s, x, z, height(x, z) - 0.05, -roadA(z) + s * 1.7); drape(o.b, x + Math.sin(sun) * e, z + Math.cos(sun) * e, sun, r * 3, r * 3 + e * 1.6) }
    for (const s of COURSE.logs) { const l = newLog(s), o = take('logw'), e = Math.min(0.4, 0.16 * len); logs.push(l); place(o, s, l.x, l.z, l.y - 0.02, -roadA(l.z)); drape(o.b, l.x + Math.sin(sun) * e, l.z + Math.cos(sun) * e, -roadA(l.z), 5.6, 1.15 + e) }
    solid = [...rocks, ...edge]; COURSE.loose.forEach(([, s, d], i) => { [loose[i].x0, loose[i].z0] = at(s, d) })
  }
  const R3 = new T.Matrix4()
  // How far the body reaches down from its centre, turned as it is.
  const reach = o => { R3.makeRotationFromQuaternion(o.m.quaternion); const e = R3.elements, [a, b, c] = o.h; if (o.k === 'barrel') { const t = Math.abs(e[5]); return t * b + Math.sqrt(Math.max(0, 1 - t * t)) * a } return Math.abs(e[1]) * a + Math.abs(e[5]) * b + Math.abs(e[9]) * c }
  const settle = (o, dt) => { let best = 0, t = -1; R3.makeRotationFromQuaternion(o.m.quaternion); const e = R3.elements
    if (o.k === 'barrel') { ax.set(e[4], e[5], e[6]); if (Math.abs(ax.y) > 0.72) v.set(0, Math.sign(ax.y), 0); else v.set(ax.x, 0, ax.z).normalize() }
    else { for (let i = 0; i < 3; i++) if (Math.abs(e[i * 4 + 1]) > t) { t = Math.abs(e[i * 4 + 1]); best = i } ax.set(e[best * 4], e[best * 4 + 1], e[best * 4 + 2]); v.set(0, Math.sign(ax.y), 0) }
    q1.setFromUnitVectors(ax.normalize(), v); q1.slerp(new T.Quaternion(), 1 - Math.min(1, dt * 7)); o.m.quaternion.premultiply(q1) }
  const lay = o => { o.b.position.set(o.m.position.x, height(o.m.position.x, o.m.position.z) + 0.03, o.m.position.z); const f = 1.9 / (1 + Math.max(0, o.m.position.y - o.b.position.y - 0.5)); o.b.scale.set(f, 1, f) }
  const C = {
    loose, edge, relay: lay_out, blot() { const b = new T.Mesh(bg, blob); b.renderOrder = 3; return b },
    hits: 0, clean: 0, near: 0, combo: 0,
    reset() { if (roll(today()) || !rocks.length) lay_out()
      this.hits = this.clean = this.near = this.combo = 0; for (const o of loose.splice(COURSE.loose.length)) scene.remove(o.m, o.b)
      for (const o of edge) o.cool = 0; for (const o of rocks) o.cool = 0, o.done = o.hit = false, o.gap = 9; for (const l of logs) l.done = false
      for (const o of loose) { o.m.position.set(o.x0, 0, o.z0); o.m.quaternion.setFromAxisAngle(up, o.yaw); o.m.position.y = height(o.x0, o.z0) + reach(o); o.v.set(0, 0, 0); o.w.set(0, 0, 0); o.live = false; o.cool = 0; o.m.updateMatrixWorld(); lay(o) } },
    // A parcel leaves the roof and becomes one more thing lying about.
    drop(g, mat, p, q, h, vel) { const m = new T.Mesh(g, mat), b = new T.Mesh(bg, blob); m.castShadow = m.receiveShadow = true; b.renderOrder = 3; m.position.copy(p); m.quaternion.copy(q); scene.add(m, b); loose.push({ k: 'box', m, b, h, r: Math.min(0.42, Math.hypot(...h) * 0.75), v: vel, w: new T.Vector3(rnd(-6, 6), rnd(-3, 3), rnd(-6, 6)), hit: 0, live: true, cool: 0, free: 0.8 }) },
    // Distance to whatever comes next, for warnings.
    ahead(s) { let m = 1e9, k = ''; for (const l of logs) if (l.s > s && l.s - s < m) m = l.s - s, k = 'log'; for (const o of rocks) if (o.s > s && o.s - s < m) m = o.s - s, k = 'rock'; if (COURSE.wall > s && COURSE.wall - s < m) m = COURSE.wall - s, k = 'wall'; for (const b of COURSE.streams || [78, 236, 428]) if (b - 6 > s && b - 6 - s < m) m = b - 6 - s, k = 'brook'; return [k, m] },
    step(dt, S, on) {
      const f = [Math.sin(S.a), -Math.cos(S.a)], vx = Math.sin(S.va) * S.v, vz = -Math.cos(S.va) * S.v
      for (const o of things) o.m.visible = o.b.visible = o.s + S.z > -12 && o.s + S.z < 105
      for (const o of solid) {
        o.cool -= dt; if (Math.abs(o.z - S.z) > 5) continue
        for (const c of CIRC) {
          const dx = S.x + f[0] * c - o.x, dz = S.z + f[1] * c - o.z, l = Math.hypot(dx, dz) || 1e-3, pen = o.r + (o.soft ? 0.74 : RB) - l; if (-pen < o.gap) o.gap = -pen; if (pen <= 0) continue
          const nx = dx / l, nz = dz / l, close = -(vx * nx + vz * nz); S.x += nx * pen; S.z += nz * pen
          // Slide towards the open side of the road so nobody is ever stuck.
          const g = Math.abs(o.d) > 0.3 ? -Math.sign(o.d) : (S.side0 >= 0 ? 1 : -1), rx = Math.cos(roadA(o.z)), rz = Math.sin(roadA(o.z)); S.x += rx * g * 2.4 * dt; S.z += rz * g * 2.4 * dt; if (c > 0) S.a += g * 1.3 * dt
          if (close > 1.2 && o.cool <= 0) { const p = clamp(close / 9, 0.15, 1.6); o.cool = 0.9
            S.kx += nx * close * 0.42; S.kz += nz * close * 0.42; S.v *= 1 - 0.78 * clamp(close / Math.max(S.v, 0.1), 0, 1); S.burst = false
            S.vP -= 1.5 * p * Math.sign(c || 1); S.vR += 1.3 * p * Math.sign(nx * Math.cos(S.a) + nz * Math.sin(S.a)); S.vY += 0.7 * p; S.lvx += 1.6 * p; S.shake = Math.max(S.shake, 1.2 * Math.min(1, p)); sound.thump(Math.min(1, p)); sound.crack(p * 0.6)
            for (let i = 0; i < 12 * p; i++) { fx.clod(o.x + nx * o.r, height(o.x, o.z) + 0.4, o.z + nz * o.r, nx * 2, nz * 2, 1); if (i < 6) fx.dust(o.x + nx * o.r, height(o.x, o.z) + 0.2, o.z + nz * o.r, nx * 1.5, nz * 1.5, 1) }
            if (close > 2.2 && on && !o.hit && !o.soft) { o.hit = true; this.hits++; this.combo = 0; S.lose += p > 1.25 ? 2 : 1 } }
        }
        if (!o.soft && !o.done && S.z < o.z - 2.6) { o.done = true; if (!o.hit && on) { this.clean++
            // Shaving past a rock at speed is worth more than giving it a wide berth, and more again each time running.
            if (o.gap < NEAR && S.v > 7) { this.near++; this.combo++; S.charge = Math.min(1, S.charge + Math.min(0.5, 0.2 + 0.08 * this.combo)); S.say = [this.combo > 1 ? `아슬아슬! ×${this.combo}` : '아슬아슬!', this.combo] } else if (!S.burst) S.charge = Math.min(1, S.charge + 0.12) } }
      }
      // Where stones crowd together one push can end inside the next one: settle it, never past the middle of the road.
      for (let n = 0; n < 3; n++) for (const o of solid) if (Math.abs(o.z - S.z) < 4) for (const c of CIRC) { const dx = S.x + f[0] * c - o.x, dz = S.z + f[1] * c - o.z, l = Math.hypot(dx, dz) || 1e-3, pen = o.r + (o.soft ? 0.74 : RB) - l; if (pen > 0) { const r = roadA(o.z), g = -Math.sign(o.d || 1) * pen * 0.5; S.x += dx / l * pen * 0.6 + Math.cos(r) * g; S.z += dz / l * pen * 0.6 + Math.sin(r) * g } }
      for (const l of logs) if (!l.done && Math.abs(l.z - S.z) < 6 && along(l, S.x + f[0] * 1.35, S.z + f[1] * 1.35) > -0.2) { l.done = true
        if (S.v > SOFT) { const p = clamp(S.v / 9, 0.6, 1.7); S.v *= S.burst ? 0.5 : 0.46; S.burst = false; S.vP += 1.6 * p; S.vY += 1.1 * p; S.shake = Math.max(S.shake, 1.1); sound.thump(1); sound.crack(0.8); if (on) { this.hits++; this.combo = 0; S.lose++ } for (let i = 0; i < 14; i++) fx.clod(S.x + f[0] * 1.6 + rnd(-0.8, 0.8), l.y + 0.3, S.z + f[1] * 1.6, f[0] * 2, f[1] * 2, 1) }
        else { sound.thump(0.35); this.clean++; if (on) { S.charge = Math.min(1, S.charge + 0.3); S.say = ['사뿐히 넘었어요', 1] } } }
      for (const o of loose) {
        const p = o.m.position; o.m.visible = o.b.visible = Math.abs(p.z - S.z) < 90; if (!o.m.visible) continue; o.cool -= dt
        if (o.free > 0) o.free -= dt; else if (p.y - S.Y < 1.9) for (const c of CIRC) { const dx = p.x - S.x - f[0] * c, dz = p.z - S.z - f[1] * c, l = Math.hypot(dx, dz) || 1e-3, pen = o.r + RB - 0.06 - l; if (pen <= 0) continue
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
