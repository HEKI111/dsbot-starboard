// 全局聚合：把「所有群」+「所有 Bot 私聊」的协作拼成一条统一事件流。
// 由 .build-client.cjs 内联；不能有 import/export。

// 一个会话的一条消息 → 统一事件。
// source 字段来自 room-chat / chat 的行：{ id, kind, botId, name, text, time, sessionId, turn, messageId }
function toBoardEvent(row, ctx) {
  const kind = String(pick(row, ['kind'], 'message'))
  const text = String(pick(row, ['text', 'body'], ''))
  const botId = String(pick(row, ['botId', 'bot', 'fromId'], '') || '')
  const name = pick(row, ['name', 'who'], '') || ''
  const seq = pick(row, ['seq'], null)
  const mid = pick(row, ['messageId', 'id'], null)
  const isUser = kind === 'user' || (!botId && /^user$/i.test(name))
  return {
    key: ctx.scope + '|' + (mid == null ? ctx.i : mid),
    scope: ctx.scope,          // 'room:<id>' 或 'bot:<id>'
    scopeLabel: ctx.scopeLabel,
    kind,
    botId,
    name: isUser ? 'User' : name,
    isUser,
    text,
    time: pick(row, ['time', 'at'], null),
    turn: pick(row, ['turn'], null),
    messageId: mid,
    seq: seq == null ? ctx.i : seq,
    order: ctx.order + ctx.i,  // 跨会话的稳定排序：先群后私聊，各自按行序
  }
}

// @ 提及：从文本里解析出被叫到的名字，供画边使用。
// 关键：名字允许含空格（Lead Bot、Software Engineer），所以不能按空白切词。
// 做法是「长名字优先」在原文里直接找 @名字，找到多长的就吃多长，剩下才按短名匹配。
function mentionsOf(text, names) {
  const out = []
  const source = String(text || '')
  const list = (names || []).filter(Boolean)
  if (!list.length) return out
  // 长的排前面：@Software Engineer 必须先于 @Software 被吃掉。
  const ordered = list.slice().sort((a, b) => b.length - a.length)
  let rest = source
  for (const name of ordered) {
    const token = '@' + name
    if (!rest.includes(token)) continue
    // 还要求后面不是紧跟一个会把它变成更长名字的字符。
    let idx = rest.indexOf(token)
    let taken = 0
    while (idx >= 0) {
      const after = rest.charAt(idx + token.length)
      const isBoundary = !after || /[\s@，,。:：;；!！?？、.]/.test(after)
      if (isBoundary) {
        out.push(name)
        taken++
        rest = rest.slice(0, idx) + rest.slice(idx + token.length)
      }
      idx = rest.indexOf(token, idx + 1)
      if (idx < 0) break
    }
    if (taken) continue
  }
  return out
}

// 头像派生统一走 characters-view.js 的 hostLookOf()（与宿主 ds-bot 的 lookOf() 同一套 id 哈希），
// 以前那套"按名字派生 + localStorage 注册表避让"会让同一个 bot 在看板和宿主列表里长成两只，已整体废弃。

// 全局快照 → 组件输入（nodes + messages）。
// snapshot: { bots, rooms, roomItems: {roomId: rows}, botItems: {botId: rows} }
function buildGlobalBoard(snapshot, opts) {
  const options = opts || {}
  const includePrivate = options.includePrivate !== false
  const bots = listOf(snapshot.bots)
  const rooms = listOf(snapshot.rooms)
  const roomItems = snapshot.roomItems || {}
  const botItems = snapshot.botItems || {}

  const botById = new Map(bots.map((b) => [b.id, b]))
  const events = []
  let order = 0

  for (const room of rooms) {
    const rows = listOf(roomItems[room.id])
    const label = room.name || room.id
    rows.forEach((row, i) => {
      events.push(toBoardEvent(row, { scope: 'room:' + room.id, scopeLabel: label, order, i }))
    })
    order += rows.length
  }
  if (includePrivate) {
    for (const bot of bots) {
      const rows = listOf(botItems[bot.id])
      if (!rows.length) continue
      const label = (bot.name || bot.id) + ' · 私聊'
      rows.forEach((row, i) => {
        events.push(toBoardEvent(row, { scope: 'bot:' + bot.id, scopeLabel: label, order, i }))
      })
      order += rows.length
    }
  }
  // 排序必须按消息时间，不能按「先群后私聊」的遍历顺序：
  // 否则一条更旧的私聊会拿到更大的下标，被当成当前消息，回放和状态全错。
  // 没有时间戳的（或时间相同）才用遍历顺序兜底。
  const timeOf = (e) => {
    const t = e.time
    if (typeof t === 'number' && Number.isFinite(t)) return t
    if (typeof t === 'string') {
      const parsed = Date.parse(t)
      if (Number.isFinite(parsed)) return parsed
    }
    return null
  }
  events.sort((a, b) => {
    const ta = timeOf(a), tb = timeOf(b)
    if (ta != null && tb != null && ta !== tb) return ta - tb
    // 一方没有时间：保持遍历顺序（不能把未知时间当成最早）。
    if (ta == null && tb != null) return a.order - b.order
    if (tb == null && ta != null) return a.order - b.order
    return a.order - b.order
  })

  // 节点：所有发过言或只被提及的 Bot + User。空会话且未被提及的 Bot 不占版面。
  const seen = new Set()
  for (const event of events) if (event.botId) seen.add(event.botId)
  const hasUser = events.some((event) => event.isUser)
  // 提及候选必须包含 User：Bot 回 @User 也是一条协作边，漏了它这条边就消失了。
  const names = bots.map((bot) => bot.name).filter(Boolean)
  if (hasUser) names.push('User')
  const mentionedNames = new Set()
  for (const event of events) {
    for (const target of mentionsOf(event.text, names)) mentionedNames.add(target)
  }
  for (const bot of bots) {
    if (bot.name && mentionedNames.has(bot.name)) seen.add(bot.id)
  }

  const nodes = []
  for (const id of seen) {
    const bot = botById.get(id)
    if (!bot) continue
    // 头像三件套一律走 hostLookOf：跟宿主 ds-bot 的 lookOf() 同一套派生。
    const look = hostLookOf(bot)
    const botName = bot.name || String(id).slice(0, 8)
    nodes.push({
      id, key: id,
      name: botName,
      color: look.color,
      shape: look.shape,
      failed: bot.blocked !== undefined || bot.failed === true,
      ...(look.image ? { avatar: { image: look.image } } : {}),
      coord: false,
    })
  }
  if (hasUser) nodes.push({ id: '__user__', key: '__user__', name: 'User', isUser: true })

  // 主控：发出最多跨 Bot 指令的那个，标 coord。
  const askCount = new Map()
  for (const e of events) {
    if (!e.botId) continue
    const targets = mentionsOf(e.text, names)
    if (targets.length) askCount.set(e.botId, (askCount.get(e.botId) || 0) + targets.length)
  }
  let topId = null, topCount = 0
  for (const [id, count] of askCount) if (count > topCount) { topId = id; topCount = count }
  for (const node of nodes) node.coord = node.id === topId

  // 消息：seq 必须是全局顺序，不能沿用会话内序号——否则新私聊的 seq=0 会排到老群 seq=100 前面，
  // 回放和当前边都会错。原始序号另存 sourceSeq。
  const messages = events.map((e, i) => ({
    seq: i,
    sourceSeq: e.seq,
    who: e.name,
    botId: e.botId,
    text: e.text,
    // @ 解析对所有人一视同仁：User 也在候选里，Bot 回 @User 才不会丢边。
    to: mentionsOf(e.text, names),
    scope: e.scope,
    scopeLabel: e.scopeLabel,
    time: e.time,
  }))

  const scopeOptions = []
  const scopeIds = new Set()
  for (const event of events) {
    if (scopeIds.has(event.scope)) continue
    scopeIds.add(event.scope)
    scopeOptions.push({ id: event.scope, label: event.scopeLabel })
  }

  return {
    nodes,
    messages,
    scopes: [...new Set(events.map((event) => event.scopeLabel))],
    scopeOptions,
  }
}
