// Starboard 的 Host 半层：通过 DS Bot 官方插件 SDK 读取只读协调库，
// 不修改 DS Bot 源码，也不直接读取用户的 state.json 或数据库文件。
const PRIVATE_DELEGATIONS_ROUTE = '/api/dsbot-starboard/private-delegations'
const TERMINAL_STATUSES = new Set(['done', 'failed', 'stopped'])

function readPrivateDelegations(rt) {
  const db = typeof rt.existingCoordDb === 'function' ? rt.existingCoordDb() : rt.coordDb
  if (!db || typeof db.isClosed === 'function' && db.isClosed()) return []

  const rows = []
  for (const call of db.listCalls({ status: 'open', limit: 500 })) {
    // 0.4.9 widened the scope vocabulary to ['private', 'direct', 'room']: a call to a
    // Private Bot is 'private', an ordinary direct delegation stays 'direct'.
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
      parentStatus: parent.status,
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

// The route is a feature-owned Fetch route on the Connection carrier — the same surface
// DS Bot's own `POST /api/bot` route uses. It is not `ctx.webServer`: the DS Bot window
// loads over its own app:// scheme and reaches the Host through the Connection.
function delegationRouteHandler(rt) {
  return async () => {
    try {
      const value = readPrivateDelegations(rt)
      return new Response(JSON.stringify({ ok: true, value }), {
        status: 200,
        headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
      })
    } catch (error) {
      return new Response(JSON.stringify({
        ok: false,
        error: { code: 'starboard/private-delegations', message: String(error && error.message ? error.message : error) },
      }), { status: 500, headers: { 'content-type': 'application/json; charset=utf-8' } })
    }
  }
}

// `connection` must be declared in inject: reading an undeclared service throws, and
// Cordis swallows that throw, so the route silently never registers and every read 404s.
export function apply(ctx) {
  ctx.inject(['dsBotPlugins', 'connection'], (scope) => {
    const service = scope.get('dsBotPlugins')
    if (!service || typeof service.registerPlugin !== 'function') return undefined
    const connection = scope.connection ?? scope.get('connection')
    if (typeof connection?.fetch?.register !== 'function') {
      try { ctx.logger?.warn('dsbot-starboard: connection.fetch.register unavailable; private delegations disabled') } catch {}
      return undefined
    }

    const unregister = service.registerPlugin({
      id: 'dsbot-starboard-data',
      name: 'Starboard private delegation data',
      category: 'productivity',
      packageName: 'dsbot-starboard',
      supportsPerBot: false,
      mount(host) {
        const attach = () => connection.fetch.register({
          path: PRIVATE_DELEGATIONS_ROUTE,
          methods: ['GET'],
          requestBody: 'buffered',
          fetch: delegationRouteHandler(host.rt),
        })
        if (typeof scope.effect === 'function') scope.effect(attach, 'dsbot-starboard: private delegation route')
        else host.onDispose(attach())
      },
    })
    return () => unregister()
  })
}
