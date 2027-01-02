// 模型名解析、Token 消耗聚合（usage + run-stats）与稳态轮询零重建回归。
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { loadDataModules } = require('./.test-harness.cjs')

const data = loadDataModules()
const {
  boardBaseFromState,
  modelCatalogIndex,
  resolveBotModel,
  formatCompactTokens,
  summarizeUsageByBot,
  summarizeRunStats,
  mergeBotTelemetry,
  buildActiveBoard,
} = data

let failures = 0
const check = (label, ok, detail = '') => {
  console.log((ok ? 'PASS ' : 'FAIL ') + label + (detail ? ' · ' + detail : ''))
  if (!ok) failures++
}

// 1. 模型目录与默认值在 unchanged 轮询下保持
const models = [
  { ref: 'opendesign/deepseek-v4.1-flash-eco-1214', id: 'deepseek-v4.1-flash-eco-1214', provider: 'opendesign', providerName: 'OpenDesign', name: 'DeepSeek V4.1 Flash Eco (OpenDesign)' },
  { ref: 'anthropic/claude-sonnet-4-5', id: 'claude-sonnet-4-5', provider: 'anthropic', providerName: 'Anthropic', name: 'Claude Sonnet 4.5' },
  { ref: 'magpie/stepfun-cn/step-5', id: 'stepfun-cn/step-5', provider: 'magpie', providerName: 'Magpie', name: 'Step 5 · StepFun (China)' },
]
const bots = [
  { id: 'session-bot-a', name: 'Lead Bot', model: 'anthropic/claude-sonnet-4-5', avatar: { shape: 'whale' } },
  { id: 'session-bot-b', name: 'Worker Bot', appliedModel: 'opendesign/deepseek-v4.1-flash-eco-1214', avatar: { shape: 'bear' } },
  { id: 'session-bot-c', name: 'Default Bot', avatar: { shape: 'moon' } },
  { id: 'session-bot-d', name: 'Local CLI Bot', engine: 'codex', avatar: { shape: 'star' } },
  { id: 'session-bot-e', name: 'Magpie Bot', model: 'magpie/stepfun-cn/step-5', avatar: { shape: 'bloom' } },
]

const fullBase = boardBaseFromState({
  bots,
  rooms: [],
  models,
  prefs: { defaultBotModel: 'opendesign/deepseek-v4.1-flash-eco-1214' },
}, null)
const unchangedBase = boardBaseFromState({ unchanged: true, work: {}, activity: {} }, fullBase)
check('unchanged 轮询保留模型目录与默认模型', unchangedBase.models === fullBase.models && unchangedBase.defaultModel === 'opendesign/deepseek-v4.1-flash-eco-1214')

const catalog = modelCatalogIndex(fullBase.models)
const mA = resolveBotModel(bots[0], catalog, fullBase.defaultModel)
const mB = resolveBotModel(bots[1], catalog, fullBase.defaultModel)
const mC = resolveBotModel(bots[2], catalog, fullBase.defaultModel)
const mD = resolveBotModel(bots[3], catalog, '')
const mE = resolveBotModel(bots[4], catalog, '')
check('显式 bot.model 解析为目录友好名', mA.name === 'Claude Sonnet 4.5' && mA.short === 'Claude Sonnet 4.5' && mA.provider === 'Anthropic')
check('appliedModel 解析并去掉尾随供应商括号', mB.name === 'DeepSeek V4.1 Flash Eco (OpenDesign)' && mB.short === 'DeepSeek V4.1 Flash Eco')
check('未指定模型的 Bot 回退到 defaultBotModel', mC.short === 'DeepSeek V4.1 Flash Eco')
check('本地 Agent Bot 无默认模型时展示 engine', mD.short === 'codex' && mD.engine === 'codex')
check('带中间点供应商后缀的模型名紧凑显示为短名', mE.name === 'Step 5 · StepFun (China)' && mE.short === 'Step 5')

// 2. buildActiveBoard 透传模型与实时工作元数据
const activeBoard = buildActiveBoard({
  bots,
  rooms: [],
  models,
  defaultModel: fullBase.defaultModel,
  roomItems: {},
  botItems: {},
  work: {
    bots: {
      'bot-a': { since: 1000, tool: 'bash', note: 'Running benchmark' },
      'bot-b': { since: 2000 },
    },
    rooms: {},
    waiting: {},
  },
  activity: { 'bot-a': 'working', 'bot-b': 'thinking' },
})
const nodeA = activeBoard.nodes.find((n) => n.id === 'session-bot-a')
const nodeB = activeBoard.nodes.find((n) => n.id === 'session-bot-b')
check('活跃节点携带模型名与工作元数据', Boolean(nodeA && nodeA.modelShort === 'Claude Sonnet 4.5' && nodeA.tool === 'bash' && nodeA.since === 1000))
check('活跃节点支持短 ID 解析并携带紧凑模型名', Boolean(nodeB && nodeB.modelShort === 'DeepSeek V4.1 Flash Eco'))

// 3. Token 格式化（与 DS Bot usage-data.js 口径一致）
check('Token 紧凑格式化', formatCompactTokens(0) === '0'
  && formatCompactTokens(850) === '850'
  && formatCompactTokens(12500) === '12.5K'
  && formatCompactTokens(999600) === '1M'
  && formatCompactTokens(1450000) === '1.45M'
  && formatCompactTokens(2300000000) === '2.3B')

// 4. usage 账本按 Bot 聚合（兼容 session- 前缀并过滤非 Bot owner）
const usageView = {
  owners: [
    { key: 'bot-a', kind: 'bot', id: 'bot-a', name: 'Lead Bot' },
    { key: 'other', kind: 'other' },
    { key: 'session-bot-b', kind: 'bot', id: 'session-bot-b', name: 'Worker Bot' },
  ],
  models: [{ key: 'anthropic/claude-sonnet-4-5', name: 'Claude Sonnet 4.5' }],
  kinds: ['chat', 'group'],
  rows: [
    ['2027-01-02 09', 0, 0, 0, 10000, 30000, 2000, 8000, 3],
    ['2027-01-02 10', 0, 0, 1, 5000, 15000, 0, 5000, 2],
    ['2027-01-02 10', 1, 0, 0, 99999, 0, 0, 1000, 1],
    ['2027-01-02 10', 2, 0, 0, 4000, 0, 0, 2000, 1],
  ],
}
const summarized = summarizeUsageByBot(usageView, bots)
const uA = summarized.byBot['session-bot-a']
const uB = summarized.byBot['session-bot-b']
check('usage 聚合按规范 Bot ID 归并多时段', Boolean(uA && uA.total === 75000 && uA.calls === 5 && uA.cacheHitPct === 73))
check('usage 聚合忽略 other 且汇总 teamTotal', Boolean(uB && uB.total === 6000 && summarized.teamTotal === 81000))

// 5. run-stats 解析与合并（未同步进账本时用会话实时用量补齐）
const runA = summarizeRunStats({
  tokenUsage: { uncachedInputTokens: 20000, cacheReadTokens: 60000, cacheWriteTokens: 0, outputTokens: 10000 },
  contextPressure: { projectedTokens: 84000, contextWindow: 200000 },
  sessionStats: { decodeMs: 2000, decodeTokens: 140 },
})
check('run-stats 解析实时 token、上下文占比与速度', Boolean(runA && runA.sessionTokens === 90000 && runA.contextPct === 42 && runA.tokPerSec === 70))
const mergedA = mergeBotTelemetry(uA, runA)
check('mergeBotTelemetry 取今日与实时会话较大值并保留上下文信息', Boolean(mergedA && mergedA.tokens === 90000 && mergedA.todayTokens === 75000 && mergedA.contextPct === 42 && mergedA.tokPerSec === 70))

// 6. 稳态轮询零重建验证 + 点击 Bot/群聊跳转双层路由回归
const uiSource = fs.readFileSync(path.join(__dirname, 'ui.js'), 'utf8') + '\nreturn { useGlobalBoard, boardPlugin, getOpenBotSession: () => openBotSession }'
const dataNames = ['boardBaseFromState', 'activeRoomIdsOf', 'boardBotIdAliases', 'activeBotIdsOf', 'resolveBoardBotId', 'buildActiveBoard', 'listOf']
const states = []
const refs = []
let stateIndex = 0
let refIndex = 0
let effectStarted = false
let poll = null
let setSnapCalls = 0
const fakeReact = {
  useState(initial) {
    const i = stateIndex++
    if (!(i in states)) states[i] = typeof initial === 'function' ? initial() : initial
    return [states[i], (next) => {
      const prev = states[i]
      const value = typeof next === 'function' ? next(prev) : next
      if (value !== prev) setSnapCalls += 1
      states[i] = value
    }]
  },
  useRef(initial) {
    const i = refIndex++
    if (!refs[i]) refs[i] = { current: initial }
    return refs[i]
  },
  useEffect(effect) {
    if (effectStarted) return
    effectStarted = true
    effect()
  },
  useMemo: (fn) => fn(),
  useCallback: (fn) => fn,
}
const store = new Map()
let statePollNum = 0
const fetchImpl = async (url, options) => {
  if (String(url).endsWith('/api/dsbot-starboard/private-delegations')) {
    return { ok: true, json: async () => ({ ok: true, value: [] }) }
  }
  const req = JSON.parse(options.body)
  if (req.endpoint === 'state') {
    statePollNum += 1
    if (statePollNum === 1) {
      return { ok: true, json: async () => ({ ok: true, value: { bots, rooms: [], models, work: { bots: { 'bot-a': { since: 1 } } }, activity: { 'bot-a': 'working' }, revision: 10 } }) }
    }
    return { ok: true, json: async () => ({ ok: true, value: { unchanged: true, revision: 10, work: { bots: { 'bot-a': { since: 1 } } }, activity: { 'bot-a': 'working' } } }) }
  }
  return { ok: true, json: async () => ({ ok: true, value: { items: [] } }) }
}
let queryButtons = []
const staleStyleEl = { id: 'dsbot-board-chrome-style', textContent: '/* v0.2.4 stale css */ .dsb-root::before { opacity: .5; }' }
const appendedStyles = []
const docStub = {
  hidden: false,
  addEventListener() {},
  removeEventListener() {},
  getElementById: (id) => (id === 'dsbot-board-chrome-style' ? staleStyleEl : null),
  createElement: () => ({ id: '', textContent: '' }),
  head: { appendChild: (el) => appendedStyles.push(el) },
  querySelectorAll: () => queryButtons,
  documentElement: { getAttribute: () => null, classList: { contains: () => false, toggle() {}, remove() {} } },
  body: { hasAttribute: () => false },
}
const boardViewSrc = fs.readFileSync(path.join(__dirname, 'board-view.js'), 'utf8') + '\nreturn { hiveStyleText }'
const realHiveStyleText = new Function(boardViewSrc)().hiveStyleText
const factory = new Function('React', 'window', 'document', 'fetch', 'setInterval', 'clearInterval', 'createBoardView', 'hiveStyleText', ...dataNames, uiSource)
const uiMod = factory(
  fakeReact,
  { localStorage: { getItem: (k) => store.get(k) || null, setItem: (k, v) => store.set(k, v) }, matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }) },
  docStub,
  fetchImpl,
  (cb) => { poll = cb; return 1 },
  () => {},
  () => () => null,
  realHiveStyleText,
  ...dataNames.map((n) => data[n]),
)
;(async () => {
  uiMod.useGlobalBoard(true)
  await new Promise((r) => setImmediate(r))
  const firstBoard = states[0].board
  const callsAfterFirst = setSnapCalls
  await poll()
  await poll()
  assert.strictEqual(states[0].board, firstBoard)
  assert.strictEqual(setSnapCalls, callsAfterFirst)
  check('稳态 unchanged 轮询保持 board 引用不变且零重渲染', true)

  // 7. 活跃房间组透传 roomId/roomSessionId，活跃节点透传 sessionId
  const roomBoard = buildActiveBoard({
    bots: [{ id: 'session-bot-a', sessionId: 'session-bot-a-part2', name: 'Lead Bot', avatar: { shape: 'whale' } }],
    rooms: [{ id: 'room-x', sessionId: 'room-x-part3', name: '测试群', admin: 'session-bot-a' }],
    models,
    defaultModel: fullBase.defaultModel,
    roomItems: {},
    botItems: {},
    work: { bots: { 'session-bot-a': { roomId: 'room-x' } }, rooms: { 'room-x': [{ botId: 'session-bot-a' }] }, waiting: {} },
    activity: { 'session-bot-a': 'working' },
  })
  check('活跃节点透传最新分片 sessionId', roomBoard.nodes[0].sessionId === 'session-bot-a-part2')
  check('群聊卡片透传 roomId 与 roomSessionId', roomBoard.groups[0].roomId === 'room-x' && roomBoard.groups[0].roomSessionId === 'room-x-part3')

  // 8. 点击跳转：优先命中 DS Bot 侧栏按钮，侧栏缺席时走异步注入的 uiWorkspace.openSession
  const wsOpened = []
  let injectWsCb = null
  const fakeCtx = {
    get: () => undefined,
    inject: (deps, cb) => { if (deps.includes('uiWorkspace')) injectWsCb = cb },
    slots: { inject() {}, register() { return () => {} } },
  }
  uiMod.boardPlugin.apply(fakeCtx)
  check('热升级时覆盖已存在的旧版 <style id="dsbot-board-chrome-style">', appendedStyles.length === 0
    && !staleStyleEl.textContent.includes('v0.2.4 stale css')
    && staleStyleEl.textContent.includes('.dsb-gl-canvas')
    && staleStyleEl.textContent.includes('.dsb-pod__telemetry')
    && staleStyleEl.textContent.includes('.dsb-hud__tok')
    && staleStyleEl.textContent.includes('.dsb-task__legend'))
  const openFn = uiMod.getOpenBotSession()

  let clickedBotBtn = 0
  let clickedRoomBtn = 0
  queryButtons = [
    { getAttribute: (k) => (k === 'data-bot-id' ? 'session-bot-a' : null), classList: { contains: (c) => c === 'bt-row' }, click: () => { clickedBotBtn += 1 } },
    { getAttribute: (k) => (k === 'data-room-id' ? 'room-x' : null), classList: { contains: (c) => c === 'bt-row' }, click: () => { clickedRoomBtn += 1 } },
  ]
  openFn({ kind: 'bot', botId: 'bot-a', sessionId: 'session-bot-a-part2' })
  openFn({ kind: 'room', roomId: 'room-x', sessionId: 'room-x-part3' })
  openFn({ kind: 'bot', botId: '__user__', isUser: true })
  check('点击 Bot 优先触发 DS Bot 侧栏按钮（兼容 session- 前缀）', clickedBotBtn === 1)
  check('点击群聊标题优先触发 DS Bot 群聊侧栏按钮', clickedRoomBtn === 1)

  // 模拟侧栏折叠/收起，且 uiWorkspace 晚于 apply 才注册
  queryButtons = []
  assert.ok(typeof injectWsCb === 'function', 'expected ctx.inject(["uiWorkspace"]) registration')
  injectWsCb({ get: (name) => (name === 'uiWorkspace' ? { openSession: (id) => wsOpened.push(id) } : null) })
  openFn({ kind: 'bot', botId: 'session-bot-a', sessionId: 'session-bot-a-part2' })
  openFn({ kind: 'room', roomId: 'room-x', sessionId: 'room-x-part3' })
  openFn({ botId: '__user__' })
  check('侧栏无按钮时通过异步注入的 uiWorkspace.openSession 兜底跳转', JSON.stringify(wsOpened) === JSON.stringify(['session-bot-a-part2', 'room-x-part3']))

  console.log(failures === 0 ? 'TELEMETRY SMOKE PASS' : 'TELEMETRY SMOKE FAIL ' + failures)
  process.exitCode = failures === 0 ? 0 : 1
})().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
