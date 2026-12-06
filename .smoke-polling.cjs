// 轮询回归：unchanged 回答带来新活跃空间时，也必须补拉该空间的实时上下文。
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { loadDataModules } = require('./.test-harness.cjs')

const dir = __dirname
const source = fs.readFileSync(path.join(dir, 'ui.js'), 'utf8') + '\nreturn { useGlobalBoard }'
const data = loadDataModules()
const dataNames = [
  'boardBaseFromState',
  'activeRoomIdsOf',
  'boardBotIdAliases',
  'activeBotIdsOf',
  'resolveBoardBotId',
  'buildActiveBoard',
  'listOf',
]

function createHookHarness(fetchImpl) {
  const states = []
  const refs = []
  let stateIndex = 0
  let refIndex = 0
  let effectStarted = false
  let poll = null
  let cleanup = null

  const React = {
    useState(initial) {
      const index = stateIndex++
      if (!(index in states)) states[index] = typeof initial === 'function' ? initial() : initial
      return [states[index], (next) => {
        states[index] = typeof next === 'function' ? next(states[index]) : next
      }]
    },
    useRef(initial) {
      const index = refIndex++
      if (!refs[index]) refs[index] = { current: initial }
      return refs[index]
    },
    useEffect(effect) {
      if (effectStarted) return
      effectStarted = true
      cleanup = effect()
    },
    useMemo(factory) {
      return factory()
    },
    useCallback(callback) {
      return callback
    },
  }

  const store = new Map()
  const window = {
    localStorage: {
      getItem: (key) => store.get(key) || null,
      setItem: (key, value) => store.set(key, value),
    },
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
  }
  const document = {
    documentElement: { getAttribute: () => null, classList: { contains: () => false } },
    body: { hasAttribute: () => false },
  }
  const factory = new Function(
    'React',
    'window',
    'document',
    'fetch',
    'setInterval',
    'clearInterval',
    ...dataNames,
    source,
  )
  const module = factory(
    React,
    window,
    document,
    fetchImpl,
    (callback) => { poll = callback; return 1 },
    () => {},
    ...dataNames.map((name) => data[name]),
  )

  stateIndex = 0
  refIndex = 0
  module.useGlobalBoard(true)
  return {
    snapshot: () => states[0],
    poll: () => poll(),
    cleanup: () => { if (cleanup) cleanup() },
  }
}

function apiResponse(value) {
  return { ok: true, json: async () => ({ ok: true, value }) }
}

const bots = [
  { id: 'bot-c', name: 'Bot C', avatar: { shape: 'whale' } },
  { id: 'bot-d', name: 'Bot D', avatar: { shape: 'bear' } },
]
const rooms = [{ id: 'room-2', name: 'Room Two', admin: 'bot-c' }]
const requests = []
let stateCalls = 0

const fetchImpl = async (url, options) => {
  if (String(url).endsWith('/api/dsbot-starboard/private-delegations')) return apiResponse([])
  const request = JSON.parse(options.body)
  requests.push(request)
  if (request.endpoint === 'state') {
    stateCalls += 1
    if (stateCalls === 1) {
      return apiResponse({ bots, rooms, work: {}, activity: {}, revision: 1 })
    }
    return apiResponse({
      unchanged: true,
      revision: 1,
      work: {
        bots: { 'bot-c': { roomId: 'room-2' }, 'bot-d': { roomId: 'room-2' } },
        rooms: { 'room-2': [{ botId: 'bot-c' }, { botId: 'bot-d' }] },
        waiting: {},
      },
      activity: { 'bot-c': 'thinking', 'bot-d': 'thinking' },
    })
  }
  if (request.endpoint === 'room-chat') {
    return apiResponse({
      items: [
        { id: '1', kind: 'user', text: '@Bot C 开始复核', time: 1 },
        { id: '2', kind: 'bot', botId: 'bot-c', name: 'Bot C', text: '@Bot D 请复核', time: 2 },
      ],
    })
  }
  throw new Error('Unexpected endpoint: ' + request.endpoint)
}

;(async () => {
  const harness = createHookHarness(fetchImpl)
  try {
    await new Promise((resolve) => setImmediate(resolve))
    assert.equal(harness.snapshot().phase, 'ok', JSON.stringify(harness.snapshot()))
    assert.equal(harness.snapshot().board.groups.length, 0)

    await harness.poll()
    const roomRequests = requests.filter((request) => request.endpoint === 'room-chat')
    assert.equal(roomRequests.length, 1)
    assert.equal(roomRequests[0].payload.roomId, 'room-2')
    assert.equal(harness.snapshot().board.groups.length, 1)
    assert.ok(harness.snapshot().board.groups[0].messages.some((message) => message.text === '@Bot D 请复核'))
    assert.equal(harness.snapshot().failed, 0)
    console.log('PASS unchanged 轮询遇到新活跃房间会补拉实时上下文')
    console.log('PASS 新活跃房间的派活关系不会等到全量轮询才出现')
  } finally {
    harness.cleanup()
  }
})().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
