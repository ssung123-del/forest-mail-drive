// Where the rocks, crates and barrels lie. They move every day; everyone gets the same road on the same day.
const seoul = () => new Date().toLocaleDateString('sv', { timeZone: 'Asia/Seoul' })
export const today = () => new URLSearchParams(globalThis.location?.search || '').get('d') || seoul()
export const COURSE = {
  day: '', wall: 476, rocks: [], logs: [], loose: [],
  puddles: [[63, -0.7, 1.5, 2.0], [199, 0.9, 1.5, 2.2], [270, -0.9, 1.4, 1.8], [417, 0.7, 1.6, 2.2]]
}
// Stretches free of post boxes, brooks (with room to land a jump) and puddles, and how much each one holds.
const ROOM = [[[42, 58, 'r'], [95, 133, 'r']], [[160, 194, 'xx'], [205, 226, 'x'], [252, 265, 'x'], [275, 313, 'xx'], 1], [[343, 411, 'xxxxx'], [444, 500, 'xxxw'], 2]]
const KINDS = ['stump_a', 'stump_a', 'stump_a', 'stump_a', 'stump_b', 'stump_b', 'stump_b', 'boulder', 'boulder', 'boulder', 'boulder', 'boulder', 'boulder'], SIZE = { stump_a: 0.62, stump_b: 0.62, boulder: 0.66 }
export function roll(day) {
  if (COURSE.day === day) return false
  let s = 7; for (const c of day) s = Math.imul(s ^ c.charCodeAt(0), 16777619) >>> 0
  const R = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }, U = (a, b) => a + R() * (b - a), mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = R() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]] } return a }
  const rocks = [], logs = [], kinds = mix([...KINDS]); let q = R() < 0.5 ? -1 : 1, run = 0, wall = 476
  for (const part of ROOM) {
    const n = typeof part.at(-1) === 'number' ? part.at(-1) : 0, bits = part.filter(Array.isArray), xs = bits.flatMap(([, , k], i) => [...k].map((c, j) => c === 'x' ? [i, j] : null).filter(Boolean))
    // Logs never come one straight after another.
    let L; do L = mix([...xs]).slice(0, n); while (n > 1 && L[0][0] === L[1][0])
    bits.forEach(([a, b, k], i) => {
      const c = [...k].map((t, j) => L.some(l => l[0] === i && l[1] === j) ? 'l' : t)
      const gap = 11.5, free = b - a - gap * (c.length - 1); let at
      // The barrels need room for the booster before the last post box.
      do { if (k.includes('w')) mix(c); at = c.map(() => R() * free).sort((x, y) => x - y) } while (k.includes('w') && a + gap * c.indexOf('w') + at[c.indexOf('w')] > 482)
      c.forEach((t, j) => { const p = Math.round((a + gap * j + at[j]) * 10) / 10
        if (t === 'l') logs.push(p); else if (t === 'w') wall = p
        else { if (R() < 0.62 || run > 1) { q = -q; run = 0 } else run++; const mid = a === 343 && !rocks.some(r => r[2] === 0) && R() < 0.3, kd = kinds.pop(); rocks.push([kd, p, mid ? 0 : +(q * U(1.1, 1.75)).toFixed(2), SIZE[kd]]) } })
    })
  }
  // Nothing solid lies right across the road: where a log once did, a barrel and a crate now leave one side open.
  const spare = logs.splice(0).flatMap((p, i) => { const e = (Math.round(p * 10) + i) % 2 ? 1 : -1; return [['barrel', p, 1.0 * e], ['crate_b', p + 0.9, 1.75 * e]] })
  const far = p => rocks.every(r => Math.abs(r[1] - p) > 4.5) && spare.every(l => Math.abs(l[1] - p) > 5) && Math.abs(wall - p) > 8, pile = (a, b) => { let p, n = 0; do p = U(a, b); while (!far(p) && ++n < 60); return p }
  const p1 = pile(20, 38), p2 = pile(95, 131), p3 = pile(160, 194), p4 = pile(206, 226), g = () => R() < 0.5 ? -1 : 1, a = g(), b = g(), c = g(), d = g()
  Object.assign(COURSE, { day, rocks, logs, wall, loose: [['crate_a', p1, 1.3 * a], ['crate_b', p1 + 1.2, 1.6 * a], ['barrel', p2, b], ['barrel', p2 + 1, 1.8 * b], ['barrel', p3, 1.3 * c], ['crate_a', p3 + 1, 0.7 * c], ['barrel', p3 + 1.2, 2 * c], ['crate_b', p4, 1.2 * d], ['crate_a', p4 + 1, 1.7 * d], ...[-1.7, -0.85, 0, 0.85, 1.7].map(e => ['barrel', wall, e]), ...spare] })
  return true
}
roll(today())
