// Foxes that cross the road. Stop for one and it leaves a present; drive on and it bolts, always in time.
import * as T from 'three'
import { COURSE } from './course.js?v=62e6bc25'
import { lit, b64, roadX, roadA, height, clamp, rng, STREAMS } from './world.js?v=62e6bc25'
const at = (s, d) => { const z = -s; return [roadX(z) + d / Math.cos(roadA(z)), z] }
export function animals(scene, M, X, way, stops, sound) {
  const D = M.fox, P = b64(D.f, Int16Array), n = D.n, V = b64(D.v, Uint16Array), I = b64(D.i, Uint16Array), Tq = b64(D.t, Uint16Array), sc = 0.0112 * D.s / 32767, CL = { walk: [0, 12, 0.72], run: [12, 9, 0.8], look: [21, 12, 3.4] }
  const mat = lit(new T.MeshStandardMaterial({ map: X.fox, roughness: 0.85, envMapIntensity: 0.7 }), { kind: 'bus', key: 'fox', glow: 0.22 }), A = new Float32Array(n * 3), N = new Float32Array(n * 3)
  const make = k => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(V.length * 3), 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(V.length * 3), 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('uv', new T.BufferAttribute(b64(D.u, Float32Array), 2)); g.setIndex(new T.BufferAttribute(I, 1)); const m = new T.Mesh(g, mat), b = way.blot(); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.scale.setScalar(k); scene.add(m, b); return { m, b, k, ph: 0, a: 0, clip: 'look', old: 'look', mix: 1 } }
  const list = [0, 1].map(i => ({ who: i ? [make(1), make(0.56)] : [make(1)], st: 'off', s: 0, d: 0, side: 1, t: 0 }))
  // Pose: blend two frames of the clip, and two clips while changing gait.
  const wr = (o, c, ph, w, first) => { const [f0, f] = CL[c], x = (ph % 1 + 1) % 1 * f, i = x | 0, u = x - i, a = (f0 + i) * n * 3, b = (f0 + (i + 1) % f) * n * 3; for (let j = 0; j < n * 3; j++) { const v = (P[a + j] * (1 - u) + P[b + j] * u) * sc * w; A[j] = first ? v : A[j] + v } }
  function skin(o) {
    wr(o, o.clip, o.ph, o.mix, true); if (o.mix < 1) wr(o, o.old, o.ph, 1 - o.mix); N.fill(0)
    for (let i = 0; i < Tq.length; i += 3) { const a = Tq[i] * 3, b = Tq[i + 1] * 3, c = Tq[i + 2] * 3, x = A[b] - A[a], y = A[b + 1] - A[a + 1], z = A[b + 2] - A[a + 2], p = A[c] - A[a], q = A[c + 1] - A[a + 1], r = A[c + 2] - A[a + 2], nx = y * r - z * q, ny = z * p - x * r, nz = x * q - y * p; for (const e of [a, b, c]) { N[e] += nx; N[e + 1] += ny; N[e + 2] += nz } }
    const g = o.m.geometry.attributes, p = g.position.array, q = g.normal.array
    for (let i = 0; i < V.length; i++) { const e = V[i] * 3, j = i * 3, l = Math.hypot(N[e], N[e + 1], N[e + 2]) || 1; p[j] = A[e]; p[j + 1] = A[e + 1]; p[j + 2] = A[e + 2]; q[j] = N[e] / l; q[j + 1] = N[e + 1] / l; q[j + 2] = N[e + 2] / l }
    g.position.needsUpdate = g.normal.needsUpdate = true
  }
  const gait = (o, c) => { if (o.clip !== c) { o.old = o.clip; o.clip = c; o.mix = 0 } }
  const show = (f, v) => { for (const o of f.who) o.m.visible = o.b.visible = v }
  return {
    list, active: null,
    // One spot in each of the last two stretches, clear of obstacles and with an open way between the trees.
    reset() { let h = 11; for (const c of COURSE.day) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; const R = rng(h); this.active = null
      list.forEach((f, i) => { const [a, b] = i ? [stops[1] + 14, stops[2] - 34] : [stops[0] + 14, stops[1] - 34], busy = [...COURSE.rocks.map(r => r[1]), ...COURSE.logs, ...COURSE.loose.map(l => l[1])]; let s = 0
        for (let k = 0, gap = 6; k < 400; k++) { if (k % 80 === 79) gap--; s = a + R() * (b - a); if (busy.every(p => Math.abs(p - s) > gap) && STREAMS.every(p => s < p - 9 || s > p + 13) && way.edge.every(e => Math.abs(e.s - s) > e.r + 0.5 || Math.abs(e.d) > 5.6 + e.r)) break }
        Object.assign(f, { st: 'wait', s, side: R() < 0.5 ? -1 : 1, t: 0 }); f.d = f.side * 4.3; f.who.forEach((o, j) => { o.x = o.d = f.d + f.side * j * 1.5; o.ph = R(); o.clip = o.old = 'look'; o.mix = 1; o.v = 0; o.s = s + j * 0.5; o.set = false }); show(f, false) }) },
    // Returns a word for the driver: 'warn' while one is crossing, 'gift' or 'fled' once.
    step(dt, S, on) {
      let out = ''; this.active = null
      for (const f of list) {
        const gap = f.s + S.z; if (f.st === 'off' || gap > 75 || gap < -14) { show(f, false); if (gap < -14) f.st = 'off'; continue } show(f, true); f.t += dt
        const lead = f.who[0], calm = S.v < 2.4
        if (f.st === 'wait' && on && gap < 33) { f.st = 'cross'; f.t = f.kind = 0 }
        if (f.st === 'cross') f.kind = calm ? (f.kind || 0) + dt : 0
        if (f.st === 'cross' && lead.d * f.side < 0.35) { f.st = f.kind > 0.45 ? 'pass' : 'stand'; f.t = 0 }
        if (f.st === 'stand') { f.kind = calm ? f.kind + dt : 0; if (f.kind > 0.45 || f.t > 9) { f.st = 'pass'; f.t = 0 } }
        if ((f.st === 'cross' || f.st === 'stand' || f.st === 'pass') && S.v > 2.4 && gap < Math.max(6.5, S.v * 0.8) && gap > -3) { const kind = f.st === 'pass'; f.st = 'bolt'; for (const o of f.who) o.dir = Math.abs(o.d - S.side0) < 0.25 ? -f.side : Math.sign(o.d - S.side0); out = kind ? 'gift' : 'fled'; sound.yip(kind ? 1 : 1.25) }
        if (f.st === 'pass' && lead.d * f.side < -1.7) { f.st = 'gone'; out = 'gift'; sound.yip(1) }
        if (f.st === 'cross' || f.st === 'stand' || f.st === 'pass') { this.active = f; out ||= 'warn' }
        f.who.forEach((o, j) => {
          const dir = f.st === 'bolt' ? o.dir : -f.side, end = 8.5, hold = f.st === 'wait' || f.st === 'stand' && (j === 0 || o.d * f.side < 1.5), vt = hold || Math.abs(o.d) > end && Math.sign(o.d) === dir ? 0 : f.st === 'bolt' ? 7.5 : j ? 2.3 : 2
          o.v += (vt - o.v) * (1 - Math.exp(-dt * (f.st === 'bolt' ? 14 : 6))); o.d += dir * o.v * dt
          // Whatever the bus does, it is never touched.
          { const l = o.s + S.z, q = Math.sign(o.d - S.side0) || dir, w = Math.abs(o.d - S.side0); if (S.v > 0.8 && l < 7.5 && l > -3.5 && w < 2.3) { o.d += q * Math.min(2.3 - w, 20 * dt); o.v = Math.max(o.v, 4) } }; gait(o, o.v > 3 ? 'run' : o.v > 0.3 ? 'walk' : 'look'); o.mix = Math.min(1, o.mix + dt * 5); o.ph += dt * (o.clip === 'look' ? 1 / 3.4 : o.clip === 'walk' ? o.v / 1.05 / o.k ** 0.5 : 2.4)
          const [x, z] = at(o.s, o.d), y = height(x, z), r = roadA(z), e = 0.35; let want = Math.atan2(Math.cos(r) * dir, Math.sin(r) * dir)
          // Waiting, it turns to look at the bus.
          if (f.st === 'stand' || f.st === 'wait' && gap < 45) want += clamp(Math.atan2(Math.sin(Math.atan2(S.x - x, S.z - z) - want), Math.cos(Math.atan2(S.x - x, S.z - z) - want)), -0.9, 0.9)
          if (!o.set) { o.a = want; o.set = true } o.a += Math.atan2(Math.sin(want - o.a), Math.cos(want - o.a)) * (1 - Math.exp(-dt * 6)); const fx = Math.sin(o.a) * e, fz = Math.cos(o.a) * e
          o.m.position.set(x, y + 0.01, z); o.m.rotation.set(-Math.atan2(height(x + fx, z + fz) - height(x - fx, z - fz), 2 * e) * 0.8, o.a, 0, 'YXZ'); o.b.position.set(x, y + 0.04, z); o.b.rotation.y = o.a; o.b.scale.set(0.62 * o.k, 1, 1.5 * o.k); if (gap < 60) skin(o)
        })
      }
      return out
    }
  }
}
