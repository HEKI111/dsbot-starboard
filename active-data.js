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
  for (const item of listOf(work.approvals)) {
    if (item && item.answerable !== false && item.botId) ids.add(item.botId)
  }
  for (const item of listOf(work.paused)) {
    if (item && item.botId) ids.add(item.botId)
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

// `state` 的 unchanged 回答只带实时 work/activity，不再重复 bots/rooms/models。
// 看板必须沿用上一次完整回答的清单，否则活跃 ID 会被误判为未知 Bot，模型目录也会丢失。
function boardBaseFromState(state, cached) {
  if (state && state.unchanged === true && cached) return cached
  const models = listOf(state && state.models)
  const defaultModel = (state && state.prefs && state.prefs.defaultBotModel)
    || (state && state.defaultModel)
    || (state && state.profileDefaultModel)
    || (cached && cached.defaultModel)
    || ''
  return {
    bots: listOf(state && state.bots),
    rooms: listOf(state && state.rooms),
    models: models.length > 0 ? models : listOf(cached && cached.models),
    defaultModel,
  }
}

function modelCatalogIndex(models) {
  const index = new Map()
  for (const entry of listOf(models)) {
    if (!entry || typeof entry !== 'object') continue
    if (entry.ref) index.set(String(entry.ref), entry)
    if (entry.id && !index.has(String(entry.id))) index.set(String(entry.id), entry)
  }
  return index
}

function stripModelProvider(ref) {
  const text = String(ref || '').trim()
  if (!text) return ''
  const slash = text.indexOf('/')
  return slash >= 0 ? text.slice(slash + 1) : text
}

function providerPrefixOf(ref) {
  const text = String(ref || '').trim()
  const slash = text.indexOf('/')
  return slash > 0 ? text.slice(0, slash) : ''
}

function compactModelLabel(name) {
  let text = stripModelProvider(name)
  if (!text) return ''
  // 去掉 "Step 5 · StepFun (China)" / "DeepSeek V4.1 Flash · Open Design" 中的中间点供应商后缀
  const dotIdx = text.indexOf(' · ')
  if (dotIdx >= 3) text = text.slice(0, dotIdx).trim()
  // 去掉冗长尾随括号里的供应商后缀，例如 "DeepSeek V4.1 Flash Eco (OpenDesign)" → "DeepSeek V4.1 Flash Eco"
  const trimmed = text.replace(/\s*\([^)]{2,36}\)\s*$/, '').trim()
  if (trimmed.length >= 4) text = trimmed
  return text
}

function resolveBotModel(bot, catalogIndex, defaultModel) {
  const rawRef = String(
    (bot && (bot.model || bot.appliedModel))
    || defaultModel
    || '',
  ).trim()
  const idx = catalogIndex instanceof Map ? catalogIndex : modelCatalogIndex(catalogIndex)
  const entry = rawRef ? (idx.get(rawRef) || idx.get(stripModelProvider(rawRef))) : null
  const engine = bot && typeof bot.engine === 'string' ? bot.engine.trim() : ''
  const fullName = String((entry && entry.name) || stripModelProvider(rawRef) || engine || '').trim()
  const provider = String((entry && entry.providerName) || providerPrefixOf(rawRef) || '').trim()
  return {
    ref: rawRef,
    name: fullName,
    short: compactModelLabel(fullName),
    provider,
    engine,
  }
}

function formatCompactTokens(count) {
  if (typeof count !== 'number' || !Number.isFinite(count) || count < 0) return ''
  if (count === 0) return '0'
  const trim = (value) => {
    const text = value >= 100 ? value.toFixed(0) : value >= 10 ? value.toFixed(1) : value.toFixed(2)
    return text.includes('.') ? text.replace(/\.?0+$/, '') : text
  }
  const units = [[1e9, 'B'], [1e6, 'M'], [1e3, 'K']]
  for (const [size, unit] of units) {
    if (count >= size * 0.9995) return trim(count / size) + unit
  }
  return String(Math.round(count))
}

function summarizeUsageByBot(usageView, bots) {
  const byBot = {}
  let teamTotal = 0
  if (!usageView || typeof usageView !== 'object') return { byBot, teamTotal }
  const owners = listOf(usageView.owners)
  const rows = listOf(usageView.rows)
  const aliases = boardBotIdAliases(bots)

  const ownerToBotId = new Map()
  owners.forEach((owner, index) => {
    if (!owner || owner.kind !== 'bot') return
    const rawId = owner.id || owner.key
    if (!rawId) return
    const canonical = resolveBoardBotId(rawId, aliases) || String(rawId)
    ownerToBotId.set(index, canonical)
  })

  for (const row of rows) {
    if (!Array.isArray(row) || row.length < 8) continue
    const botId = ownerToBotId.get(row[1])
    if (!botId) continue
    const rawIn = Number(row[4]) || 0
    const cacheRead = Number(row[5]) || 0
    const cacheWrite = Number(row[6]) || 0
    const output = Number(row[7]) || 0
    const calls = Number(row[8]) || 0
    const input = rawIn + cacheWrite
    const total = input + cacheRead + output
    if (total <= 0 && calls <= 0) continue
    let acc = byBot[botId]
    if (!acc) {
      acc = { total: 0, input: 0, cacheRead: 0, output: 0, calls: 0, cacheHitPct: 0 }
      byBot[botId] = acc
    }
    acc.total += total
    acc.input += input
    acc.cacheRead += cacheRead
    acc.output += output
    acc.calls += calls
    teamTotal += total
  }
  for (const acc of Object.values(byBot)) {
    const prompt = acc.input + acc.cacheRead
    acc.cacheHitPct = prompt > 0 ? Math.round((acc.cacheRead / prompt) * 100) : 0
  }
  return { byBot, teamTotal }
}

function summarizeRunStats(values) {
  if (!values || typeof values !== 'object') return null
  const usage = values.tokenUsage
  const pressure = values.contextPressure
  const stats = values.sessionStats
  const rawIn = Number(usage && usage.uncachedInputTokens) || 0
  const cacheRead = Number(usage && usage.cacheReadTokens) || 0
  const cacheWrite = Number(usage && usage.cacheWriteTokens) || 0
  const output = Number(usage && usage.outputTokens) || 0
  const input = rawIn + cacheWrite
  const sessionTokens = input + cacheRead + output
  const prompt = input + cacheRead
  const cacheHitPct = prompt > 0 ? Math.round((cacheRead / prompt) * 100) : 0

  let contextPct = null
  let contextUsed = null
  let contextWindow = null
  const used = pressure && (pressure.projectedTokens != null ? pressure.projectedTokens : pressure.pressureTokens)
  if (typeof used === 'number' && Number.isFinite(used) && pressure && pressure.contextWindow > 0) {
    contextUsed = used
    contextWindow = pressure.contextWindow
    contextPct = Math.min(100, Math.round((used / pressure.contextWindow) * 100))
  }
  let tokPerSec = null
  if (stats && stats.decodeMs > 0 && stats.decodeTokens > 0) {
    const speed = stats.decodeTokens / (stats.decodeMs / 1000)
    tokPerSec = speed >= 10 ? Math.round(speed) : Math.round(speed * 10) / 10
  }
  if (sessionTokens <= 0 && contextPct == null && tokPerSec == null) return null
  return { sessionTokens, input, cacheRead, output, cacheHitPct, contextPct, contextUsed, contextWindow, tokPerSec }
}

function mergeBotTelemetry(usageEntry, runEntry) {
  if (!usageEntry && !runEntry) return null
  const todayTokens = usageEntry ? usageEntry.total : 0
  const sessionTokens = runEntry ? runEntry.sessionTokens : 0
  const tokens = Math.max(todayTokens, sessionTokens)
  const useSessionBreakdown = sessionTokens > todayTokens && runEntry
  const input = useSessionBreakdown ? runEntry.input : (usageEntry ? usageEntry.input : (runEntry ? runEntry.input : 0))
  const cacheRead = useSessionBreakdown ? runEntry.cacheRead : (usageEntry ? usageEntry.cacheRead : (runEntry ? runEntry.cacheRead : 0))
  const output = useSessionBreakdown ? runEntry.output : (usageEntry ? usageEntry.output : (runEntry ? runEntry.output : 0))
  const prompt = input + cacheRead
  return {
    tokens,
    todayTokens,
    sessionTokens,
    input,
    cacheRead,
    output,
    calls: usageEntry ? usageEntry.calls : 0,
    cacheHitPct: prompt > 0 ? Math.round((cacheRead / prompt) * 100) : 0,
    contextPct: runEntry ? runEntry.contextPct : null,
    contextUsed: runEntry ? runEntry.contextUsed : null,
    contextWindow: runEntry ? runEntry.contextWindow : null,
    tokPerSec: runEntry ? runEntry.tokPerSec : null,
  }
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
  const catalogIndex = modelCatalogIndex(snapshot.models)
  const defaultModel = snapshot.defaultModel || ''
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
  const approvalByBot = new Map()
  for (const item of listOf(work.approvals)) {
    if (!item || item.answerable === false || !item.botId) continue
    const canonicalId = resolveBoardBotId(item.botId, botAliases)
    if (!canonicalId || !botById.has(canonicalId)) continue
    const reasonText = (item.detail && item.detail.text)
      || (item.displayReason && (item.displayReason.zh || item.displayReason.en))
      || item.reason
      || ''
    approvalByBot.set(canonicalId, {
      id: item.id || '',
      tool: item.tool ? String(item.tool) : '',
      text: String(reasonText).trim(),
      ...(item.roomId ? { roomId: item.roomId } : {}),
    })
    markActive(canonicalId, {
      status: 'approval',
      ...(item.roomId ? { roomId: item.roomId } : {}),
      ...(item.tool ? { tool: item.tool } : {}),
      ...(reasonText ? { note: String(reasonText).trim() } : {}),
    }, false, true)
  }
  for (const item of listOf(work.paused)) {
    if (!item || !item.botId) continue
    const canonicalId = resolveBoardBotId(item.botId, botAliases)
    if (!canonicalId || !botById.has(canonicalId)) continue
    if (!approvalByBot.has(canonicalId)) {
      approvalByBot.set(canonicalId, {
        id: item.id || '',
        tool: '',
        text: item.status === 'needs_verification' ? '暂停待核验' : '任务已暂停',
      })
    }
    markActive(canonicalId, { status: 'approval' }, true)
  }
  for (const [botId, status] of Object.entries(activity)) {
    if (status !== 'working' && status !== 'thinking' && status !== 'waiting' && status !== 'alert') continue
    // DS Bot 宿主用 activity='alert' 表示等待用户确认/批准（turns.js approvalsView），不是失败出错；
    // 真实故障由 bot.blocked / bot.failed 表达。
    const mapped = status === 'alert' ? 'approval' : status
    markActive(botId, { status: mapped }, false, true)
  }
  for (const call of privateDelegations) {
    const callerStatus = call.parentStatus === 'waiting' ? 'waiting' : 'working'
    const calleeHeld = call.status === 'needs_verification' || call.status === 'paused'
    const calleeStatus = calleeHeld ? 'approval' : (call.status === 'waiting' ? 'waiting' : 'working')
    if (calleeHeld) {
      const calleeCanonical = resolveBoardBotId(call.calleeBotId, botAliases)
      if (calleeCanonical && !approvalByBot.has(calleeCanonical)) {
        approvalByBot.set(calleeCanonical, {
          id: call.id || '',
          tool: '',
          text: call.status === 'needs_verification' ? '暂停待核验' : '任务已暂停',
        })
      }
    }
    markActive(call.callerBotId, { status: callerStatus }, true)
    markActive(call.calleeBotId, { status: calleeStatus }, true)
  }
  for (const [ownerId, info] of Object.entries(waiting)) {
    markActive(ownerId, { status: 'waiting' }, false, true)
    for (const targetId of listOf(info.bots)) markActive(targetId, { status: 'working' }, true)
    for (const callerId of listOf(info.for)) markActive(callerId, { status: 'working' }, true)
  }

  if (active.size === 0) {
    return {
      groups: [], nodes: [], messages: [], scopeOptions: [], activeCount: 0, waitingCount: 0, approvalCount: 0,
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
      parentTitle: call.parentTitle || '',
      title: call.title || '',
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
    const info = active.get(botId)
    const approval = approvalByBot.get(botId) || null
    const model = resolveBotModel(bot, catalogIndex, defaultModel)
    const name = bot?.name || botId
    return {
      id: botId,
      key: botId,
      ...(bot && bot.sessionId ? { sessionId: String(bot.sessionId) } : {}),
      name,
      color: look.color,
      shape: look.shape,
      failed: bot?.blocked !== undefined || bot?.failed === true || info.status === 'failed',
      activeStatus: info.status,
      ...(approval ? { approval } : {}),
      ...(info.since != null ? { since: info.since } : {}),
      ...(info.tool ? { tool: String(info.tool) } : {}),
      ...(info.note ? { note: String(info.note) } : {}),
      ...(model.name ? { model: model.name, modelShort: model.short, modelRef: model.ref } : {}),
      ...(model.provider ? { providerName: model.provider } : {}),
      ...(model.engine ? { engine: model.engine } : {}),
      ...(look.image ? { avatar: { image: look.image } } : {}),
      coord: false,
    }
  }

  const groups = []
  for (const component of components.values()) {
    const memberIds = new Set(component)
    const memberNames = new Set(component.map((id) => botById.get(id)?.name).filter(Boolean))
    const componentPrivateLinks = privateLinks.filter((link) => memberIds.has(link.from) && memberIds.has(link.to))
    const privateCalleeIds = new Set(componentPrivateLinks.map((link) => link.to))
    // 多跳私聊链（如 Chief → Q6 → Q7）优先取真正 DAG 根发起人作为主控与标题归属
    const rootPrivateLink = componentPrivateLinks.find((link) => !privateCalleeIds.has(link.from)) || componentPrivateLinks[0] || null
    const roomIds = [...roomGroups.entries()]
      .filter(([, ids]) => ids.some((id) => memberIds.has(id)))
      .map(([roomId]) => roomId)
    let label = ''
    if (roomIds.length === 1) label = roomById.get(roomIds[0])?.name || roomIds[0]
    else if (roomIds.length > 1) label = (roomById.get(roomIds[0])?.name || roomIds[0]) + ' +' + (roomIds.length - 1)
    else if (rootPrivateLink?.parentTitle) label = rootPrivateLink.parentTitle
    else if (componentPrivateLinks.length === 1 && rootPrivateLink?.title) {
      const rawTitle = String(rootPrivateLink.title).trim()
      label = rawTitle.length > 28 ? rawTitle.slice(0, 27) + '…' : rawTitle
    } else if (componentPrivateLinks.length > 1 && rootPrivateLink) {
      const caller = botById.get(rootPrivateLink.from)
      label = (caller?.name || rootPrivateLink.from) + ' · 派活协作'
    } else {
      const primary = component.map((id) => botById.get(id)).filter(Boolean)
        .sort((a, b) => a.name.localeCompare(b.name))[0]
      label = (primary?.name || component[0]) + ' · 协作'
    }
    const privateTaskId = rootPrivateLink?.parentWorkId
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
      : rootPrivateLink?.from || component.find((id) => waitLinks.some((link) => link.from === id)) || component[0]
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
    const primaryRoomId = roomIds.length === 1 ? roomIds[0] : null
    const primaryRoom = primaryRoomId ? roomById.get(primaryRoomId) : null
    const roomSessionId = primaryRoom ? (primaryRoom.sessionId || primaryRoom.id) : null
    groups.push({
      id: groupId,
      label,
      nodes,
      messages,
      coordId,
      ...(primaryRoomId ? { roomId: primaryRoomId, roomSessionId: roomSessionId || primaryRoomId } : {}),
    })
  }

  groups.sort((a, b) => a.label.localeCompare(b.label))
  const scopeOptions = groups.map((group) => ({ id: group.id, label: group.label }))
  const nodes = groups.flatMap((group) => group.nodes)
  const messages = groups.flatMap((group) => group.messages)
  const waitingCount = nodes.filter((node) => node.activeStatus === 'waiting').length
  const approvalCount = nodes.filter((node) => node.activeStatus === 'approval').length
  return {
    groups, nodes, messages, scopeOptions, activeCount: active.size, waitingCount, approvalCount,
  }
}
