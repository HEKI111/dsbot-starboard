// Starboard 的 Host 半层：通过 DS Bot 官方插件 SDK 读取只读协调库，
// 不修改 DS Bot 源码，也不直接读取用户的 state.json 或数据库文件。
const PRIVATE_DELEGATIONS_ROUTE = '/api/dsbot-starboard/private-delegations'
const TERMINAL_STATUSES = new Set(['done', 'failed', 'stopped'])

function readPrivateDelegations(rt) {
  const db = typeof rt.existingCoordDb === 'function' ? rt.existingCoordDb() : rt.coordDb
  if (!db || typeof db.isClosed === 'function' && db.isClosed()) return []

  const rows = []
  for (const call of db.listCalls({ status: 'open', limit: 500 })) {
    if (call.visibleScope !== 'direct' || call.roomId != null) continue
    const parent = db.getWork(call.parentWorkId)
    const child = db.getWork(call.childWorkId)
    if (parent === undefined || child === undefined) continue
    if (TERMINAL_STATUSES.has(parent.status) || TERMINAL_STATUSES.has(child.status)) continue
    const caller = rt.botOf(call.callerBotId)
    const callee = rt.botOf(call.calleeBotId)
    if (caller === undefined || callee === undefined) continue
    if (caller.private === true || callee.private === true) continue
    rows.push({
      id: call.callId,
      parentWorkId: call.parentWorkId,
      childWorkId: call.childWorkId,
      callerBotId: call.callerBotId,
      calleeBotId: call.calleeBotId,
      status: child.status,
      deliveryStatus: call.deliveryStatus,
      title: child.title || '',
      parentTitle: parent.title || '',
      parentWorkRef: parent.workRef || null,
      childWorkRef: child.workRef || null,
      createdAt: call.createdAt,
      updatedAt: call.updatedAt,
    })
  }
  rows.sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id))
  return rows
}

function installPrivateDelegationRoute(host) {
  const ctx = host.ctx
  const rt = host.rt
  const dispose = ctx.connection.fetch.register({
    path: PRIVATE_DELEGATIONS_ROUTE,
    methods: ['GET'],
    requestBody: 'buffered',
    fetch: async () => {
      try {
        const value = readPrivateDelegations(rt)
        return new Response(JSON.stringify({ ok: true, value }), {
          status: 200,
          headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
        })
      } catch (error) {
        return new Response(JSON.stringify({
          ok: false,
          error: { code: 'starboard/private-delegations', message: String(error && error.message ? error.message : error) },
        }), { status: 500, headers: { 'content-type': 'application/json' } })
      }
    },
  })
  host.onDispose(dispose)
}

export function apply(ctx) {
  ctx.inject(['dsBotPlugins'], (scope) => {
    const service = scope.get('dsBotPlugins')
    if (!service || typeof service.registerPlugin !== 'function') return undefined

    const unregister = service.registerPlugin({
      id: 'dsbot-starboard-data',
      name: 'Starboard private delegation data',
      category: 'productivity',
      packageName: 'dsbot-starboard',
      supportsPerBot: false,
      mount(host) {
        installPrivateDelegationRoute(host)
      },
    })
    return () => unregister()
  })
}
