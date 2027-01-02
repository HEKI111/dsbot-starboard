// Host 半层回归：不启动 DS Bot，也不读真实数据库，验证官方 SDK 挂载与只读路由。
const assert = require('node:assert/strict')
const path = require('node:path')
const { pathToFileURL } = require('node:url')

const calls = [
  { callId: 'c1', parentWorkId: 'p1', childWorkId: 'w1', callerBotId: 'a', calleeBotId: 'b', visibleScope: 'direct', roomId: null, status: 'open', deliveryStatus: 'delivered', title: 'VPS check', createdAt: 1, updatedAt: 1 },
  { callId: 'c2', parentWorkId: 'p1', childWorkId: 'w2', callerBotId: 'a', calleeBotId: 'c', visibleScope: 'direct', roomId: null, status: 'open', deliveryStatus: 'delivered', title: 'Paper review', createdAt: 2, updatedAt: 2 },
  { callId: 'c3', parentWorkId: 'p2', childWorkId: 'w3', callerBotId: 'a', calleeBotId: 'p', visibleScope: 'direct', roomId: null, status: 'open', deliveryStatus: 'delivered', title: 'Private callee', createdAt: 3, updatedAt: 3 },
  { callId: 'c4', parentWorkId: 'p3', childWorkId: 'w4', callerBotId: 'p', calleeBotId: 'b', visibleScope: 'direct', roomId: null, status: 'open', deliveryStatus: 'delivered', title: 'Private caller', createdAt: 4, updatedAt: 4 },
]
const works = {
  p1: { workId: 'p1', status: 'running', title: 'Shared task', workRef: 'W1' },
  w1: { workId: 'w1', status: 'running', title: 'VPS check', workRef: 'W2' },
  w2: { workId: 'w2', status: 'running', title: 'Paper review', workRef: 'W3' },
  p2: { workId: 'p2', status: 'running', title: 'Private callee task', workRef: 'W4' },
  w3: { workId: 'w3', status: 'running', title: 'Private callee', workRef: 'W5' },
  p3: { workId: 'p3', status: 'running', title: 'Private caller task', workRef: 'W6' },
  w4: { workId: 'w4', status: 'running', title: 'Private caller', workRef: 'W7' },
}
const db = {
  isClosed: () => false,
  listCalls: () => calls,
  getWork: (id) => works[id],
}
const rt = {
  existingCoordDb: () => db,
  botOf(id) {
    if (['a', 'b', 'c'].includes(id)) return { id }
    if (id === 'p') return { id, private: true }
    return undefined
  },
}

;(async () => {
  const mod = await import(pathToFileURL(path.join(__dirname, 'index.js')).href)
  let descriptor = null
  let route = null
  let routeDisposed = false
  let pluginDisposed = false
  let effectLabel = ''
  const effects = []
  const connection = {
    fetch: {
      register(spec) {
        route = spec
        return () => { routeDisposed = true }
      },
    },
  }
  const services = {
    dsBotPlugins: {
      registerPlugin(spec) {
        descriptor = spec
        return () => { pluginDisposed = true }
      },
    },
    connection,
  }
  const scope = {
    get: name => services[name],
    connection,
    effect(execute, label) {
      effectLabel = label
      const dispose = execute()
      effects.push(dispose)
      return dispose
    },
  }
  const ctx = {
    inject(names, callback) {
      assert.deepEqual(names, ['dsBotPlugins', 'connection'])
      return callback(scope)
    },
  }

  mod.apply(ctx)
  assert.ok(descriptor, 'native DS Bot plugin was not registered')
  assert.equal(descriptor.id, 'dsbot-starboard-data')

  const disposers = []
  descriptor.mount({
    ctx,
    rt,
    onDispose: (dispose) => disposers.push(dispose),
  })
  assert.ok(route, 'the route was not registered through the injected connection service')
  assert.equal(route.path, '/api/dsbot-starboard/private-delegations')
  assert.deepEqual(route.methods, ['GET'])
  assert.equal(effectLabel, 'dsbot-starboard: private delegation route')

  const response = await route.fetch(new Request('http://localhost/api/dsbot-starboard/private-delegations'))
  assert.equal(response.status, 200)
  const body = await response.json()
  assert.equal(body.ok, true)
  assert.equal(body.value.length, 2)
  assert.equal(body.value.some((row) => row.callerBotId === 'p' || row.calleeBotId === 'p'), false)
  assert.equal(body.value[0].parentWorkId, body.value[1].parentWorkId)
  assert.equal(body.value[0].parentStatus, 'running')
  assert.deepEqual(new Set(body.value.map((row) => row.calleeBotId)), new Set(['b', 'c']))

  for (const dispose of disposers) dispose()
  for (const dispose of effects) if (typeof dispose === 'function') dispose()
  assert.equal(routeDisposed, true)
  console.log('PASS Starboard Host 通过官方 SDK 注册私聊委派只读路由')
  console.log('PASS 私聊扇出保留共同 parentWorkId')
  console.log('PASS Private Bot 的委派关系不进入公开路由')
})().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
