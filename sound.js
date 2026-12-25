// All sound is made here with WebAudio: engine, tyres on gravel, wind, birds, a chime.
let A, out, eng, engF, engG, grit, on = true, nextBird = 0
export const sound = {
  start() {
    if (A) { A.resume?.(); return }
    const C = globalThis.AudioContext || globalThis.webkitAudioContext; if (!C) return
    A = new C(); out = A.createGain(); out.gain.value = on ? 0.8 : 0; out.connect(A.destination)
    const b = A.createBuffer(1, A.sampleRate * 3, A.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    const hiss = (type, f, q, v) => { const s = A.createBufferSource(), F = A.createBiquadFilter(), G = A.createGain(); s.buffer = b; s.loop = true; F.type = type; F.frequency.value = f; F.Q.value = q; G.gain.value = v; s.connect(F).connect(G).connect(out); s.start(); return G }
    const wind = hiss('lowpass', 420, 0.3, 0.05), lfo = A.createOscillator(), lg = A.createGain(); lfo.frequency.value = 0.13; lg.gain.value = 0.025; lfo.connect(lg).connect(wind.gain); lfo.start()
    grit = hiss('bandpass', 900, 0.6, 0)
    engF = A.createBiquadFilter(); engF.type = 'lowpass'; engF.frequency.value = 240; engG = A.createGain(); engG.gain.value = 0; engF.connect(engG).connect(out)
    eng = [['sawtooth', 1, 0.5], ['square', 0.5, 0.35], ['triangle', 2.01, 0.25]].map(([t, m, v]) => { const o = A.createOscillator(), g = A.createGain(); o.type = t; o.frequency.value = 40 * m; g.gain.value = v; o.connect(g).connect(engF); o.start(); return [o, m] })
    nextBird = A.currentTime + 1
  },
  drive(v, rough) {
    if (!A) return; const t = A.currentTime, f = 34 + v * 5.2
    for (const [o, m] of eng) o.frequency.setTargetAtTime(f * m, t, 0.15)
    engF.frequency.setTargetAtTime(170 + v * 38, t, 0.2); engG.gain.setTargetAtTime(0.075 + v * 0.006, t, 0.2); grit.gain.setTargetAtTime(v * (rough ? 0.016 : 0.008), t, 0.15)
    if (t > nextBird) { nextBird = t + 1.4 + Math.random() * 4; bird(t) }
  },
  chime() { if (A) [523, 659, 784, 1047].forEach((f, i) => tone(f, A.currentTime + i * 0.13, 1.3, 0.11)) },
  toggle() { on = !on; if (A) out.gain.setTargetAtTime(on ? 0.8 : 0, A.currentTime, 0.05); return on },
  pause(p) { if (A) p ? A.suspend() : A.resume() }
}
function tone(f, t, len, v) { const o = A.createOscillator(), g = A.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len) }
function bird(t) {
  const n = 2 + Math.random() * 4 | 0, base = 2300 + Math.random() * 1900, P = A.createStereoPanner ? A.createStereoPanner() : A.createGain(); if (P.pan) P.pan.value = Math.random() * 1.6 - 0.8; P.connect(out)
  for (let i = 0; i < n; i++) { const o = A.createOscillator(), g = A.createGain(), s = t + i * 0.16, k = 0.012 + Math.random() * 0.014; o.frequency.setValueAtTime(base, s); o.frequency.exponentialRampToValueAtTime(base * (1.15 + Math.random() * 0.4), s + 0.05); o.frequency.exponentialRampToValueAtTime(base * 0.86, s + 0.12); g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(k, s + 0.02); g.gain.linearRampToValueAtTime(0, s + 0.13); o.connect(g).connect(P); o.start(s); o.stop(s + 0.15) }
}
