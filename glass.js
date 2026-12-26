// The windscreen: water that beads and runs, mud that sticks, and two wipers that clear their own fans of it.
import * as T from 'three'
const PV = [-0.50, 0.06], R0 = 0.10, R1 = 0.62, TOP = 1.83, W = 1024, H = 556, SX = 1.44, SY = 0.782
export function screen(room, sound) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'), tex = new T.CanvasTexture(cv); tex.generateMipmaps = false; tex.minFilter = T.LinearFilter
  const u = { k: { value: 1 }, t: { value: 0 }, mud: { value: tex }, wet: { value: new T.Vector2() }, sheet: { value: 0 }, wipe: { value: new T.Vector2(0, 0) }, on: { value: 0 } }
  const mat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: u, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
    vertexShader: 'attribute vec2 g;varying vec2 v,p;void main(){v=uv;p=g;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float k,t,sheet,on;uniform vec2 wet,wipe;uniform sampler2D mud;varying vec2 v,p;
    float h(vec2 q){return fract(sin(dot(q,vec2(12.99,78.23)))*43758.5);}float n(vec2 q){vec2 i=floor(q),f=fract(q);f*=f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    // Is this spot inside a wiper's fan, and has the blade gone over it on this stroke?
    vec2 fan(float px){vec2 q=p-vec2(px,0.);float r=length(q),a=atan(q.y,q.x),f=smoothstep(${R0.toFixed(3)}-.004,${R0.toFixed(3)}+.004,r)*(1.-smoothstep(${R1.toFixed(3)}-.004,${R1.toFixed(3)}+.004,r))*(1.-smoothstep(${TOP.toFixed(3)},${TOP.toFixed(3)}+.02,a));return vec2(f,f*(wipe.y>1.5?1.:wipe.y>.5?1.-smoothstep(wipe.x-.02,wipe.x,a):0.));}
    // Beads of one size. Each shows an upside-down scrap of the forest: bright below, dark above, with a glint.
    void beads(float s,float run,float w,inout vec3 c,inout float al){vec2 q=p*s;float col=floor(q.x);q.y+=t*run*(.25+h(vec2(col,3.)))+h(vec2(col,9.))*7.;vec2 i=floor(q),f=fract(q)-.5;float a=h(i+.7),e=smoothstep(a,a+.12,w*.8);if(e<=0.)return;vec2 o=(vec2(h(i+1.3),h(i+2.9))-.5)*.5;float r=(.11+.20*h(i+4.1))*e;vec2 d=(f-o)/r;d.y*=.86;float l=length(d);if(l>=1.)return;float m=smoothstep(1.,.82,l);float g=smoothstep(.55,-.75,d.y);vec3 b=mix(vec3(.05,.055,.045),vec3(.62,.64,.58),g*g)*k;b*=mix(1.,.35,smoothstep(.62,1.,l)*step(0.,d.y));b+=vec3(1.1)*k*smoothstep(.30,.08,length(d-vec2(-.32,.42)));m*=.72;c=mix(c,b,m);al=mix(al,1.,m);}
    void main(){vec2 e=min(v,1.-v);float rim=1.-smoothstep(.0,.016,min(e.x*1.8,e.y));vec2 fa=fan(${PV[0].toFixed(2)}),fb=fan(${PV[1].toFixed(2)});float fanned=max(fa.x,fb.x),done=max(fa.y,fb.y);
      float d=(1.-fanned)*(.4+.6*n(p*14.))*(.6+.4*n(p*90.))*.10*smoothstep(.45,.75,p.y+abs(p.x)*.45);d+=smoothstep(.10,.0,min(e.x*1.8,e.y))*.07*n(p*36.);float s=smoothstep(.10,.0,abs(v.x+v.y*.35-.93))*.035+smoothstep(.04,.0,abs(v.x+v.y*.35-1.07))*.03;
      vec3 c=vec3(.62,.55,.42)*d*k+vec3(.9,.95,1.)*s*k;float al=d;
      if(on>.5){float w=mix(wet.y,mix(wet.x,wet.x*.12,done),fanned);
        if(w>.01){beads(24.,.0,w*.9,c,al);beads(46.,.0,w,c,al);beads(15.,1.6,w*.62-.08,c,al);}
        if(sheet>.01){float q=n(vec2(p.x*34.+n(p*9.)*3.,p.y*5.+t*5.))*.65+n(vec2(p.x*80.,p.y*11.+t*9.))*.35;float m=smoothstep(.62-sheet*.5,.95-sheet*.25,q)*min(1.,sheet*1.6)*.55*(1.-.8*done);c=mix(c,vec3(.55,.57,.52)*k,m);al=mix(al,1.,m);}
        vec4 M=texture2D(mud,vec2(p.x/${SX}+.5,p.y/${SY}));float m=M.a*(1.-.96*done);vec3 mc=mix(vec3(.060,.034,.017),vec3(.21,.135,.075),M.r)*k;c=mix(c,mc,m);al=mix(al,1.,m);}
      gl_FragColor=vec4(c*(1.-rim),max(rim*.92,al));}`
  })
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-0.71, 1.2, -0.8, 0.71, 1.2, -0.8, 0.66, 1.95, -0.64, -0.66, 1.95, -0.64], 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setAttribute('g', new T.Float32BufferAttribute([-0.71, 0, 0.71, 0, 0.66, 0.767, -0.66, 0.767], 2)); g.setIndex([0, 1, 2, 0, 2, 3])
  const o = new T.Mesh(g, mat); o.renderOrder = 6; o.frustumCulled = false; room.add(o)
  const R = (a, b) => a + Math.random() * (b - a), ax = new T.Vector3(0, -0.2086, 0.978), blades = PV.map(px => { const b = new T.Group(), p = new T.Vector3(px, 1.213, -0.868); b.matrixAutoUpdate = false; room.add(b); return { b, p } }), q1 = new T.Quaternion(), m1 = new T.Matrix4(), one = new T.Vector3(1, 1, 1)
  const turn = a => { for (const { b, p } of blades) { b.matrix.compose(p, q1.setFromAxisAngle(ax, a), one).multiply(m1.makeTranslation(-p.x, -p.y, -p.z)); b.matrixWorldNeedsUpdate = true } }
  // One splat: a ragged blot, a few flecks thrown off it, sometimes a run where it was wet.
  function blot(px, py, r) { const tone = R(30, 215) | 0, col = a => `rgba(${tone},0,0,${a})`; x.fillStyle = col(R(0.72, 0.95)); x.beginPath(); const n = 11, a0 = R(0, 6); for (let i = 0; i <= n; i++) { const a = a0 + i / n * 6.283, e = r * (i % n ? R(0.62, 1.22) : 1), X = px + Math.cos(a) * e, Y = py + Math.sin(a) * e * 0.9; i ? x.quadraticCurveTo(px + Math.cos(a - 0.29) * r * 1.02, py + Math.sin(a - 0.29) * r * 0.95, X, Y) : x.moveTo(X, Y) } x.fill()
    for (let i = 0; i < 5; i++) { const a = R(0, 6.28), e = r * R(1.3, 3), f = r * R(0.08, 0.26); x.beginPath(); x.ellipse(px + Math.cos(a) * e, py + Math.sin(a) * e, f * R(1, 1.9), f, a, 0, 7); x.fill() }
    if (r > 6 && Math.random() < 0.45) { const l = r * R(1.5, 4); const G = x.createLinearGradient(0, py, 0, py + l); G.addColorStop(0, col(0.6)); G.addColorStop(1, col(0)); x.fillStyle = G; x.fillRect(px - r * 0.18, py, r * 0.36, l) } }
  let dirt = 0, any = false, a = 0, stroke = 0, left = 0, wait = 0
  // Drawn upside up: the canvas's top is the top of the glass.
  const clean = f => { x.save(); x.globalCompositeOperation = 'destination-out'; for (const px of PV) { const X = (px / SX + 0.5) * W, s = W / SX; x.fillStyle = `rgba(0,0,0,${f})`; x.beginPath(); x.arc(X, H, R1 * s, 0, -TOP, true); x.arc(X, H, R0 * s, -TOP, 0); x.fill() } x.restore(); tex.needsUpdate = true }
  turn(0)
  return {
    blades: blades.map(e => e.b), get wiping() { return stroke > 0 }, get dirt() { return dirt }, u,
    // k: how hard; many: how many splats.
    muck(k, many) { for (let i = 0; i < many; i++) blot(R(0, W), H * (1 - Math.pow(Math.random(), 0.75)), R(3, 7) + 34 * k * Math.random() ** 2.4); dirt += many * (0.4 + k); any = true; tex.needsUpdate = true; if (dirt > 9 && !left) { left = dirt > 22 ? 3 : 2; wait = 0.55 } },
    water(k) { u.wet.value.x = Math.min(1, u.wet.value.x + k); u.wet.value.y = Math.min(1, u.wet.value.y + k); u.sheet.value = Math.max(u.sheet.value, k > 0.3 ? Math.min(1, k * 1.15) : 0); any = true; if (k > 0.15 && !left) { left = k > 0.5 ? 3 : 2; wait = 0.6 } },
    clear() { x.clearRect(0, 0, W, H); tex.needsUpdate = true; u.wet.value.set(0, 0); u.sheet.value = dirt = a = stroke = left = wait = 0; u.wipe.value.set(0, 0); turn(0); any = false },
    step(dt, lit) {
      u.k.value = lit; u.on.value = any ? 1 : 0; if (!any && !stroke) return
      u.t.value += dt; const w = u.wet.value; w.x = Math.max(0, w.x - dt * 0.05); w.y = Math.max(0, w.y - dt * 0.035); u.sheet.value = Math.max(0, u.sheet.value - dt * 1.5)
      if (!stroke && left && (wait -= dt) <= 0) { stroke = 0.0001; sound.wipe?.() }
      if (stroke) { const was = stroke; stroke += dt / 1.05; const e = stroke < 0.5 ? stroke * 2 : 2 - stroke * 2, s = Math.max(0, Math.min(1, e)); a = TOP * (0.5 - 0.5 * Math.cos(Math.PI * s)); u.wipe.value.set(a, stroke < 0.5 ? 1 : 2)
        if (was < 0.5 && stroke >= 0.5) { sound.wipe?.(); clean(0.95); w.x *= 0.12; dirt = 0 }
        if (stroke >= 1) { stroke = 0; a = 0; u.wipe.value.set(0, 0); left--; wait = 0.12 } turn(a) }
    }
  }
}
