// Things that fly, flow and get left behind: dust, splashes, brooks and wheel tracks.
import * as T from 'three'
import { U, MIST, ROAD, LM, STREAMS, puddles, inPuddle, roadX, streamZ, level, height } from './world.js?v=45aee800'
export const PX = { value: 800 }
class Pool {
  constructor(scene, n, hard) {
    this.n = n; this.i = 0; this.p = new Float32Array(n * 3); this.c = new Float32Array(n * 4); this.s = new Float32Array(n * 2); this.o = Array.from({ length: n }, () => ({ t: 1, l: 1 }))
    const g = this.g = new T.BufferGeometry(); for (const [k, a, w] of [['position', this.p, 3], ['c', this.c, 4], ['s', this.s, 2]]) g.setAttribute(k, new T.BufferAttribute(a, w).setUsage(T.DynamicDrawUsage))
    const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, uPx: PX },
      vertexShader: `attribute vec4 c;attribute vec2 s;uniform float uPx;uniform vec3 uAmb;uniform sampler2D uLM;varying vec4 k;varying float r;${ROAD}${LM}
        void main(){vec4 m=viewMatrix*vec4(position,1.);float L=lm(rc(position.xz)).g;k=vec4(c.rgb*(.42+${hard ? '1.1' : '.95'}*L)*mix(uAmb,vec3(1.),step(1.5,c.r)),c.a);r=s.y;gl_PointSize=clamp(s.x*uPx/-m.z,${hard ? '1.6' : '1.'},420.);gl_Position=projectionMatrix*m;if(c.a<=0.)gl_Position=vec4(2.,2.,2.,1.);}`,
      fragmentShader: hard ? 'varying vec4 k;varying float r;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;gl_FragColor=vec4(k.rgb*(1.25-.6*d),k.a*(1.-d*d*.6));}'
        : 'uniform sampler2D uDap;varying vec4 k;varying float r;void main(){vec2 q=gl_PointCoord-.5;float d=length(q)*2.,a=r*6.28,n=texture2D(uDap,mat2(cos(a),-sin(a),sin(a),cos(a))*q*.55+r*7.).r;float s=smoothstep(1.,.15,d+(.5-n)*.55);gl_FragColor=vec4(k.rgb*(.85+.3*n),s*k.a);}' }))
    m.frustumCulled = false; m.renderOrder = 6; scene.add(m)
  }
  add(x, y, z, vx, vy, vz, life, s0, s1, col, a, grav, drag) { const i = this.i++ % this.n; Object.assign(this.o[i], { t: 0, l: life, vx, vy, vz, s0, s1, a, grav, drag }); this.p.set([x, y, z], i * 3); this.c.set([...col, a], i * 4); this.s.set([s0, Math.random()], i * 2) }
  step(dt) {
    for (let i = 0; i < this.n; i++) { const o = this.o[i]; if (o.t >= 1) continue; o.t += dt / o.l; if (o.t >= 1) { this.c[i * 4 + 3] = 0; continue }
      const k = Math.exp(-o.drag * dt); o.vx *= k; o.vz *= k; o.vy = o.vy * k - o.grav * dt; this.p[i * 3] += o.vx * dt; this.p[i * 3 + 1] += o.vy * dt; this.p[i * 3 + 2] += o.vz * dt
      this.s[i * 2] = o.s0 + (o.s1 - o.s0) * Math.sqrt(o.t); this.c[i * 4 + 3] = o.a * Math.min(1, o.t * 10) * (1 - o.t) ** (o.grav > 4 ? 0.4 : 1.3) }
    for (const k in this.g.attributes) this.g.attributes[k].needsUpdate = true
  }
}
const N = 130
export function effects(scene, X) {
  const soft = new Pool(scene, 320), hard = new Pool(scene, 560, true), R = (a, b) => a + Math.random() * (b - a)
  // Brooks
  const wm = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, nm: { value: X.turf_n } },
    vertexShader: 'attribute float d;varying float vD;varying vec3 vWP;void main(){vD=d;vWP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D nm,uDap,uLM;uniform float uT,uSeat;uniform vec4 uWake;uniform vec3 uAmb,uTint;varying float vD;varying vec3 vWP;${MIST}${ROAD}${LM}
      void main(){vec2 p=vWP.xz;vec2 a=texture2D(nm,p*.23+uT*vec2(.055,.012)).xy*2.-1.,b=texture2D(nm,p*.61+uT*vec2(.13,-.03)).xy*2.-1.;vec2 n=a*.8+b*.6;float fo=texture2D(uDap,p*.42+n*.05-uT*vec2(.05,.0)).r;
        vec2 w=p-uWake.xy;float d=length(w),ring=sin(d*6.5-uT*13.)*exp(-d*.55)*uWake.z;n+=w/max(d,.1)*ring*1.5;
        float dep=vD-.02*fo;if(dep<0.)discard;
        vec3 V=normalize(cameraPosition-vWP),N=normalize(vec3(n.x*.30,1.,n.y*.30)),L=lm(rc(p)),Rr=reflect(-V,N);Rr.y=abs(Rr.y);
        float F=.03+.97*pow(1.-max(dot(N,V),0.),4.);float tr=texture2D(uDap,vec2(atan(Rr.x,Rr.z)*1.1,.31)).r;
        vec3 re=mist(Rr)*mix(.22,.95,smoothstep(.15,.65,tr));vec3 body=mix(vec3(.21,.145,.075),vec3(.055,.062,.034),smoothstep(0.,.34,dep))*(.45*L.b+1.35*L.g)*uAmb;
        float sp=pow(max(dot(N,normalize(uSun+V)),0.),240.)*22.*L.g;
        float foam=smoothstep(.10,.0,dep)*smoothstep(.42,.75,fo)*.55+smoothstep(1.,.2,d*.42)*uWake.z*smoothstep(.25,.7,fo)*.8;
        vec3 c=mix(body,re,F)+vec3(1.,.86,.6)*uTint*sp+vec3(.75,.74,.66)*uAmb*foam*(.4+.8*L.g);float al=clamp(mix(smoothstep(0.,.05,dep)*mix(.42,.80,smoothstep(.05,.36,dep)),1.,F)+sp+foam,0.,1.);
        c=mix(c,c/(1.+max(c.r,max(c.g,c.b))*.75),uSeat);vec3 e=vWP-cameraPosition;float q=length(e),f=1.-exp(-pow(q*uFogK,2.1));gl_FragColor=vec4(mix(c,mist(e/q),f),al);}` })
  for (const s of STREAMS) {
    const P = [], D = [], I = [], x0 = roadX(-s), M = 14, K = 100
    for (let i = 0; i <= K; i++) for (let j = 0; j <= M; j++) { const u = -40 + i * 0.8, x = x0 + u, z = streamZ(u, s) + (j / M - 0.5) * 9.5, y = level(u, s); P.push(x, y, z); D.push(y - height(x, z)); if (i < K && j < M) { const a = i * (M + 1) + j; I.push(a, a + 1, a + M + 1, a + 1, a + M + 2, a + M + 1) } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('d', new T.Float32BufferAttribute(D, 1)); g.setIndex(I); wm.side = T.DoubleSide; const m = new T.Mesh(g, wm); m.renderOrder = 4; scene.add(m)
  }
  for (const p of puddles()) { const P = [], D = [], I = [], K = 24; for (let i = 0; i <= K; i++) for (let j = 0; j <= K; j++) { const x = p.x + (i / K - 0.5) * 6, z = p.z + (j / K - 0.5) * 7, e = inPuddle(p, x, z); P.push(x, p.y, z); D.push((p.y - height(x, z)) * e - 0.02 * (1 - e)); if (i < K && j < K) { const a = i * (K + 1) + j; I.push(a, a + 1, a + K + 1, a + 1, a + K + 2, a + K + 1) } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('d', new T.Float32BufferAttribute(D, 1)); g.setIndex(I); const m = new T.Mesh(g, wm); m.renderOrder = 4; scene.add(m) }
  // Two ribbons of tyre marks behind the back wheels
  const tp = new Float32Array(N * 4 * 3), ta = new Float32Array(N * 4 * 3), tg = new T.BufferGeometry(), ti = []
  for (let w = 0; w < 2; w++) for (let i = 0; i < N - 1; i++) { const a = (w * N + i) * 2; ti.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) }
  tg.setAttribute('position', new T.BufferAttribute(tp, 3).setUsage(T.DynamicDrawUsage)); tg.setAttribute('a', new T.BufferAttribute(ta, 3).setUsage(T.DynamicDrawUsage)); tg.setIndex(ti)
  const tm = new T.Mesh(tg, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, vertexShader: 'attribute vec3 a;varying vec3 v;void main(){v=a;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 v;void main(){float e=smoothstep(1.,.75,abs(v.x)),t=.55+.45*smoothstep(-.2,.3,sin(v.y*42.+abs(v.x)*3.));gl_FragColor=vec4(.055,.032,.018,e*t*v.z);}' })); tm.frustumCulled = false; tm.renderOrder = 3; scene.add(tm)
  let run = 0, far = 0; const list = [[], []]
  return {
    dust(x, y, z, vx, vz, k, up = 0.8) { soft.add(x, y, z, vx + R(-0.5, 0.5), R(0.3, 1) * up, vz + R(-0.5, 0.5), R(0.9, 1.9), R(0.25, 0.5), R(1.5, 2.7) * (0.6 + 0.5 * k), [0.72, 0.53, 0.35], 0.42 * k, -0.12, 1.6) },
    smoke(x, y, z, vx, vz) { soft.add(x, y, z, vx, R(0.2, 0.7), vz, R(0.5, 0.9), 0.12, R(0.6, 1.1), [0.75, 0.74, 0.70], 0.22, -0.4, 2.2) },
    fire(x, y, z, vx, vz) { soft.add(x, y, z, vx + R(-0.4, 0.4), R(0, 0.4), vz + R(-0.4, 0.4), R(0.10, 0.2), 0.34, 0.08, [3.2, R(1, 1.7), 0.25], 0.9, 0, 1) },
    clod(x, y, z, vx, vz, k) { hard.add(x, y, z, vx + R(-0.8, 0.8), R(1, 3.2) * k, vz + R(-0.8, 0.8), R(0.5, 0.9), R(0.03, 0.09), 0.04, [0.22, 0.14, 0.08], 1, 9.8, 0.2) },
    splash(x, y, z, vx, vy, vz, big) { hard.add(x, y, z, vx, vy, vz, R(0.45, 0.95), R(0.035, 0.10) * (big ? 1.3 : 1), 0.03, [0.86, 0.88, 0.82], 0.85, 9.8, 0.5) },
    spray(x, y, z, vx, vy, vz, k) { soft.add(x, y, z, vx, vy, vz, R(0.4, 0.85), 0.25, R(0.9, 1.8), [0.86, 0.88, 0.84], 0.34 * k, 4.5, 1.8) },
    // marks: [[x,z,alpha],[x,z,alpha]] for the two back wheels, a = heading
    track(marks, a, moved) {
      far += moved; if (far < 0.3) return; run += far; far = 0
      marks.forEach((m, w) => { const L = list[w]; L.unshift([m[0], m[1], m[2], a, run]); if (L.length > N) L.pop()
        for (let i = 0; i < N; i++) { const q = L[Math.min(i, L.length - 1)], c = Math.cos(q[3]) * 0.11, s = Math.sin(q[3]) * 0.11, o = (w * N + i) * 6, f = q[2] * (1 - i / N) * Math.min(1, i / 2); for (const e of [-1, 1]) { const x = q[0] + c * e, z = q[1] + s * e, j = o + (e > 0 ? 3 : 0); if (!q[5]) q[5] = {}; tp[j] = x; tp[j + 1] = q[5][e] ??= height(x, z) + 0.022; tp[j + 2] = z; ta[j] = e; ta[j + 1] = q[4]; ta[j + 2] = f } } })
      tg.attributes.position.needsUpdate = tg.attributes.a.needsUpdate = true
    },
    clear() { list[0].length = list[1].length = 0; ta.fill(0); tp.fill(0); tg.attributes.a.needsUpdate = true; for (const p of [soft, hard]) { p.c.fill(0); p.o.forEach(o => o.t = 1) } },
    step(dt) { soft.step(dt); hard.step(dt) }
  }
}
