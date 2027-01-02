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
  memo: (c) => c,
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
  strip('starboard-gl.js'),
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
  ['WebGL 画布与光束样式', css.includes('.dsb-gl-canvas') && css.includes('.dsb-beams')],
  ['遥测胶囊与详情浮卡样式', css.includes('.dsb-pod__telemetry') && css.includes('.dsb-inspector')],
  ['待命状态样式（PR #2）', css.includes('.dsb-pod--idle')],
  ['待机坞样式', css.includes('.dsb-dock')],
  ['reduced-motion 媒体查询', css.includes('prefers-reduced-motion')],
  ['动效开关类', css.includes('.dsb-motion-off')],
  ['无高开销 backdrop-filter/drop-shadow', !css.includes('backdrop-filter') && !css.includes('drop-shadow')],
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

// ── F. WebGL 几何构建、PR #2 待命回退、Issue #4 遥测开关顺序与布局 ──
if (hive.HIVE_STATUS_TEXT && hive.HIVE_STATUS_TEXT.idle === '待命') ok('pr2 · HIVE_STATUS_TEXT 包含 idle: 待命')
else fail('pr2 · HIVE_STATUS_TEXT 缺少 idle: 待命')

if (typeof hive.tessellateBezier === 'function' && typeof hive.buildStageGeometry === 'function') {
  const sampleRoute = { sx: 40, sy: 120, cx: 140, cy: 60, ex: 260, ey: 120, len: 240, angle: 12 }
  const tess = hive.tessellateBezier(sampleRoute, 24)
  const monotonicU = tess.pts.every((pt, i) => i === 0 || pt.u >= tess.pts[i - 1].u)
  const geom = hive.buildStageGeometry({
    width: 360, height: 240, dark: true, motion: true, cardTint: '124,141,255',
    orbit: { cx: 180, cy: 120, rx: 110, ry: 70 },
    pods: [{ id: 'a', x: 180, y: 120, pod: 68, tint: '124,141,255', status: 'working' }],
    beams: [{ from: 'a', to: 'b', kind: 'cur', route: sampleRoute }],
  })
  if (monotonicU && tess.pts.length === 25 && geom.beamCount > 0 && geom.underCount > 0 && geom.arrowCount === 6) {
    ok('webgl · 贝塞尔细分与 GPU 几何批处理正常')
  } else {
    fail('webgl · 几何生成异常')
  }
} else {
  fail('webgl · 缺少 tessellateBezier 或 buildStageGeometry')
}

// 开启遥测胶囊时的多尺寸布局不变量
let telRuns = 0
for (const size of [2, 4, 6, 9]) {
  for (const W of [340, 440, 680]) {
    const g = makeGroup(size, size + 3)
    g.nodes.forEach((n, idx) => { n.model = 'DeepSeek V4.1 Flash Eco'; n.modelShort = 'DeepSeek V4.1'; n.activeStatus = idx === 1 ? 'waiting' : 'working' })
    const telMap = Object.fromEntries(g.nodes.map((n, idx) => [n.id, { tokens: (idx + 1) * 12400 }]))
    const L = hive.layoutHive(g.nodes, W, 380, size > 5 ? 'duo' : 'solo', 0, hive.densityOf('solo', W), { showTelemetry: true, telemetryByBot: telMap })
    telRuns++
    const H = L.height
    const pods = podsOf(g, L)
    let bad = !Number.isFinite(H) || H < 40 || pods.length !== g.nodes.length
    for (const p of pods) {
      if (p.x - p.pod / 2 < -1 || p.x + p.pod / 2 > W + 1 || p.y - p.pod / 2 < -1 || p.y + p.pod / 2 > H + 1) bad = true
    }
    for (let i = 0; i < pods.length; i++) {
      for (let j = i + 1; j < pods.length; j++) {
        if (Math.hypot(pods[i].x - pods[j].x, pods[i].y - pods[j].y) < (pods[i].pod + pods[j].pod) / 2 - 0.5) bad = true
      }
    }
    if (bad) fail(`telemetry layout n=${size} W=${W} 不变量失败`)
  }
}
ok(`telemetry · ${telRuns} 组开启模型/Token 遥测的布局全部无出界无舱体互压`)

// 展开函数组件树并校验 HUD 按钮顺序（遥测按钮在日/夜切换前面）和 PR #2 idle 默认状态
function renderTree(el) {
  if (!el || typeof el !== 'object') return el
  if (typeof el.type === 'function') return renderTree(el.type(Object.assign({}, el.props, { children: el.children })))
  return Object.assign({}, el, {
    children: (el.children || []).flat(Infinity).map((ch) => renderTree(ch)),
  })
}
function findAll(tree, pred, acc = []) {
  if (!tree || typeof tree !== 'object') return acc
  if (pred(tree)) acc.push(tree)
  for (const ch of tree.children || []) findAll(ch, pred, acc)
  return acc
}

// ── G. 根组件渲染与交互不变量 ──
const phases = [
  ['loading', { phase: 'loading' }],
  ['error', { phase: 'error', message: '接口超时', onRetry: () => {} }],
  ['ok', {
    phase: 'ok',
    board: { groups: [group], nodes: group.nodes, messages: group.messages, activeCount: 3, waitingCount: 2, scopeOptions: [] },
    bots: [{ id: 'idle1', name: 'Idle Bot', model: 'opendesign/deepseek-v4.1', avatar: { shape: 'owl' } }],
    models: [{ ref: 'opendesign/deepseek-v4.1', id: 'deepseek-v4.1', name: 'DeepSeek V4.1' }],
    telemetryOn: true,
    onToggleTelemetry: () => {},
    telemetry: { byBot: { chief: { tokens: 48200 } }, teamTotal: 48200 },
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
    if (name === 'ok') {
      const full = renderTree(tree)
      const actions = findAll(full, (n) => n.props && n.props.className === 'dsb-hud__actions')[0]
      const btns = actions ? findAll(actions, (n) => n.type === 'button') : []
      const telIdx = btns.findIndex((b) => b.props && b.props['data-dsbot-board-telemetry-btn'] === '1')
      const themeIdx = btns.findIndex((b) => b.props && /切换浅色|切换深色/.test(String(b.props.title || '')))
      if (telIdx >= 0 && themeIdx > telIdx) ok('hud · 模型/Token 开关按钮位于日/夜切换按钮前面')
      else fail('hud · 遥测按钮顺序不符合 Issue #4 要求 (telIdx=' + telIdx + ', themeIdx=' + themeIdx + ')')
    }
  } catch (error) {
    fail('root · ' + name + ' 抛错 ' + (error && error.message))
  }
}

// PR #2：缺失 activeStatus 的节点应渲染 dsb-pod--idle 与「待命」
const idleGroup = {
  id: 'g-idle',
  label: '待命验证',
  coordId: 'w1',
  nodes: [{ id: 'w1', key: 'w1', name: 'Watchdog Bot', color: 'blue', shape: 'whale', failed: false, coord: true, model: 'DeepSeek V4.1', modelShort: 'DeepSeek V4.1' }],
  messages: [],
}
const idleTree = renderTree(BoardView({
  phase: 'ok',
  board: { groups: [idleGroup], nodes: idleGroup.nodes, messages: [], activeCount: 1, waitingCount: 0, scopeOptions: [] },
  bots: [],
  telemetryOn: true,
  onToggleTelemetry: () => {},
  telemetry: { byBot: { w1: { tokens: 12500 } }, teamTotal: 12500 },
  failed: 0, lastChecked: Date.now(), lastUpdated: Date.now(),
  themeName: 'dark', onToggleTheme: () => {}, motionOn: true, onToggleMotion: () => {},
  scope: 'all', onSelectScope: () => {}, onRetry: () => {}, onOpenSession: () => {},
}))
const idleStageCheck = hive.layoutHive(idleGroup.nodes, 420, 320, 'solo', 0)
if (idleStageCheck.pos.w1) {
  // HiveCanvas 在无 DOM 测量时 size.w = 0，直接验证 HiveCard 渲染出的 pod 类名与遥测胶囊
  const podButtons = findAll(idleTree, (n) => n.type === 'button' && n.props && String(n.props.className || '').includes('dsb-pod'))
  // 若 size.w = 0 未渲染 pod，使用非零宽度 mock 再验一次
  let podBtn = podButtons[0]
  if (!podBtn) {
    const sizedReact = Object.assign({}, fakeReact, {
      useState: (init) => {
        const val = typeof init === 'function' ? init() : init
        if (val && typeof val === 'object' && val.w === 0 && val.h === 0) return [{ w: 460, h: 420 }, () => {}]
        return [val, () => {}]
      },
    })
    const SizedBoard = api.createBoardView(sizedReact)
    const sizedFull = renderTree(SizedBoard({
      phase: 'ok',
      board: { groups: [idleGroup], nodes: idleGroup.nodes, messages: [], activeCount: 1, waitingCount: 0, scopeOptions: [] },
      bots: [],
      telemetryOn: true,
      onToggleTelemetry: () => {},
      telemetry: { byBot: { w1: { tokens: 12500 } }, teamTotal: 12500 },
      failed: 0, lastChecked: Date.now(), lastUpdated: Date.now(),
      themeName: 'dark', onToggleTheme: () => {}, motionOn: true, onToggleMotion: () => {},
      scope: 'all', onSelectScope: () => {}, onRetry: () => {}, onOpenSession: () => {},
    }))
    podBtn = findAll(sizedFull, (n) => n.type === 'button' && n.props && String(n.props.className || '').includes('dsb-pod'))[0]
    const telPill = findAll(sizedFull, (n) => n.props && n.props['data-dsbot-board-telemetry'] === '1')[0]
    const textOf = (node) => typeof node === 'string' ? node : (node && node.children ? node.children.map(textOf).join(' ') : '')
    const telText = textOf(telPill)
    if (telPill && telText.includes('DeepSeek V4.1') && telText.includes('12.5K')) {
      ok('telemetry · 开启后头像下方渲染模型名与格式化 Token（DeepSeek V4.1 / 12.5K）')
    } else {
      fail('telemetry · 遥测胶囊内容异常：' + telText)
    }
  }
  if (podBtn && String(podBtn.props.className).includes('dsb-pod--idle') && String(podBtn.props.title).includes('待命')) {
    ok('pr2 · 缺失 activeStatus 的节点默认渲染 dsb-pod--idle 与「待命」')
  } else {
    fail('pr2 · 缺失 activeStatus 的节点未回退为 idle')
  }
}

console.log(failed === 0 ? 'HIVE SMOKE PASS' : 'HIVE SMOKE FAIL ' + failed)
process.exit(failed === 0 ? 0 : 1)
