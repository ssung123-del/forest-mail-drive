// What stays between visits, in this browser only: records, letters received, and the best run of the day as a ghost.
import * as T from 'three'
import { geo, U, roadX, height, clamp } from './world.js?v=b2df705f'
const ram = {}
export const mem = { get(k, d) { try { const v = localStorage.getItem('forest-' + k); if (v !== null) return JSON.parse(v) } catch {} return ram[k] ?? d }, set(k, v) { ram[k] = v; try { localStorage.setItem('forest-' + k, JSON.stringify(v)) } catch {} } }

// [from, letter]
export const LETTERS = [
  ['언덕 위 빵집', '첫 빵이 나왔어요. 오늘도 당신 몫을 하나 남겨 두었습니다.'],
  ['숲속 학교', '느리게 읽는 아이가 오늘 한 쪽을 끝까지 읽었어요. 모두 박수를 쳤답니다.'],
  ['개울가 할머니', '무릎은 좀 어떠냐고 물어 줘서 고마워요. 그 말에 하루가 가벼웠어요.'],
  ['부엉이 시계방', '멈춘 시계도 하루에 두 번은 맞아요. 쉬어 가도 괜찮습니다.'],
  ['산지기', '어젯밤 바람에 쓰러진 나무 옆에서 새싹을 보았습니다.'],
  ['건너편 이웃', '불 켜진 창을 보면 마음이 놓여요. 거기 있어 줘서 고마워요.'],
  ['도토리 가게', '외상값은 천천히 주셔도 됩니다. 웃는 얼굴로 이미 절반은 받았어요.'],
  ['먼 바다 등대', '배가 보이지 않는 날에도 불은 켭니다. 누군가는 보고 있을 테니까요.'],
  ['막내가 형에게', '형이 준 장화가 이제 딱 맞아. 나도 개울을 건널 수 있어.'],
  ['목수 아저씨', '삐걱대던 의자를 고쳤습니다. 아직 오래 앉을 수 있어요.'],
  ['오솔길 약방', '약은 하루 세 번, 하늘은 하루 한 번 꼭 올려다보세요.'],
  ['편지 쓰는 소녀', '답장이 늦어도 기다릴게요. 기다리는 동안도 좋았거든요.'],
  ['버섯 농부', '비 온 뒤라 길이 질어요. 대신 버섯은 아주 잘 자랐습니다.'],
  ['기차역 역장', '막차를 놓친 분께 차를 끓여 드렸어요. 첫차까지 이야기가 참 길었지요.'],
  ['언니가 동생에게', '네가 울던 날 옆에 있어 주지 못했지. 이번 주말에 갈게.'],
  ['꿀벌 치는 분', '꽃이 늦은 해에는 꿀이 더 진하답니다.'],
  ['산 너머 친구', '네가 보낸 씨앗에서 꽃이 피었어. 이름은 네가 지어 줘.'],
  ['우물집 부부', '사십 년째 같은 길을 걷는데, 어제는 처음 보는 꽃을 만났어요.'],
  ['겨울 준비하는 다람쥐', '어디 묻었는지 잊은 도토리가 나무가 되었대요. 잊어도 괜찮은 일이 있네요.'],
  ['숲속 도서관', '빌려 가신 책은 다 읽고 주세요. 마지막 장이 제일 따뜻합니다.'],
  ['새로 이사 온 가족', '문 앞에 두고 가신 장작 덕분에 첫 밤이 춥지 않았습니다.'],
  ['나루터 뱃사공', '물살이 센 날은 돌아가면 됩니다. 돌아가는 길에도 끝은 있어요.'],
  ['등 굽은 정원사', '심은 사람이 못 보는 꽃도 있지요. 그래도 심는 날은 즐겁습니다.'],
  ['합창단 아이들', '한 명이 음을 놓치면 옆 친구가 더 크게 불러 줘요.'],
  ['병원에서 온 편지', '창밖에 빨간 우편차가 지나가면 좋은 날이에요. 내일도 지나가 주세요.'],
  ['구두 고치는 집', '밑창이 많이 닳았네요. 참 부지런히 사랑하러 다니셨군요.'],
  ['할아버지가 손주에게', '넘어진 자리를 부끄러워 마라. 거기서 네잎클로버를 찾은 적이 있단다.'],
  ['등산객', '길을 잃었을 때 누군가 묶어 둔 리본을 보았습니다. 저도 하나 묶고 왔어요.'],
  ['별 보는 천문대', '가장 어두운 밤에 별이 제일 많이 보였다고 적어 둡니다.'],
  ['받는 사람: 우체부님', '늘 전해 주기만 하셨지요. 이 편지는 당신 것입니다. 고맙습니다.']
]
export const got = () => mem.get('letters', [])
// A letter not read before, if any are left. The one for the driver comes last of all.
export function draw(not = []) {
  const have = got(), left = LETTERS.map((_, i) => i).filter(i => !have.includes(i) && !not.includes(i)), pool = left.length > 1 ? left.filter(i => i < LETTERS.length - 1) : left
  const all = LETTERS.map((_, i) => i).filter(i => !not.includes(i)), from = pool.length ? pool : all, i = from[Math.random() * from.length | 0], fresh = !have.includes(i); if (fresh) mem.set('letters', [...have, i]); return { i, fresh, from: LETTERS[i][0], text: LETTERS[i][1] }
}

// Ten notes a second: place, height and lean, packed into 16 bits each.
const K = 6, HZ = 10, Q = [900, 45, 2000, 5000, 8000, 8000]
export function ghost(scene, M) {
  const mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 0 }, uFog: U.uFog }, vertexShader: 'varying vec3 n,e;void main(){vec4 w=modelMatrix*vec4(position,1.);n=mat3(modelMatrix)*normal;e=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: 'uniform float k;varying vec3 n,e;void main(){float d=length(e),r=1.-abs(dot(normalize(n),e/d));float a=(.16+.75*r*r)*k*exp(-pow(d*.013,2.));gl_FragColor=vec4(vec3(.62,.86,1.05)*(.75+.7*r),a);}' })
  // Laid down first without colour, so only the near side of the bus shows.
  const mask = new T.ShaderMaterial({ colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2, vertexShader: 'void main(){vec4 w=modelMatrix*vec4(position,1.);gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: 'void main(){gl_FragColor=vec4(0.);}' })
  mask.transparent = true; const g = new T.Group(), add = (q, x = 0, y = 0, z = 0) => { for (const [m, o] of [[mask, 7], [mat, 8]]) { const b = new T.Mesh(q, m); b.position.set(x, y, z); b.renderOrder = o; g.add(b) } }
  add(geo(M.bus)); const w = geo(M.wheel); for (const x of [-0.8, 0.8]) for (const z of [-1.13, 1.13]) add(w, x, 0.405, z); g.visible = false; scene.add(g)
  let run = [], best = null, near = 0
  const at = (t, o) => { const n = best.p.length / K, f = clamp(t * HZ, 0, n - 1.001), i = f | 0, u = f - i; for (let j = 0; j < K; j++) o[j] = (best.p[i * K + j] * (1 - u) + best.p[i * K + K + j] * u) / Q[j]; return t * HZ < n - 1 }, o = []
  return {
    get on() { return !!best }, group: g,
    load(day) { const s = mem.get('ghost'); best = null; if (s?.day === day) try { best = { ...s, p: new Int16Array(Uint8Array.from(atob(s.p), c => c.charCodeAt(0)).buffer) } } catch {} },
    reset() { run = []; near = 0; g.visible = false },
    // How far ahead (+) or behind (-) the last best this moment is, at post box i.
    split(i, t) { return best?.s?.[i] ? best.s[i] - t : null },
    save(day, time, splits) { if (best && best.t <= time) return; const p = new Int16Array(run), b = new Uint8Array(p.buffer); let s = ''; for (let i = 0; i < b.length; i += 4096) s += String.fromCharCode(...b.subarray(i, i + 4096)); mem.set('ghost', { day, t: time, s: splits, p: btoa(s) }); best = { t: time, s: splits, p } },
    step(S, dt, on) {
      if (on) while (run.length / K <= S.time * HZ) [S.x, S.z, S.Y, Math.atan2(Math.sin(S.a), Math.cos(S.a)), S.P, S.R].forEach((v, j) => run.push(Math.round(clamp(v * Q[j], -32767, 32767))))
      if (!best || S.mode === 'title' || S.mode === 'home') { g.visible = false; return }
      const go = at(S.time, o); g.position.set(o[0], o[2], o[1]); g.rotation.set(o[4], -o[3], -o[5], 'YXZ')
      // Clear while it leads, all but gone when it would sit on top of the bus or in front of the camera.
      const ahead = S.z - o[1], d = Math.hypot(S.x - o[0], ahead), want = go && ahead > -3 ? clamp((d - 1.6) / 3.2, 0.06, 1) * (ahead < 0 ? 0.35 : 1) : 0; near += (want - near) * (1 - Math.exp(-dt * 5)); mat.uniforms.k.value = near; g.visible = near > 0.02 && ahead < 95
    }
  }
}
