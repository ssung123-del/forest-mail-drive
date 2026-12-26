// How the picture is finished: tone mapping, the soft live shadow and ambient occlusion, each with its own switch and strength.
import * as T from 'three'
// The starting values. Everything here can also be changed while playing, on the panel (key L, or ?look in the address).
export const LOOK = {
  tone: { on: true, exposure: 1.22, strength: 1 },
  shadow: { on: true, strength: 1, soft: 5.5, bias: 0.0007, normalBias: 0.03 },
  ao: { on: true, strength: 0.85, radius: 0.55, only: false },
  view: { on: true, wide: 66, eye: 1.64, turn: 1 },
  drive: { on: true, weight: 1 }
}
const SIZE = 1024, TAPS = { big: 14, small: 8 }, AO_TAPS = { big: 12, small: 7 }

export const TONE = `uniform float uExp,uTone,uAOk;uniform bool uAOonly;uniform highp sampler2D uDepth;uniform sampler2D uAO;uniform vec2 uNF;
  // ACES Filmic (RRT and ODT fit by Stephen Hill), on linear HDR colour
  vec3 aces(vec3 c){const mat3 I=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),O=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);
    c=I*(c/.6);c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);return clamp(O*c,0.,1.);}
  vec3 tone(vec3 c){c*=.92*uExp;return mix(clamp(c,0.,1.),aces(c),uTone);}
  float zOf(float d){return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));}
  // The half-size occlusion is brought up again only from neighbours at the same depth, so it never leaks around an outline.
  float occ(vec2 v){vec2 s=vec2(textureSize(uAO,0)),q=v*s-.5,f=fract(q);ivec2 b=ivec2(floor(q)),m=ivec2(s)-1;float z=zOf(textureLod(uDepth,v,0.).r),w=1e-4,a=1e-4;
    for(int i=0;i<4;i++){ivec2 o=ivec2(i&1,i>>1);vec2 t=texelFetch(uAO,clamp(b+o,ivec2(0),m),0).rg;float k=(o.x==1?f.x:1.-f.x)*(o.y==1?f.y:1.-f.y)/(1e-3+abs(t.g-z)/z);a+=t.r*k;w+=k;}return a/w;}`
const FULL = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}'

// A wider, smoother PCF kernel than the library's five taps. Must run before any material is compiled.
export function softShadows(big) {
  const k = 'shadowmap_pars_fragment', n = big ? TAPS.big : TAPS.small, s = T.ShaderChunk[k], q = s.replace(/shadow = \(\s*texture\( shadowMap, vec3\( shadowCoord\.xy \+ vogelDiskSample\( 0, 5, phi \)[\s\S]*?\) \* 0\.2;/, `shadow = 0.0;\nfor ( int i = 0; i < ${n}; i ++ ) shadow += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( i, ${n}, phi ) * radius, shadowCoord.z ) );\nshadow /= ${n}.0;`)
  if (q === s) console.warn('look: soft shadow kernel not found, using the library one'); else T.ShaderChunk[k] = q
}

export function look({ R, rt, post, sun, cam, big }) {
  rt.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType)
  const half = () => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, format: T.RGFormat, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false }), A = half(), B = half()
  const P = { uDepth: { value: rt.depthTexture }, uNF: { value: new T.Vector2(cam.near, cam.far) } }, U = Object.assign(post.material.uniforms, P, { uExp: { value: 1 }, uTone: { value: 1 }, uAOk: { value: 0 }, uAOonly: { value: false }, uAO: { value: A.texture } })
  const N = big ? AO_TAPS.big : AO_TAPS.small, mat = (uniforms, fragmentShader) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms, vertexShader: FULL, fragmentShader })
  const ssao = mat({ ...P, uF: { value: new T.Vector2() }, uR: { value: 0.5 } }, `varying vec2 v;uniform highp sampler2D uDepth;uniform vec2 uNF,uF;uniform float uR;
    float z(ivec2 p){return uNF.x*uNF.y/(uNF.y-texelFetch(uDepth,p,0).r*(uNF.y-uNF.x));}
    void main(){ivec2 S=textureSize(uDepth,0),M=S-1,p=min(ivec2(v*vec2(S)),M);float d=z(p);if(d>46.){gl_FragColor=vec4(1.,d,0.,1.);return;}
      #define AT(q,e) (vec3((((vec2(q)+.5)/vec2(S))*2.-1.)*uF,-1.)*(e))
      vec3 c=AT(p,d);ivec2 X=ivec2(1,0),Y=ivec2(0,1);float l=z(max(p-X,0)),r=z(min(p+X,M)),b=z(max(p-Y,0)),t=z(min(p+Y,M));
      // The surface direction, taken from whichever side does not cross an edge
      vec3 dx=abs(r-d)<abs(l-d)?AT(p+X,r)-c:c-AT(p-X,l),dy=abs(t-d)<abs(b-d)?AT(p+Y,t)-c:c-AT(p-Y,b),n=normalize(cross(dx,dy));
      float rad=min(uR/(d*uF.y)*.5*float(S.y),.11*float(S.y));if(rad<1.5){gl_FragColor=vec4(1.,d,0.,1.);return;}
      float ph=6.28318*fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))),s=0.;
      for(int i=0;i<${N};i++){float f=(float(i)+.5)/${N}.,a=float(i)*2.399963+ph;ivec2 q=clamp(p+ivec2(vec2(cos(a),sin(a))*sqrt(f)*rad),ivec2(0),M);vec3 e=AT(q,z(q))-c;float g=dot(e,e),h=max(1.-g/(uR*uR),0.);s+=h*h*max(dot(e,n)-.018-.0025*d,0.)/sqrt(g+.0004);}
      float o=1.-min(s*4.6/${N}.,1.);gl_FragColor=vec4(mix(o,1.,smoothstep(20.,44.,d)),d,0.,1.);}`)
  const blur = mat({ t: { value: null }, dir: { value: new T.Vector2() } }, `varying vec2 v;uniform sampler2D t;uniform vec2 dir;void main(){ivec2 p=ivec2(gl_FragCoord.xy),m=textureSize(t,0)-1;vec2 c=texelFetch(t,p,0).rg;float s=c.r,w=1.;
    for(int i=-3;i<4;i++)if(i!=0){vec2 q=texelFetch(t,clamp(p+ivec2(dir)*i,ivec2(0),m),0).rg;float k=exp(-float(i*i)*.12)*max(0.,1.-abs(q.g-c.g)/(.03*c.g+.02));s+=q.r*k;w+=k;}gl_FragColor=vec4(s/w,c.g,0.,1.);}`)
  const quad = new T.Mesh(post.geometry, ssao); quad.frustumCulled = false
  sun.shadow.mapSize.setScalar(SIZE)
  const L = structuredClone(LOOK), pass = (m, to) => { quad.material = m; R.setRenderTarget(to); R.render(quad, cam) }
  const api = {
    L,
    apply() {
      U.uExp.value = L.tone.exposure; U.uNF.value.set(cam.near, cam.far); api.changed?.(); U.uTone.value = L.tone.on ? L.tone.strength : 0; U.uAOk.value = L.ao.on ? L.ao.strength : 0; U.uAOonly.value = L.ao.on && L.ao.only; ssao.uniforms.uR.value = L.ao.radius
      const s = sun.shadow; s.intensity = L.shadow.on ? L.shadow.strength : 0; s.autoUpdate = L.shadow.on; if (L.shadow.on) s.needsUpdate = true; s.radius = L.shadow.soft; s.bias = -L.shadow.bias; s.normalBias = L.shadow.normalBias
    },
    size() { const w = Math.max(1, rt.width >> 1), h = Math.max(1, rt.height >> 1); A.setSize(w, h); B.setSize(w, h) },
    // Runs between the scene and the finishing pass
    occlusion() { if (!U.uAOk.value) return; const e = Math.tan(cam.fov * Math.PI / 360); ssao.uniforms.uF.value.set(e * cam.aspect, e); pass(ssao, A); blur.uniforms.t.value = A.texture; blur.uniforms.dir.value.set(1, 0); pass(blur, B); blur.uniforms.t.value = B.texture; blur.uniforms.dir.value.set(0, 1); pass(blur, A) },
    // Called when a phone cannot keep up: occlusion goes first, and comes back if that did not help.
    save(off) { if (this.touched) return false; L.ao.on = !off; api.refresh?.(); api.apply(); return true }, touched: false,
    panel
  }
  let box
  function panel(show = !box || box.hidden) {
    if (!box) {
      const ROWS = [['tone', '톤매핑 (ACES)', [['exposure', '노출', 0.3, 2.5, 0.01], ['strength', '강도', 0, 1, 0.01]]], ['shadow', '부드러운 그림자', [['strength', '강도', 0, 1, 0.01], ['soft', '부드러움', 0, 14, 0.1], ['bias', '바이어스', 0, 0.004, 0.0001], ['normalBias', '노멀 바이어스', 0, 0.12, 0.002]]], ['ao', '구석 그늘 (AO)', [['strength', '강도', 0, 1.5, 0.01], ['radius', '넓이', 0.1, 1.5, 0.01]]], ['view', '운전석 흔들림', [['wide', '시야 넓이', 55, 90, 1], ['eye', '눈높이', 1.5, 1.8, 0.01], ['turn', '고개 돌림', 0, 1.6, 0.05]]], ['drive', '핸들 주행감', [['weight', '핸들 무게', 0.5, 1.8, 0.05]]]]
      box = document.createElement('div'); box.id = 'look'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', '그림 조절판')
      const st = document.createElement('style'); st.textContent = '#look{position:fixed;left:12px;top:12px;z-index:50;width:270px;max-width:calc(100vw - 24px);max-height:calc(100vh - 24px);overflow:auto;box-sizing:border-box;padding:12px 14px;border-radius:12px;background:#1d1a14e8;color:#fff3d6;font:14px/1.5 "Gowun Dodum",sans-serif;pointer-events:auto;touch-action:pan-y}#look[hidden]{display:none}#look fieldset{border:0;border-top:1px solid #fff3d633;margin:0;padding:8px 0}#look label{display:grid;grid-template-columns:92px 1fr 46px;gap:8px;align-items:center;min-height:28px}#look label.on{grid-template-columns:20px 1fr;font-size:15px}#look input{accent-color:#e0a63c;margin:0;min-width:0}#look output{text-align:right;font-variant-numeric:tabular-nums}#look .b{display:flex;gap:8px;padding-top:8px;border-top:1px solid #fff3d633}#look button{flex:1;min-height:36px;border:0;border-radius:8px;background:#fff3d622;color:inherit;font:inherit;cursor:pointer}'; document.head.append(st)
      const fill = () => { box.innerHTML = ROWS.map(([g, name, rs]) => `<fieldset><label class="on"><input type="checkbox" data-g="${g}" data-k="on" ${L[g].on ? 'checked' : ''}>${name}</label>${rs.map(([k, n, a, b, s]) => `<label>${n}<input type="range" data-g="${g}" data-k="${k}" min="${a}" max="${b}" step="${s}" value="${L[g][k]}"><output>${+L[g][k].toFixed(4)}</output></label>`).join('')}${g === 'ao' ? `<label class="on"><input type="checkbox" data-g="ao" data-k="only" ${L.ao.only ? 'checked' : ''}>그늘만 보기</label>` : ''}</fieldset>`).join('') + '<div class="b"><button data-b="reset">처음 값</button><button data-b="close">닫기</button></div>' }
      box.oninput = e => { const { g, k } = e.target.dataset; if (!g) return; api.touched = true; L[g][k] = e.target.type === 'checkbox' ? e.target.checked : +e.target.value; const o = e.target.parentNode.querySelector('output'); if (o) o.textContent = +L[g][k].toFixed(4); api.apply() }
      box.onclick = e => { const b = e.target.dataset.b; if (b === 'close') { box.hidden = true; document.activeElement?.blur() } if (b === 'reset') { for (const g in LOOK) Object.assign(L[g], LOOK[g]); fill(); api.apply() } }
      box.addEventListener('keydown', e => { if (e.code !== 'KeyL') e.stopPropagation() }); fill(); document.body.append(box)
      api.refresh = fill
    }
    box.hidden = !show
  }
  addEventListener('keydown', e => { if (e.code === 'KeyL' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) panel() }); if (new URLSearchParams(location.search).has('look')) panel(true)
  api.apply(); return api
}
