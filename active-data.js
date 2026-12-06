// 活跃任务聚合：只把正在工作或等待协作的 Bot 放进看板，并按任务连成独立图簇。
// 数据来自 state.work / state.activity；聊天记录只取活跃空间最近的上下文。

function activeBoardTime(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string') {
    const parsed = Date.parse(value)
    if (Number.isFinite(parsed)) return parsed
  }
  return null
}

function activeRoomIdsOf(work) {
  const ids = new Set(Object.keys(work.rooms || {}))
  for (const info of Object.values(work.bots || {})) if (info.roomId) ids.add(info.roomId)
  for (const roomId of listOf(work.activeRooms)) ids.add(roomId)
  for (const info of Object.values(work.waiting || {})) {
    for (const item of listOf(info.waits)) if (item.room) ids.add(item.room)
  }
  return [...ids]
}

function activeBotIdsOf(work, activity) {
  const ids = new Set(Object.keys(work.bots || {}))
  for (const items of Object.values(work.rooms || {})) {
    for (const item of listOf(items)) if (item.botId) ids.add(item.botId)
  }
  for (const [botId, status] of Object.entries(activity || {})) {
    if (status === 'working' || status === 'thinking' || status === 'waiting' || status === 'alert') ids.add(botId)
  }
  for (const call of listOf(work.privateDelegations)) {
    if (call.callerBotId) ids.add(call.callerBotId)
    if (call.calleeBotId) ids.add(call.calleeBotId)
  }
  for (const [ownerId, info] of Object.entries(work.waiting || {})) {
    ids.add(ownerId)
    for (const targetId of listOf(info.bots)) ids.add(targetId)
    for (const callerId of listOf(info.for)) ids.add(callerId)
  }
  return [...ids]
}

function boardBotIdAliases(bots) {
  const aliases = new Map()
  for (const bot of listOf(bots)) {
    const id = String(bot.id || '')
    if (!id) continue
    aliases.set(id, id)
    aliases.set(id.replace(/^session-/, ''), id)
  }
  return aliases
}

function resolveBoardBotId(id, aliases) {
  if (id == null) return null
  return aliases.get(String(id)) || null
}

// `state` 的 unchanged 回答只带实时 work/activity，不再重复 bots/rooms。
// 看板必须沿用上一次完整回答的清单，否则活跃 ID 会被误判为未知 Bot。
function boardBaseFromState(state, cached) {
  if (state && state.unchanged === true && cached) return cached
  return { bots: listOf(state && state.bots), rooms: listOf(state && state.rooms) }
}

function buildActiveBoard(snapshot, opts) {
  const options = opts || {}
  const bots = listOf(snapshot.bots)
  const rooms = listOf(snapshot.rooms)
  const roomItems = snapshot.roomItems || {}
  const botItems = snapshot.botItems || {}
  const work = snapshot.work || {}
  const activity = snapshot.activity || {}
  const waiting = work.waiting || {}
  const privateDelegations = listOf(work.privateDelegations)
  const botById = new Map(bots.map((bot) => [bot.id, bot]))
  const botAliases = boardBotIdAliases(bots)
  const roomById = new Map(rooms.map((room) => [room.id, room]))
  const active = new Map()

  function markActive(botId, info, preserveStatus = false, authoritative = false) {
    const canonicalId = resolveBoardBotId(botId, botAliases)
    if (!canonicalId || !botById.has(canonicalId)) return
    const previous = active.get(canonicalId)
    const previousAuthoritative = previous && previous.authoritative === true
    const next = { ...(previous || {}) }
    for (const [key, value] of Object.entries(info)) {
      if (value !== undefined) next[key] = value
    }
    if (preserveStatus && previousAuthoritative) next.status = previous.status
    else if (info.status !== undefined) next.status = info.status
    else if (!next.status) next.status = 'working'
    next.authoritative = authoritative || previousAuthoritative
    active.set(canonicalId, next)
  }

  for (const [botId, info] of Object.entries(work.bots || {})) {
    markActive(botId, {
      status: 'working',
      roomId: info.roomId,
      since: info.since,
      tool: info.tool,
      note: info.note,
    })
  }
  for (const [roomId, items] of Object.entries(work.rooms || {})) {
    for (const item of listOf(items)) {
      markActive(item.botId, {
        status: 'working',
        roomId,
        since: item.since,
        tool: item.tool,
        note: item.note,
      })
    }
  }
  for (const [botId, status] of Object.entries(activity)) {
    if (status !== 'working' && status !== 'thinking' && status !== 'waiting' && status !== 'alert') continue
    markActive(botId, { status: status === 'alert' ? 'failed' : status }, false, true)
  }
  for (const call of privateDelegations) {
    markActive(call.callerBotId, { status: 'working' }, true)
    markActive(call.calleeBotId, { status: 'working' }, true)
  }
  for (const [ownerId, info] of Object.entries(waiting)) {
    markActive(ownerId, { status: 'waiting' }, false, true)
    for (const targetId of listOf(info.bots)) markActive(targetId, { status: 'working' }, true)
    for (const callerId of listOf(info.for)) markActive(callerId, { status: 'working' }, true)
  }

  if (active.size === 0) {
    return {
      groups: [], nodes: [], messages: [], scopeOptions: [], activeCount: 0, waitingCount: 0,
    }
  }

  const parent = new Map([...active.keys()].map((id) => [id, id]))
  function find(id) {
    let current = id
    while (parent.get(current) !== current) current = parent.get(current)
    return current
  }
  function union(a, b) {
    if (!active.has(a) || !active.has(b) || a === b) return
    const rootA = find(a)
    const rootB = find(b)
    if (rootA !== rootB) parent.set(rootB, rootA)
  }

  const roomGroups = new Map()
  for (const [roomId, items] of Object.entries(work.rooms || {})) {
    const ids = listOf(items)
      .map((item) => resolveBoardBotId(item.botId, botAliases))
      .filter((id) => id && active.has(id))
    if (!ids.length) continue
    roomGroups.set(roomId, ids)
    for (const id of ids) union(ids[0], id)
  }
  for (const [botId, info] of active) {
    if (!info.roomId) continue
    const ids = roomGroups.get(info.roomId) || []
    if (!ids.includes(botId)) ids.push(botId)
    roomGroups.set(info.roomId, ids)
    for (const id of ids) union(ids[0], id)
  }

  const waitLinks = []
  for (const [rawOwnerId, info] of Object.entries(waiting)) {
    const ownerId = resolveBoardBotId(rawOwnerId, botAliases)
    if (!ownerId) continue
    for (const rawTargetId of listOf(info.bots)) {
      const targetId = resolveBoardBotId(rawTargetId, botAliases)
      if (!targetId || !active.has(targetId)) continue
      union(ownerId, targetId)
      waitLinks.push({ from: ownerId, to: targetId, scope: active.get(ownerId).roomId || 'bot:' + ownerId })
    }
    for (const rawCallerId of listOf(info.for)) {
      const callerId = resolveBoardBotId(rawCallerId, botAliases)
      if (!callerId || !active.has(callerId)) continue
      union(callerId, ownerId)
      waitLinks.push({ from: callerId, to: ownerId, scope: active.get(ownerId).roomId || 'bot:' + ownerId })
    }
    for (const item of listOf(info.waits)) {
      if (!item.room) continue
      for (const targetId of roomGroups.get(item.room) || []) {
        union(ownerId, targetId)
        waitLinks.push({ from: ownerId, to: targetId, scope: 'room:' + item.room })
      }
    }
  }

  const privateLinks = []
  for (const call of privateDelegations) {
    const callerId = resolveBoardBotId(call.callerBotId, botAliases)
    const calleeId = resolveBoardBotId(call.calleeBotId, botAliases)
    if (!callerId || !calleeId || !active.has(callerId) || !active.has(calleeId)) continue
    union(callerId, calleeId)
    privateLinks.push({
      from: callerId,
      to: calleeId,
      parentWorkId: call.parentWorkId || '',
      title: call.parentTitle || call.title || '',
      createdAt: call.createdAt,
    })
  }

  const events = []
  const activeRoomIds = new Set([...roomGroups.keys(), ...listOf(work.activeRooms)])
  for (const roomId of activeRoomIds) {
    const label = roomById.get(roomId)?.name || roomId
    listOf(roomItems[roomId]).slice(-60).forEach((row, index) => {
      events.push(toBoardEvent(row, { scope: 'room:' + roomId, scopeLabel: label, order: events.length, i: index }))
    })
  }
  for (const botId of active.keys()) {
    if (active.get(botId).roomId) continue
    const bot = botById.get(botId)
    const label = (bot?.name || botId) + ' · 私聊'
    listOf(botItems[botId]).slice(-60).forEach((row, index) => {
      events.push(toBoardEvent(row, { scope: 'bot:' + botId, scopeLabel: label, order: events.length, i: index }))
    })
  }

  for (const event of events) {
    if (event.botId) event.botId = resolveBoardBotId(event.botId, botAliases) || event.botId
  }

  const botNames = bots.map((bot) => bot.name).filter(Boolean)
  const activeNameToId = new Map()
  for (const botId of active.keys()) {
    const name = botById.get(botId)?.name
    if (name) activeNameToId.set(name, botId)
  }

  function eventBelongsToCurrentWork(event) {
    const time = activeBoardTime(event.time)
    if (time == null) return true
    const senderStart = event.botId ? activeBoardTime(active.get(event.botId)?.since) : null
    if (senderStart != null) return time >= senderStart
    const participantIds = [event.botId]
    for (const name of mentionsOf(event.text, botNames)) {
      const botId = activeNameToId.get(name)
      if (botId) participantIds.push(botId)
    }
    const startTimes = participantIds
      .map((botId) => activeBoardTime(active.get(botId)?.since))
      .filter((value) => value != null)
    if (!startTimes.length) return true
    return startTimes.some((start) => time >= start)
  }

  const relevantEvents = events.filter((event) => {
    if (!eventBelongsToCurrentWork(event)) return false
    if (event.isUser) return true
    if (active.has(event.botId)) return true
    return mentionsOf(event.text, botNames).some((name) => activeNameToId.has(name))
  })
  for (const event of relevantEvents) {
    if (!active.has(event.botId)) continue
    for (const name of mentionsOf(event.text, botNames)) {
      const targetId = activeNameToId.get(name)
      if (targetId) union(event.botId, targetId)
    }
  }

  const components = new Map()
  for (const botId of active.keys()) {
    const root = find(botId)
    if (!components.has(root)) components.set(root, [])
    components.get(root).push(botId)
  }

  function makeNode(botId) {
    const bot = botById.get(botId)
    // 头像三件套一律走 hostLookOf：跟宿主 ds-bot 的 lookOf() 同一套派生，看板和宿主列表必须是同一只。
    const look = hostLookOf(bot)
    const name = bot?.name || botId
    return {
      id: botId,
      key: botId,
      name,
      color: look.color,
      shape: look.shape,
      failed: bot?.blocked !== undefined || bot?.failed === true || active.get(botId).status === 'failed',
      activeStatus: active.get(botId).status,
      ...(look.image ? { avatar: { image: look.image } } : {}),
      coord: false,
    }
  }

  const groups = []
  for (const component of components.values()) {
    const memberIds = new Set(component)
    const memberNames = new Set(component.map((id) => botById.get(id)?.name).filter(Boolean))
    const componentPrivateLinks = privateLinks.filter((link) => memberIds.has(link.from) && memberIds.has(link.to))
    const roomIds = [...roomGroups.entries()]
      .filter(([, ids]) => ids.some((id) => memberIds.has(id)))
      .map(([roomId]) => roomId)
    let label = ''
    if (roomIds.length === 1) label = roomById.get(roomIds[0])?.name || roomIds[0]
    else if (roomIds.length > 1) label = (roomById.get(roomIds[0])?.name || roomIds[0]) + ' +' + (roomIds.length - 1)
    else if (componentPrivateLinks[0]?.title) label = componentPrivateLinks[0].title
    else {
      const primary = component.map((id) => botById.get(id)).filter(Boolean)
        .sort((a, b) => a.name.localeCompare(b.name))[0]
      label = (primary?.name || component[0]) + ' · 协作'
    }
    const privateTaskId = componentPrivateLinks[0]?.parentWorkId
    const groupId = roomIds.length === 1 ? 'room:' + roomIds[0] : 'task:' + (privateTaskId || component.slice().sort()[0])

    const groupEvents = relevantEvents.filter((event) => {
      if (event.isUser) return mentionsOf(event.text, [...memberNames]).some((name) => memberNames.has(name))
      if (memberIds.has(event.botId)) return true
      return mentionsOf(event.text, [...memberNames]).some((name) => memberNames.has(name))
    })
    const syntheticWaits = waitLinks
      .filter((link) => memberIds.has(link.from) && memberIds.has(link.to))
      .map((link, index) => ({
        seq: index,
        who: botById.get(link.from)?.name || link.from,
        botId: link.from,
        text: '',
        to: [botById.get(link.to)?.name || link.to],
        scope: groupId,
        scopeLabel: label,
        time: Date.now(),
        synthetic: true,
        relation: 'wait',
      }))
    const syntheticDelegations = componentPrivateLinks.map((link, index) => ({
      seq: syntheticWaits.length + index,
      who: botById.get(link.from)?.name || link.from,
      botId: link.from,
      text: '',
      to: [botById.get(link.to)?.name || link.to],
      scope: groupId,
      scopeLabel: label,
      time: link.createdAt || Date.now(),
      synthetic: true,
      relation: 'delegation',
      parentWorkId: link.parentWorkId,
    }))
    const allEvents = groupEvents.concat(syntheticWaits, syntheticDelegations).sort((a, b) => {
      const timeA = activeBoardTime(a.time)
      const timeB = activeBoardTime(b.time)
      if (timeA != null && timeB != null && timeA !== timeB) return timeA - timeB
      return a.seq - b.seq
    })

    const nodes = component.map(makeNode)
    if (groupEvents.some((event) => event.isUser)) {
      nodes.push({ id: '__user__', key: '__user__', name: 'User', isUser: true, activeStatus: 'user' })
    }
    const rawAdminId = roomIds.length === 1 ? roomById.get(roomIds[0])?.admin : null
    const roomAdminId = resolveBoardBotId(rawAdminId, botAliases)
    const coordId = roomAdminId && memberIds.has(roomAdminId)
      ? roomAdminId
      : componentPrivateLinks[0]?.from || component.find((id) => waitLinks.some((link) => link.from === id)) || component[0]
    for (const node of nodes) node.coord = node.id === coordId

    const messages = allEvents.map((event, index) => ({
      seq: index,
      sourceSeq: event.seq,
      who: event.name,
      botId: event.botId,
      text: event.text,
      to: event.synthetic ? event.to : mentionsOf(event.text, [...memberNames, 'User']),
      scope: groupId,
      scopeLabel: label,
      time: event.time,
      synthetic: event.synthetic === true,
      ...(event.relation ? { relation: event.relation } : {}),
      ...(event.parentWorkId ? { parentWorkId: event.parentWorkId } : {}),
    }))
    groups.push({ id: groupId, label, nodes, messages, coordId })
  }

  groups.sort((a, b) => a.label.localeCompare(b.label))
  const scopeOptions = groups.map((group) => ({ id: group.id, label: group.label }))
  const nodes = groups.flatMap((group) => group.nodes)
  const messages = groups.flatMap((group) => group.messages)
  const waitingCount = nodes.filter((node) => node.activeStatus === 'waiting').length
  return {
    groups, nodes, messages, scopeOptions, activeCount: active.size, waitingCount,
  }
}
