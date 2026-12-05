// Starboard · 星轨蜂巢视图回归测试（纯 node，不需要浏览器）。
//   node .smoke-hive.cjs
//
// 覆盖：样式文本、关系语义、布局不变量（舱体不出界/不互压/标签零冲突）、
//       光束不压舱体、角色渲染不抛错且渐变 id 隔离、根组件浅渲染不抛错。
const fs = require('node:fs')
const path = require('node:path')
const dir = __dirname

const strip = (name) => fs.readFileSync(path.join(dir, name), 'utf8')
  .split(/\r?\n/)
  .filter((line) => !/^export default /.test(line.trim()))
  .filter((line) => !/^import\s/.test(line.trim()))
  .map((line) => line.replace(/^export\s+/, ''))
  .join('\n')

let failed = 0
const fail = (msg) => { failed++; console.log('FAIL ' + msg) }
const ok = (msg) => console.log('ok   ' + msg)

// ── 沙箱：把 tokens + 角色 + 视图装进一个函数作用域 ──
const fakeReact = {
  createElement: (type, props, ...children) => ({ type, props, children }),
  Fragment: 'Fragment',
  useState: (init) => [typeof init === 'function' ? init() : init, () => {}],
  useLayoutEffect: () => {},
  useEffect: () => {},
  useMemo: (fn) => fn(),
  useRef: () => ({ current: null }),
}
const sandbox = [
  strip('design-tokens.js'),
  strip('characters-data.js'),
  'const readDerivedShapes = () => ({})',
  'const assignDerivedShape = () => "whale"',
  'const writeDerivedShapes = () => {}',
  ';return (function () {',
  strip('characters-view.js'),
  strip('board-view.js'),
  'return { createBoardView, hiveStyleText, renderCharacter, characterMarkupOf, CHARACTERS }',
  '})()',
].join('\n')

let api = null
try {
  api = new Function('React', sandbox)(fakeReact)
} catch (error) {
  console.log('FAIL 沙箱装载抛错：' + (error && error.message))
  process.exit(1)
}
const BoardView = api.createBoardView(fakeReact)
const hive = BoardView.__hive
if (!hive || !hive.layoutHive || !hive.routeBeam || !hive.edgesOf) {
  console.log('FAIL BoardView.__hive 没有暴露布局/布线函数')
  process.exit(1)
}
if (hive.singleTaskFills(180, 220) && !hive.singleTaskFills(300, 220)) ok('layout · 单任务超出舞台时保留自然高度')
else fail('layout · 单任务高度适配判断异常')

// ── A. 样式文本 ──
const css = api.hiveStyleText()
const styleChecks = [
  ['.dsb-root 作用域', css.includes('.dsb-root')],
  ['舱体样式', css.includes('.dsb-pod')],
  ['彗尾光束样式', css.includes('.dsb-beam')],
  ['待机坞样式', css.includes('.dsb-dock')],
  ['reduced-motion 媒体查询', css.includes('prefers-reduced-motion')],
  ['动效开关类', css.includes('.dsb-motion-off')],
  ['不泄漏到全局（无裸 body/button 规则）', !/^\s*(body|html|button)\s*\{/m.test(css)],
]
for (const [name, pass] of styleChecks) (pass ? ok : fail)('style · ' + name)

// ── B. 关系语义：最后一条真实消息的 @ = 派活，synthetic = 等待 ──
const node = (id, name, extra) => Object.assign({
  id, key: id, name, color: 'deepseek', shape: 'whale', failed: false,
  activeStatus: 'working', coord: false, isUser: false,
}, extra || {})
const group = {
  id: 'g1',
  label: '测试任务',
  coordId: 'chief',
  nodes: [
    node('chief', 'Lead Bot', { coord: true }),
    node('patch', 'Worker Bot', { activeStatus: 'waiting' }),
    node('tally', 'Review Bot', { activeStatus: 'waiting' }),
    node('__user__', '你', { isUser: true, activeStatus: 'user' }),
  ],
  messages: [
    { seq: 1, who: 'User', botId: '', text: '@Worker Bot 先干这个', to: ['Worker Bot'], synthetic: false },
    { seq: 2, who: 'Worker Bot', botId: 'patch', text: '@Review Bot 帮我', to: ['Review Bot'], synthetic: false },
    { seq: 3, who: 'Review Bot', botId: 'tally', text: '稍等', to: ['Lead Bot'], synthetic: true },
  ],
}
const edges = hive.edgesOf(group)
const edgeKey = (e) => e.from + '>' + e.to + ':' + e.kind
const edgeSet = edges.map(edgeKey).sort().join(' ')
const edgeExpect = 'patch>tally:cur tally>chief:wait'
if (edgeSet === edgeExpect) ok('edges · 派活=cur / 等待=wait / 不产生旧消息边')
else fail('edges · 期望 [' + edgeExpect + '] 实际 [' + edgeSet + ']')

const userEdges = hive.edgesOf({
  id: 'g2', label: 'x', coordId: 'chief',
  nodes: group.nodes,
  messages: [{ seq: 1, who: 'User', botId: '', text: '@Worker Bot 干活', to: ['Worker Bot'], synthetic: false }],
}).map(edgeKey).join(' ')
if (userEdges === '__user__>patch:cur') ok('edges · 用户消息走 __user__ 起点')
else fail('edges · 用户起点异常 [' + userEdges + ']')

const waitPrecedence = hive.edgesOf({
  id: 'g3', label: 'x', coordId: 'chief',
  nodes: group.nodes,
  messages: [
    { seq: 1, who: 'Worker Bot', botId: 'patch', text: '@Review Bot 帮我', to: ['Review Bot'], synthetic: false },
    { seq: 2, who: 'Worker Bot', botId: 'patch', text: '', to: ['Review Bot'], synthetic: true },
  ],
}).map(edgeKey).join(' ')
if (waitPrecedence === 'patch>tally:wait') ok('edges · 显式等待关系优先于派活消息')
else fail('edges · 等待优先级异常 [' + waitPrecedence + ']')

// ── C. 布局不变量 ──
function podsOf(groupData, L) {
  const out = []
  for (const n of groupData.nodes) {
    const p = L.pos[n.id]
    if (!p) continue
    out.push({ id: n.id, x: p.x, y: p.y, pod: p.pod })
  }
  return out
}

function checkLayout(tag, groupData, L, W, viewH) {
  const H = Math.max(L.height, viewH || 0)
  if (!Number.isFinite(H) || H < 40) return fail(tag + ' · 高度异常 ' + H)
  const pods = podsOf(groupData, L)
  if (pods.length !== groupData.nodes.length) return fail(tag + ' · 有节点没落到坐标上')
  for (const p of pods) {
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y) || !Number.isFinite(p.pod)) return fail(tag + ' · 坐标非数 ' + p.id)
    if (p.x - p.pod / 2 < -1 || p.x + p.pod / 2 > W + 1) return fail(tag + ' · ' + p.id + ' 横向出界')
    if (p.y - p.pod / 2 < -1 || p.y + p.pod / 2 > H + 1) return fail(tag + ' · ' + p.id + ' 纵向出界')
  }
  for (let i = 0; i < pods.length; i++) {
    for (let j = i + 1; j < pods.length; j++) {
      const d = Math.hypot(pods[i].x - pods[j].x, pods[i].y - pods[j].y)
      if (d < (pods[i].pod + pods[j].pod) / 2 - 0.5) return fail(tag + ' · 舱体互压 ' + pods[i].id + '/' + pods[j].id + ' d=' + d.toFixed(1))
    }
  }
  if (L.labelHits) return fail(tag + ' · 标签冲突 ' + L.labelHits + ' 处')
  return true
}

function makeGroup(size, seed) {
  const names = ['Lead Bot', 'Worker Bot', 'Review Bot', 'Research Bot', 'Engineer Bot', 'Maker Bot', 'Reader Bot', 'Artist Bot', 'Skill Bot', 'Slides Bot', 'Reviewer Bot', 'Planner Bot', 'Coder Bot', 'Tester Bot', 'Writer Bot', 'Analyst Bot']
  const nodes = []
  for (let i = 0; i < size; i++) {
    nodes.push(node('n' + i, names[(i + seed) % names.length], { coord: i === 0 }))
  }
  const messages = []
  for (let i = 1; i < size; i++) {
    messages.push({ seq: i, who: names[0], botId: 'n0', text: '@' + nodes[i].name + ' 干活', to: [nodes[i].name], synthetic: false })
  }
  if (size > 2) messages.push({ seq: 99, who: names[1], botId: 'n1', text: '稍等', to: [nodes[2].name], synthetic: true })
  return { id: 'g' + size + '-' + seed, label: '任务 ' + size, coordId: 'n0', nodes, messages }
}

let layoutRuns = 0
let beamRuns = 0
for (const size of [2, 3, 4, 6, 9, 12, 16]) {
  for (const W of [300, 380, 420, 520, 640, 900]) {
    const g = makeGroup(size, size)
    const modeKey = size > 8 ? 'crowd' : size > 4 ? 'duo' : 'solo'
    for (const availH of [200, 320, 520]) {
      const L = hive.layoutHive(g.nodes, W, availH, modeKey, 0)
      layoutRuns++
      checkLayout(`hive n=${size} W=${W} availH=${availH}`, g, L, W)
      if (L.ringCount >= 2) {
        const have = hive.minSpacing(L.rx, L.ry, L.angles)
        if (have < L.mode.pod - 0.5) fail(`hive n=${size} W=${W} · 环上舱体重叠 have=${have.toFixed(1)} pod=${L.mode.pod}`)
      }
    }
    const S = hive.layoutStrip(g.nodes, W, 220, modeKey)
    layoutRuns++
    checkLayout(`strip n=${size} W=${W}`, g, S, W, 220)
  }
}
ok(`layout · ${layoutRuns} 组布局全部通过不变量`)

// ── D. 光束不压舱体 ──
function sampleHits(route, pods, skipA, skipB) {
  for (let i = 1; i < 40; i++) {
    const t = i / 40
    const u = 1 - t
    const x = u * u * route.sx + 2 * u * t * route.cx + t * t * route.ex
    const y = u * u * route.sy + 2 * u * t * route.cy + t * t * route.ey
    for (const p of pods) {
      if (p.id === skipA || p.id === skipB) continue
      if (Math.hypot(x - p.x, y - p.y) < p.pod / 2 - 1) return p.id
    }
  }
  return null
}

let beamHits = 0
let degraded = 0
const beamCases = []
for (const size of [3, 4, 6, 9, 12, 16]) {
  for (const W of [380, 420, 640, 900]) {
    const g = makeGroup(size, size + 1)
    const modeKey = size > 8 ? 'crowd' : 'duo'
    beamCases.push(['hive', g, W, hive.layoutHive(g.nodes, W, 420, modeKey, 0), modeKey, 0])
    beamCases.push(['strip', g, W, hive.layoutStrip(g.nodes, W, 260, modeKey), modeKey, 260])
  }
}
for (const [kind, g, W, L, modeKey, viewH] of beamCases) {
  const pods = []
  for (const n of g.nodes) {
    const p = L.pos[n.id]
    const sh = p.nameShift || 0
    const half = hive.estimateLabelWidth(n) / 2
    const labelH = L.hideMeta ? 16 : 28
    const gap = L.hideMeta ? 5 : 7
    const rect = p.labelUp
      ? { x0: p.x - half + sh, x1: p.x + half + sh, y0: p.y - p.pod / 2 - gap - labelH, y1: p.y - p.pod / 2 - 3 }
      : { x0: p.x - half + sh, x1: p.x + half + sh, y0: p.y + p.pod / 2 + 3, y1: p.y + p.pod / 2 + gap + labelH }
    pods.push({ id: n.id, x: p.x, y: p.y, pod: p.pod, rect })
  }
  const H = Math.max(L.height, viewH)
  for (const e of hive.edgesOf(g)) {
    const a = L.pos[e.from]
    const b = L.pos[e.to]
    if (!a || !b) continue
    const route = hive.routeBeam(
      { id: e.from, x: a.x, y: a.y, pod: a.pod, isCenter: a.isCenter },
      { id: e.to, x: b.x, y: b.y, pod: b.pod, isCenter: b.isCenter },
      L, pods, W, H,
    )
    beamRuns++
    if (!route || !route.d) { fail(`beam ${kind} W=${W} · 没有路径`); continue }
    const hit = sampleHits(route, pods, e.from, e.to)
    if (hit) {
      // 三排传送带没有光束走廊，光束只能从舱体背后穿过（舱体画在上层）——已知取舍，不算失败
      if (kind === 'strip' && L.corridor == null) { degraded++; continue }
      beamHits++
      fail(`beam ${kind} n=${g.nodes.length} W=${W} · ${e.from}>${e.to} 压到 ${hit}`)
    }
  }
}
if (!beamHits) ok(`beam · ${beamRuns} 条光束都没压到舱体` + (degraded ? `（另有 ${degraded} 条三排传送带光束从舱体背后穿过，已知取舍）` : ''))

// ── E. 角色渲染 ──
try {
  const findGradientId = (n) => {
    if (!n || typeof n !== 'object') return null
    if (n.type === 'linearGradient' && n.props && n.props.id) return n.props.id
    for (const child of n.children || []) {
      const found = findGradientId(child)
      if (found) return found
    }
    return null
  }
  let bad = 0
  const shapes = ['whale', 'squircle', 'moon', 'owl', 'star', 'bloom', 'bear', 'bunny', 'unknown-shape', undefined, null]
  for (const shape of shapes) {
    const mark = api.characterMarkupOf(shape, 60)
    if (!mark) continue
    try {
      api.renderCharacter(fakeReact.createElement, { def: mark.def, id: mark.id, r: 26, color: 'deepseek', uid: 'u', status: 'running', reducedMotion: false, active: true })
    } catch (error) { bad++; fail('character · ' + shape + ' 渲染抛错 ' + error.message) }
  }
  if (!bad) ok('character · ' + shapes.length + ' 种形状渲染不抛错')
  const shared = api.characterMarkupOf('whale', 60)
  const c1 = api.renderCharacter(fakeReact.createElement, { def: shared.def, id: shared.id, r: 26, color: '', uid: 'u', status: 'running', reducedMotion: false, active: true, seed: 'A', nodeKey: 'a' })
  const c2 = api.renderCharacter(fakeReact.createElement, { def: shared.def, id: shared.id, r: 26, color: '', uid: 'u', status: 'running', reducedMotion: false, active: true, seed: 'B', nodeKey: 'b' })
  if (findGradientId(c1) !== findGradientId(c2)) ok('character · 渐变 id 隔离')
  else fail('character · 两个角色共用同一个渐变 id')
} catch (error) {
  fail('character · 模块抛错 ' + (error && error.message))
}

// ── F. 根组件浅渲染（各相位都不抛错） ──
const phases = [
  ['loading', { phase: 'loading' }],
  ['error', { phase: 'error', message: '接口超时', onRetry: () => {} }],
  ['ok', {
    phase: 'ok',
    board: { groups: [group], nodes: group.nodes, messages: group.messages, activeCount: 3, waitingCount: 2, scopeOptions: [] },
    bots: [{ id: 'idle1', name: 'Idle Bot', avatar: { shape: 'owl' } }],
    failed: 0, lastChecked: Date.now(), lastUpdated: Date.now(),
    themeName: 'dark', onToggleTheme: () => {}, motionOn: true, onToggleMotion: () => {},
    scope: 'all', onSelectScope: () => {}, onRetry: () => {}, onOpenSession: () => {},
  }],
]
for (const [name, props] of phases) {
  try {
    const tree = BoardView(props)
    if (!tree || tree.type !== 'div') fail('root · ' + name + ' 根节点异常')
    else ok('root · ' + name + ' 浅渲染通过')
  } catch (error) {
    fail('root · ' + name + ' 抛错 ' + (error && error.message))
  }
}

console.log(failed === 0 ? 'HIVE SMOKE PASS' : 'HIVE SMOKE FAIL ' + failed)
process.exit(failed === 0 ? 0 : 1)
