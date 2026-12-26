// All sound is made here with WebAudio: engine, tyres on gravel, wind, birds, a chime.
let A, out, band, song = '', songs = {}, layer = null, coda = null, tune = 'morning', mixT = 0, eng, engF, engG, grit, skid, flow, noiseB, on = true, nextBird = 0
export const sound = {
  start() {
    if (A) { A.resume?.(); return }
    const C = globalThis.AudioContext || globalThis.webkitAudioContext; if (!C) return
    A = new C(); A.resume?.(); out = A.createGain(); out.gain.value = on ? 0.8 : 0; out.connect(A.destination)
    const b = A.createBuffer(1, A.sampleRate * 3, A.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    band = A.createGain(); band.gain.value = 0.62; band.connect(out); play(tune)
    noiseB = b; const hiss = (type, f, q, v) => { const s = A.createBufferSource(), F = A.createBiquadFilter(), G = A.createGain(); s.buffer = b; s.loop = true; F.type = type; F.frequency.value = f; F.Q.value = q; G.gain.value = v; s.connect(F).connect(G).connect(out); s.start(); return G }
    const wind = hiss('lowpass', 420, 0.3, 0.05), lfo = A.createOscillator(), lg = A.createGain(); lfo.frequency.value = 0.13; lg.gain.value = 0.025; lfo.connect(lg).connect(wind.gain); lfo.start()
    grit = hiss('bandpass', 900, 0.6, 0)
    skid = hiss('bandpass', 1700, 1.2, 0); flow = hiss('bandpass', 1300, 0.4, 0)
    engF = A.createBiquadFilter(); engF.type = 'lowpass'; engF.frequency.value = 240; engG = A.createGain(); engG.gain.value = 0; engF.connect(engG).connect(out)
    eng = [['sawtooth', 1, 0.5], ['square', 0.5, 0.35], ['triangle', 2.01, 0.25]].map(([t, m, v]) => { const o = A.createOscillator(), g = A.createGain(); o.type = t; o.frequency.value = 40 * m; g.gain.value = v; o.connect(g).connect(engF); o.start(); return [o, m] })
    nextBird = A.currentTime + 1
  },
  drive(v, rough, burst, wet = 0, slide = 0) {
    if (!A) return; const t = A.currentTime, f = 34 + v * (burst ? 6.4 : 5.2)
    for (const [o, m] of eng) o.frequency.setTargetAtTime(f * m, t, 0.15)
    engF.frequency.setTargetAtTime(170 + v * 38, t, 0.2); engG.gain.setTargetAtTime(0.075 + v * 0.006, t, 0.2); grit.gain.setTargetAtTime(v * (rough ? 0.016 : 0.008), t, 0.15)
    skid.gain.setTargetAtTime(slide * Math.min(1, v / 7) * 0.10, t, 0.05); flow.gain.setTargetAtTime(wet * Math.min(1.3, v / 6) * 0.22, t, 0.07)
    if (t > nextBird) { nextBird = t + 1.4 + Math.random() * 4; sound.night ? cricket(t) : bird(t) }
  },
  // Music: a quiet layer always, bass and brushes while rolling, bells and strings with the booster.
  music(k) { tune = k; if (A && !coda) play(k) },
  mix(v, burst) { if (!A || !layer || A.currentTime < mixT) return; mixT = A.currentTime + 0.1; const t = A.currentTime, g = (n, x, c) => layer.g[n].gain.setTargetAtTime(x, t, c); g('ride', Math.min(1, Math.max(0, (v - 1.5) / 5)), v > 2 ? 0.7 : 1.4); g('fly', burst ? 1 : 0, burst ? 0.25 : 1.6) },
  // The last piece, played once from the third post box into the village.
  async home() { if (!A) return; const id = coda = { stop() { this.off = true } }; hush(1.2); try { const b = await tape('home_all'); if (id.off) return; const s = A.createBufferSource(), g = A.createGain(); s.buffer = b; g.gain.value = 1; s.connect(g).connect(band); s.start(A.currentTime + 0.15); id.stop = () => { id.off = true; g.gain.setTargetAtTime(0, A.currentTime, 0.4); s.stop(A.currentTime + 2.5) } } catch (e) { console.warn(e) } },
  again() { if (coda) { coda.stop(); coda = null; play(tune) } },
  ready() { if (A) tape('home_all').catch(() => {}) },
  splash(k) { whoosh('bandpass', 900, 2600, 0.5, 0.75, 0.55 * k); whoosh('lowpass', 420, 120, 0.7, 0.35, 0.5 * k) },
  wipe() { whoosh('bandpass', 520, 980, 1.1, 0.42, 0.10) }, muck(k) { whoosh('lowpass', 900, 260, 0.8, 0.07, 0.3 * k) },
  thump(k) { if (!A) return; const t = A.currentTime, o = A.createOscillator(), g = A.createGain(); o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.16); g.gain.setValueAtTime(0.5 * k, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.28); o.connect(g).connect(out); o.start(t); o.stop(t + 0.3); whoosh('bandpass', 2400, 1500, 3, 0.09, 0.22 * k) },
  nice(n) { if (!A) return; const k = 2 ** (Math.min(n - 1, 6) * 2 / 12), t = A.currentTime; [784, 1175].forEach((f, i) => tone(f * k, t + i * 0.07, 0.5, 0.10)) },
  yip(k) { if (A) [[620, 980], [700, 1120]].forEach(([a, b], i) => { const t = A.currentTime + i * 0.17, o = A.createOscillator(), g = A.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(a * k, t); o.frequency.exponentialRampToValueAtTime(b * k, t + 0.05); o.frequency.exponentialRampToValueAtTime(a * 0.8 * k, t + 0.13); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.13, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + 0.15); o.connect(g).connect(out); o.start(t); o.stop(t + 0.16) }) },
  crack(k) { if (!A || k < 0.05) return; k = Math.min(1, k); whoosh('bandpass', 1500, 700, 2.5, 0.12, 0.5 * k); const t = A.currentTime; [310, 205].forEach((f, i) => tone(f * (0.9 + Math.random() * 0.2), t + i * 0.035, 0.12, 0.16 * k)) },
  boost() { whoosh('bandpass', 300, 2100, 0.8, 1.5, 0.34); whoosh('lowpass', 160, 90, 0.7, 0.5, 0.55) },
  chime() { if (A) [523, 659, 784, 1047].forEach((f, i) => tone(f, A.currentTime + i * 0.13, 1.3, 0.11)) },
  toggle() { on = !on; if (A) out.gain.setTargetAtTime(on ? 0.8 : 0, A.currentTime, 0.05); return on },
  pause(p) { if (A) p ? A.suspend() : A.resume() },
  wake() { if (A && A.state !== 'running' && !document.hidden) A.resume?.() }
}
const BARS = { morning: 57.6, dusk: 57, night: 60 }
const tape = n => songs[n] ||= fetch('snd/' + n + '.mp3?v=b2df705f').then(r => { if (!r.ok) throw Error(n); return r.arrayBuffer() }).then(b => A.decodeAudioData(b)).catch(e => { delete songs[n]; throw e })
function hush(sec) { const l = layer; layer = null; song = ''; if (l) { l.all.gain.setTargetAtTime(0, A.currentTime, sec / 3); l.s.forEach(s => s.stop(A.currentTime + sec * 2)) } }
async function play(k) {
  if (song === k) return; hush(1.5); song = k
  try {
    const n = ['base', 'ride', 'fly'], b = await Promise.all(n.map(x => tape(k + '_' + x))); if (song !== k) return
    for (const o in songs) if (!o.startsWith(k) && !o.startsWith('home')) delete songs[o]
    const all = A.createGain(), g = {}, t = A.currentTime + 0.08; all.gain.value = 0; all.gain.setTargetAtTime(1, t, 0.8); all.connect(band)
    // Each file carries a quarter second of itself at both ends; the loop runs between them.
    const s = b.map((q, i) => { const e = A.createBufferSource(), v = g[n[i]] = A.createGain(); v.gain.value = i ? 0 : 1; e.buffer = q; e.loop = true; e.loopStart = 0.25; e.loopEnd = 0.25 + BARS[k]; e.connect(v).connect(all); e.start(t, 0.25); return e })
    layer = { all, g, s }
  } catch (e) { if (song === k) song = ''; console.warn('music', e) }
}
function whoosh(type, f0, f1, q, len, v) { if (!A) return; const t = A.currentTime, s = A.createBufferSource(), F = A.createBiquadFilter(), g = A.createGain(); s.buffer = noiseB; F.type = type; F.Q.value = q; F.frequency.setValueAtTime(f0, t); F.frequency.exponentialRampToValueAtTime(f1, t + len * 0.6); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(F).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + len) }
function tone(f, t, len, v) { const o = A.createOscillator(), g = A.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len) }
function cricket(t) { const f = 4100 + Math.random() * 500, n = 3 + Math.random() * 4 | 0; for (let i = 0; i < n * 3; i++) tone(f, t + i * 0.045 + (i / 3 | 0) * 0.12, 0.04, 0.012); if (Math.random() < 0.22) for (const [d, l] of [[0, 0.3], [0.45, 0.6]]) tone(330, t + 0.6 + d, l, 0.05) }
function bird(t) {
  const n = 2 + Math.random() * 4 | 0, base = 2300 + Math.random() * 1900, P = A.createStereoPanner ? A.createStereoPanner() : A.createGain(); if (P.pan) P.pan.value = Math.random() * 1.6 - 0.8; P.connect(out)
  for (let i = 0; i < n; i++) { const o = A.createOscillator(), g = A.createGain(), s = t + i * 0.16, k = 0.012 + Math.random() * 0.014; o.frequency.setValueAtTime(base, s); o.frequency.exponentialRampToValueAtTime(base * (1.15 + Math.random() * 0.4), s + 0.05); o.frequency.exponentialRampToValueAtTime(base * 0.86, s + 0.12); g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(k, s + 0.02); g.gain.linearRampToValueAtTime(0, s + 0.13); o.connect(g).connect(P); o.start(s); o.stop(s + 0.15) }
}
