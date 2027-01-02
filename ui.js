// Starboard 外壳与数据接线。由 .build-client.cjs 内联进宿主模块工厂。
// 这里不能用 import/export：整段会原样内联。

const mark = (text) => {
  try { window.localStorage.setItem('__dsbotBoardProbe', String(text)) } catch {}
}

const REQUEST_TIMEOUT_MS = 8000

async function askApi(endpoint, payload) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  try {
    const res = await fetch('/api/bot', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ endpoint, payload: payload || {} }),
      signal: controller.signal,
    })
    const body = await res.json()
    if (!body || body.ok !== true) {
      const err = body && body.error ? body.error.code + ': ' + body.error.message : 'HTTP ' + res.status
      throw new Error(err)
    }
    return body.value || {}
  } catch (error) {
    if (error && error.name === 'AbortError') throw new Error('请求超时（' + REQUEST_TIMEOUT_MS / 1000 + 's）')
    throw error
  } finally {
    clearTimeout(timer)
  }
}

let BoardView = null
function ensureBoardView() {
  if (!BoardView) BoardView = createBoardView(React)
  return BoardView
}

function BrandMark({ size = 18 }) {
  return React.createElement('svg', {
    viewBox: '0 0 64 64', width: size, height: size,
    'aria-hidden': 'true', focusable: 'false', fill: 'none',
    stroke: 'currentColor', strokeWidth: 5.5, strokeLinecap: 'round',
    style: { display: 'block' },
  },
  React.createElement('path', { d: 'M32 17v13M32 30l-13 10M32 30l13 10' }),
  React.createElement('circle', { cx: 32, cy: 13, r: 7, fill: 'currentColor', stroke: 'none' }),
  React.createElement('circle', { cx: 18, cy: 50, r: 6, fill: 'currentColor', stroke: 'none' }),
  React.createElement('circle', { cx: 46, cy: 50, r: 6, fill: 'currentColor', stroke: 'none' }))
}

// 入口按钮与页签标题跟随宿主变量；面板样式全部来自 board-view.js 的 hiveStyleText()。
// 热升级（如 0.2.4 → 0.3.x 不重启 DSH）时，旧版本遗留的 <style id="dsbot-board-chrome-style">
// 仍挂在 document.head 中，必须复用并覆盖其 textContent，绝不能因节点已存在而跳过更新。
function ensureBoardChromeStyle() {
  if (typeof document === 'undefined') return
  const nextCss = [
    hiveStyleText(),
    '.dsb-entry { background: transparent; color: var(--dsw-alias-text-secondary, rgba(20,20,20,.70)); transition: background-color .15s ease, color .15s ease, border-color .15s ease, transform .15s ease; }',
    '.dsb-entry:hover { background: var(--dsw-alias-surface-hover, rgba(119,119,119,.09)); color: var(--dsw-alias-text-primary, #141414); }',
    '.dsb-entry:active { transform: translateY(1px); }',
    '.dsb-entry:focus-visible { outline: 2px solid #4d6bfe; outline-offset: 2px; }',
    'html.dsbot-board-motion-off .dsb-entry { transition: none !important; }',
    '@media (prefers-reduced-motion: reduce) { .dsb-entry { transition: none !important; } }',
  ].join('\n')
  let style = typeof document.getElementById === 'function' ? document.getElementById('dsbot-board-chrome-style') : null
  if (!style) {
    style = document.createElement('style')
    style.id = 'dsbot-board-chrome-style'
    const host = document.head || document.documentElement
    if (host && typeof host.appendChild === 'function') host.appendChild(style)
  }
  if (style.textContent !== nextCss) style.textContent = nextCss
}

async function askState(args) {
  try {
    return await askApi('state', args)
  } catch (error) {
    if (args && args.since != null) {
      mark('state since fallback')
      return askApi('state', {})
    }
    throw error
  }
}

async function askPrivateDelegations() {
  try {
    const response = await fetch('/api/dsbot-starboard/private-delegations', {
      credentials: 'same-origin',
      headers: { accept: 'application/json' },
    })
    if (!response.ok) throw new Error('HTTP ' + response.status)
    const body = await response.json()
    if (!body || body.ok !== true) throw new Error('HTTP ' + response.status)
    return { items: listOf(body.value), unavailable: false }
  } catch (error) {
    mark('private-delegations unavailable ' + String(error && error.message ? error.message : error))
    return { items: [], unavailable: true }
  }
}

async function fetchActiveContext(activeRoomIds, privateBotIds, failed) {
  const pendingRooms = new Map()
  const pendingBots = new Map()
  const jobs = []

  for (const roomId of activeRoomIds) {
    jobs.push(askApi('room-chat', { roomId }).then(
      (value) => { pendingRooms.set(roomId, listOf(value.items)) },
      () => { failed.add('room:' + roomId); mark('room-chat fail ' + roomId) },
    ))
  }
  for (const botId of privateBotIds) {
    jobs.push(askApi('chat', { botId }).then(
      (value) => { pendingBots.set(botId, listOf(value.items)) },
      () => { failed.add('bot:' + botId); mark('chat fail ' + botId) },
    ))
  }

  await Promise.all(jobs)
  return { pendingRooms, pendingBots }
}

// 活跃取数：state 轻查询带 work/activity；只有活跃空间才拉 room-chat / chat。
// 稳态 unchanged 且 work/activity/私聊委派未变时跳过重建与 setSnap，彻底消灭每 6 秒无意义整树重绘；
// 页签隐藏时自动暂停轮询，切回立刻拉新。
function useGlobalBoard(active) {
  const [snap, setSnap] = React.useState({ phase: 'loading' })
  const revRef = React.useRef(null)
  const roomCache = React.useRef(new Map())
  const botCache = React.useRef(new Map())
  const botFetchedAt = React.useRef(new Map())
  const baseCache = React.useRef({ bots: [], rooms: [], models: [], defaultModel: '' })
  const privateSigRef = React.useRef('')
  const liveSigRef = React.useRef('')
  const lastCheckedRef = React.useRef(0)
  const [tick, setTick] = React.useState(0)

  React.useEffect(() => {
    if (!active) return undefined
    let alive = true
    let inFlight = false
    let seq = 0

    const pull = async () => {
      if (inFlight) return
      if (typeof document !== 'undefined' && document.hidden === true) return
      inFlight = true
      const mySeq = ++seq
      const failed = new Set()

      try {
        const args = {}
        if (revRef.current != null) args.since = revRef.current
        const [state, privateResult] = await Promise.all([
          askState(args),
          askPrivateDelegations(),
        ])
        if (!alive || mySeq !== seq) return

        const privateDelegations = listOf(privateResult && privateResult.items)
        const privateUnavailable = Boolean(privateResult && privateResult.unavailable === true)
        const base = boardBaseFromState(state, baseCache.current)
        const rooms = base.rooms
        const bots = base.bots
        const models = base.models || []
        const defaultModel = base.defaultModel || ''
        const work = { ...(state.work || {}), privateDelegations }
        const activity = state.activity || {}
        const revision = state.revision
        if (state.unchanged !== true) baseCache.current = base
        const privateSignature = JSON.stringify(privateDelegations)
        const privateChanged = privateSigRef.current !== privateSignature
        privateSigRef.current = privateSignature
        const changed = state.unchanged !== true || revRef.current == null || privateChanged
        const activeRoomIds = activeRoomIdsOf(work)
        const botAliases = boardBotIdAliases(bots)
        const activeBotIds = activeBotIdsOf(work, activity)
          .map((botId) => resolveBoardBotId(botId, botAliases))
          .filter(Boolean)
        const privateBotIds = activeBotIds.filter((botId) => {
          const shortId = botId.replace(/^session-/, '')
          const info = (work.bots && work.bots[botId]) || (work.bots && work.bots[shortId])
          return !(info && info.roomId)
        })

        if (!changed) {
          const missingRoomIds = activeRoomIds.filter((roomId) => !roomCache.current.has(roomId))
          const missingBotIds = privateBotIds.filter((botId) => !botCache.current.has(botId))
          if (missingRoomIds.length > 0 || missingBotIds.length > 0) {
            const loaded = await fetchActiveContext(
              missingRoomIds,
              missingBotIds,
              failed,
            )
            if (!alive || mySeq !== seq) return
            for (const [id, rows] of loaded.pendingRooms) roomCache.current.set(id, rows)
            const fetchedAt = Date.now()
            for (const [id, rows] of loaded.pendingBots) {
              botCache.current.set(id, rows)
              botFetchedAt.current.set(id, fetchedAt)
            }
          }

          const liveSig = JSON.stringify({ work, activity, privateUnavailable, missing: missingRoomIds.length + missingBotIds.length })
          const now = Date.now()
          lastCheckedRef.current = now
          if (liveSig === liveSigRef.current && missingRoomIds.length === 0 && missingBotIds.length === 0 && failed.size === 0) {
            // 稳态零变化：不构造新 board、不触发 React 重渲染，仅在之前有失败时清掉告警。
            setSnap((prev) => (prev.phase === 'ok' && (prev.failed || prev.error || prev.privateUnavailable !== privateUnavailable)
              ? { ...prev, lastChecked: now, failed: 0, error: undefined, privateUnavailable }
              : prev))
            mark('active steady rev=' + revision)
            return
          }
          liveSigRef.current = liveSig

          const roomItems = Object.fromEntries(roomCache.current)
          const botItems = Object.fromEntries(botCache.current)
          const board = buildActiveBoard({ bots, rooms, models, defaultModel, roomItems, botItems, work, activity })
          setSnap((prev) => (prev.phase === 'ok'
            ? { ...prev, board, work, activity, privateUnavailable, lastChecked: now, failed: failed.size, error: failed.size > 0 ? prev.error : undefined }
            : prev))
          mark('active unchanged rev=' + revision + ' groups=' + board.groups.length + ' nodes=' + board.nodes.length + ' failed=' + failed.size)
          return
        }

        // 多私聊 Bot 并行时节流单聊历史拉取：已有私聊委派直连且 15s 内刚拉过则复用缓存，避免 10+ Bot 每 6s 并发重拉
        const nowPre = Date.now()
        const delegatedIds = new Set()
        for (const call of privateDelegations) {
          if (call && call.callerBotId) delegatedIds.add(resolveBoardBotId(call.callerBotId, botAliases) || call.callerBotId)
          if (call && call.calleeBotId) delegatedIds.add(resolveBoardBotId(call.calleeBotId, botAliases) || call.calleeBotId)
        }
        const botsToFetch = privateBotIds.filter((botId) => {
          if (!botCache.current.has(botId)) return true
          const lastAt = botFetchedAt.current.get(botId) || 0
          if (privateBotIds.length > 4 || delegatedIds.has(botId)) return (nowPre - lastAt) >= 15000
          return true
        })

        const loaded = await fetchActiveContext(
          activeRoomIds,
          botsToFetch,
          failed,
        )
        if (!alive || mySeq !== seq) return

        for (const [id, rows] of loaded.pendingRooms) roomCache.current.set(id, rows)
        const fetchedAt = Date.now()
        for (const [id, rows] of loaded.pendingBots) {
          botCache.current.set(id, rows)
          botFetchedAt.current.set(id, fetchedAt)
        }

        const roomItems = Object.fromEntries(roomCache.current)
        const botItems = Object.fromEntries(botCache.current)
        const board = buildActiveBoard({ bots, rooms, models, defaultModel, roomItems, botItems, work, activity })
        const now = Date.now()
        lastCheckedRef.current = now
        liveSigRef.current = JSON.stringify({ work, activity, privateUnavailable, missing: 0 })

        setSnap({
          phase: 'ok',
          rooms,
          bots,
          models,
          defaultModel,
          revision,
          board,
          work,
          activity,
          privateUnavailable,
          failed: failed.size,
          lastChecked: now,
          lastUpdated: now,
        })
        if (failed.size === 0) revRef.current = revision
        mark('active ok rooms=' + activeRoomIds.length + ' bots=' + activeBotIds.length +
          ' groups=' + board.groups.length + ' nodes=' + board.nodes.length +
          ' rev=' + revision + ' failed=' + failed.size)
      } catch (error) {
        if (!alive || mySeq !== seq) return
        const message = String(error && error.message ? error.message : error)
        setSnap((prev) => {
          if (prev.phase === 'ok') return { ...prev, failed: (prev.failed || 0) + 1, error: message }
          return { phase: 'error', message }
        })
        mark('active error ' + message)
      } finally {
        if (mySeq === seq) inFlight = false
      }
    }

    const onVisibility = () => {
      if (typeof document !== 'undefined' && document.hidden !== true) pull()
    }
    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      document.addEventListener('visibilitychange', onVisibility)
    }

    pull()
    const timer = setInterval(pull, 6000)
    return () => {
      alive = false
      clearInterval(timer)
      if (typeof document !== 'undefined' && typeof document.removeEventListener === 'function') {
        document.removeEventListener('visibilitychange', onVisibility)
      }
    }
  }, [active, tick])

  return [snap, () => setTick((value) => value + 1), () => lastCheckedRef.current]
}

const KIND = 'dsbot-starboard:main'
const THEME_KEY = '__dsbotBoardTheme'
const MOTION_KEY = '__dsbotBoardMotion'
const SCOPE_KEY = '__dsbotBoardScope'
const TELEMETRY_KEY = '__dsbotBoardTelemetry'

const themeUi = { name: 'dark', manual: false }
const themeListeners = new Set()

function hostTheme() {
  try {
    const root = document.documentElement
    const attr = (root.getAttribute('data-theme') || root.getAttribute('data-dsw-theme') || '').toLowerCase()
    if (attr === 'light' || attr === 'dark') return attr
    if (root.classList.contains('dark') || root.classList.contains('dsw-dark')) return 'dark'
    if (root.classList.contains('light') || root.classList.contains('dsw-light')) return 'light'
    if (document.body && document.body.hasAttribute('data-ds-dark-theme')) return 'dark'
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) return 'light'
  } catch (error) { /* 读不到就按深色 */ }
  return 'dark'
}

function readTheme() {
  try {
    const saved = window.localStorage.getItem(THEME_KEY)
    if (saved === 'light' || saved === 'dark') return { name: saved, manual: true }
  } catch (error) { /* 忽略存储失败 */ }
  return { name: hostTheme(), manual: false }
}

function setBoardTheme(next, persist = true) {
  themeUi.name = next
  themeUi.manual = persist
  if (persist) {
    try { window.localStorage.setItem(THEME_KEY, next) } catch (error) { /* 忽略存储失败 */ }
  }
  for (const listener of themeListeners) {
    try { listener(next) } catch (error) { /* 忽略单个订阅者 */ }
  }
}

const initialTheme = readTheme()
themeUi.name = initialTheme.name
themeUi.manual = initialTheme.manual

function useBoardTheme() {
  const [themeName, setThemeName] = React.useState(themeUi.name)
  React.useEffect(() => {
    const listener = (value) => setThemeName(value)
    themeListeners.add(listener)
    setThemeName(themeUi.name)

    const media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null
    const followHost = () => {
      let saved = null
      try { saved = window.localStorage.getItem(THEME_KEY) } catch (error) { /* 忽略 */ }
      if (saved === 'light' || saved === 'dark') return
      setBoardTheme(hostTheme(), false)
    }
    const observer = typeof MutationObserver !== 'undefined'
      ? new MutationObserver(followHost)
      : null
    if (observer) {
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme', 'data-dsw-theme'] })
      if (document.body) observer.observe(document.body, { attributes: true, attributeFilter: ['class', 'data-theme', 'data-ds-dark-theme'] })
    }
    if (media && media.addEventListener) media.addEventListener('change', followHost)

    return () => {
      themeListeners.delete(listener)
      if (observer) observer.disconnect()
      if (media && media.removeEventListener) media.removeEventListener('change', followHost)
    }
  }, [])
  const toggle = React.useCallback(() => {
    setBoardTheme(themeUi.name === 'dark' ? 'light' : 'dark')
  }, [])
  return [themeName, toggle, themeUi.manual]
}

function useBoardMotion() {
  const [motionOn, setMotionOn] = React.useState(() => {
    try { return window.localStorage.getItem(MOTION_KEY) !== 'off' } catch (error) { return true }
  })
  const toggle = React.useCallback(() => {
    setMotionOn((prev) => {
      const next = !prev
      try { window.localStorage.setItem(MOTION_KEY, next ? 'on' : 'off') } catch (error) { /* 忽略 */ }
      return next
    })
  }, [])
  return [motionOn, toggle]
}

function useBoardTelemetry() {
  const [telemetryOn, setTelemetryOn] = React.useState(() => {
    try { return window.localStorage.getItem(TELEMETRY_KEY) === 'on' } catch (error) { return false }
  })
  const toggle = React.useCallback(() => {
    setTelemetryOn((prev) => {
      const next = !prev
      try { window.localStorage.setItem(TELEMETRY_KEY, next ? 'on' : 'off') } catch (error) { /* 忽略 */ }
      return next
    })
  }, [])
  return [telemetryOn, toggle]
}

function localDayStartMs() {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
}

// 按需拉取各 Bot 的今日 Token 用量与活跃会话 run-stats；开关关闭时零请求。
function useBotTelemetry(active, enabled, bots, activeBotKey) {
  const [telemetry, setTelemetry] = React.useState({ byBot: {}, teamTotal: 0, loading: false, loaded: false })
  const botsRef = React.useRef(bots)
  botsRef.current = bots
  const sigRef = React.useRef('')

  React.useEffect(() => {
    if (!active || !enabled) return undefined
    let alive = true
    let inFlight = false
    let rescanTimer = 0

    const pullTelemetry = async () => {
      if (inFlight) return
      if (typeof document !== 'undefined' && document.hidden === true) return
      inFlight = true
      try {
        let timeZone
        try { timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone } catch (e) {}
        const activeIds = activeBotKey ? activeBotKey.split('|').filter(Boolean).slice(0, 8) : []
        const usageJob = askApi('usage', {
          ...(timeZone ? { timeZone } : {}),
          sinceMs: localDayStartMs(),
        }).catch(() => null)
        const runStatsJobs = activeIds.map((botId) => askApi('run-stats', { botId }).then(
          (value) => [botId, value],
          () => [botId, null],
        ))
        const [usageView, runEntries] = await Promise.all([usageJob, Promise.all(runStatsJobs)])
        if (!alive) return

        const currentBots = botsRef.current || []
        const usageSummary = summarizeUsageByBot(usageView, currentBots)
        const runMap = {}
        for (const [botId, values] of runEntries) {
          const parsed = summarizeRunStats(values)
          if (parsed) runMap[botId] = parsed
        }
        const merged = {}
        const allIds = new Set([...Object.keys(usageSummary.byBot), ...Object.keys(runMap)])
        let teamTotal = 0
        for (const botId of allIds) {
          const item = mergeBotTelemetry(usageSummary.byBot[botId], runMap[botId])
          if (item) {
            merged[botId] = item
            teamTotal += item.tokens
          }
        }
        const nextSig = JSON.stringify({ merged, teamTotal, loaded: true })
        if (nextSig !== sigRef.current) {
          sigRef.current = nextSig
          setTelemetry({ byBot: merged, teamTotal, loading: false, loaded: true })
        }
        if (usageView && usageView.scanning === true && !rescanTimer) {
          rescanTimer = setTimeout(() => { rescanTimer = 0; pullTelemetry() }, 3000)
        }
      } catch (error) {
        mark('telemetry fail ' + String(error && error.message ? error.message : error))
      } finally {
        inFlight = false
      }
    }

    setTelemetry((prev) => (prev.teamTotal === 0 && Object.keys(prev.byBot).length === 0 ? { ...prev, loading: true } : prev))
    pullTelemetry()
    const timer = setInterval(pullTelemetry, 16000)
    const onVisibility = () => {
      if (typeof document !== 'undefined' && document.hidden !== true) pullTelemetry()
    }
    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      document.addEventListener('visibilitychange', onVisibility)
    }
    return () => {
      alive = false
      clearInterval(timer)
      if (rescanTimer) clearTimeout(rescanTimer)
      if (typeof document !== 'undefined' && typeof document.removeEventListener === 'function') {
        document.removeEventListener('visibilitychange', onVisibility)
      }
    }
  }, [active, enabled, activeBotKey])

  return telemetry
}

function readScope() {
  try { return window.localStorage.getItem(SCOPE_KEY) || 'all' } catch (error) { return 'all' }
}

// 薄壳：只负责取数、主题/动效/遥测/筛选状态与宿主接线，视觉全部交给 BoardView。
function BoardBody({ active, themeName, onToggleTheme, themeVars, currentSessionId, onOpenSession }) {
  const [domVisible, setDomVisible] = React.useState(true)
  const effectiveActive = active !== false && domVisible
  const [snap, refresh, getLastChecked] = useGlobalBoard(effectiveActive)
  const [motionOn, toggleMotion] = useBoardMotion()
  const [telemetryOn, toggleTelemetry] = useBoardTelemetry()
  const [scope, setScope] = React.useState(readScope)

  const activeBotKey = React.useMemo(() => {
    if (snap.phase !== 'ok' || !snap.board || !snap.board.nodes) return ''
    return snap.board.nodes.filter((n) => !n.isUser).map((n) => n.id).sort().join('|')
  }, [snap.phase, snap.board])

  const telemetry = useBotTelemetry(effectiveActive && snap.phase === 'ok', telemetryOn, snap.bots, activeBotKey)

  React.useEffect(() => {
    if (!effectiveActive) return undefined
    document.documentElement.classList.toggle('dsbot-board-motion-off', !motionOn)
    return undefined
  }, [effectiveActive, motionOn])

  React.useEffect(() => {
    if (scope === 'all') return
    if (snap.phase === 'ok' && !snap.board.scopeOptions.some((item) => item.id === scope)) {
      setScope('all')
      try { window.localStorage.setItem(SCOPE_KEY, 'all') } catch (error) { /* 忽略 */ }
    }
  }, [scope, snap])

  const selectScope = (next) => {
    setScope(next)
    try { window.localStorage.setItem(SCOPE_KEY, next) } catch (error) { /* 忽略 */ }
  }

  return React.createElement(BoardView, {
    active: effectiveActive,
    phase: snap.phase,
    message: snap.message,
    board: snap.board,
    bots: snap.bots,
    models: snap.models,
    defaultModel: snap.defaultModel,
    telemetryOn,
    onToggleTelemetry: toggleTelemetry,
    telemetry,
    currentSessionId: currentSessionId || '',
    failed: snap.failed || 0,
    privateUnavailable: snap.privateUnavailable === true,
    lastChecked: snap.lastChecked,
    lastUpdated: snap.lastUpdated,
    getLastChecked,
    themeName,
    themeVars,
    onToggleTheme,
    motionOn,
    onToggleMotion: toggleMotion,
    scope,
    onSelectScope: selectScope,
    onRetry: refresh,
    onOpenSession: onOpenSession || openBotSession,
    onDomVisibleChange: setDomVisible,
  })
}

function NativeTabBody(props) {
  const [themeName, toggleTheme] = useBoardTheme()
  React.useEffect(() => { ensureBoardChromeStyle() }, [])
  const visible = props && typeof props.visible === 'boolean' ? props.visible : true
  const currentSessionId = props && props.sessionId ? String(props.sessionId) : ''
  return React.createElement(BoardBody, { active: visible, themeName, currentSessionId, onToggleTheme: toggleTheme })
}

function NativeTabTitle(props) {
  const visible = props && typeof props.visible === 'boolean' ? props.visible : true
  return React.createElement('div', {
    'data-dsbot-board-title': '',
    style: {
      display: 'flex', alignItems: 'center', gap: 6, height: '100%',
      padding: '0 4px', fontSize: 11,
      color: 'var(--dsw-alias-text-primary, #141414)', opacity: visible ? 1 : 0.6,
    },
  },
  React.createElement('span', { style: { display: 'inline-flex', color: 'var(--dsw-alias-text-secondary, rgba(20,20,20,.70))' } },
    React.createElement(BrandMark, { size: 13 })),
  React.createElement('span', { style: { fontWeight: 600 } }, 'Starboard'))
}

function makeEntry() {
  return function BoardEntry() {
    return React.createElement('button', {
      type: 'button',
      title: '打开Starboard',
      'aria-label': 'Starboard',
      'data-dsbot-board-entry': '1',
      onClick: () => {
        try {
          const service = window.__dsbotBoard__ || null
          if (service && typeof service.open === 'function') {
            service.open()
            mark('entry:clicked')
          } else {
            mark('entry:no-service')
          }
        } catch (error) {
          mark('entry:fail ' + String(error && error.message ? error.message : error))
        }
      },
      className: 'dsb-entry',
      style: {
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        width: 28, height: 28, padding: 0, borderRadius: 9,
        border: '1px solid transparent', cursor: 'pointer', flex: '0 0 auto',
      },
    }, React.createElement(BrandMark, { size: 16 }))
  }
}

function makeOpener() {
  return {
    open() {
      const right = opener.right
      if (!right) { mark('open:no-right'); return false }
      try {
        if (typeof right.openTab === 'function') { right.openTab(KIND); return true }
      } catch (error) {
        mark('open:openTab-fail ' + String(error && error.message ? error.message : error))
      }
      try {
        if (typeof right.focus === 'function') { right.focus(KIND); return true }
      } catch (error) {
        mark('open:focus-fail ' + String(error && error.message ? error.message : error))
      }
      return false
    },
  }
}

function findHostSessionButton(detail) {
  if (typeof document === 'undefined' || typeof document.querySelectorAll !== 'function') return null
  const info = detail || {}
  const isRoom = info.kind === 'room' || (Boolean(info.roomId) && !info.botId)
  const attr = isRoom ? 'data-room-id' : 'data-bot-id'
  const rawIds = isRoom
    ? [info.roomId, info.sessionId, info.key]
    : [info.botId, info.sessionId, info.key]
  const candidates = new Set()
  for (const raw of rawIds) {
    if (!raw) continue
    const text = String(raw)
    candidates.add(text)
    if (text.startsWith('session-')) candidates.add(text.slice(8))
    else candidates.add('session-' + text)
  }
  if (candidates.size === 0) return null
  const buttons = document.querySelectorAll('button[' + attr + ']')
  let fallback = null
  for (const btn of buttons) {
    const val = btn && typeof btn.getAttribute === 'function' ? btn.getAttribute(attr) : null
    if (!val || !candidates.has(val)) continue
    if (btn.classList && (btn.classList.contains('bt-tile') || btn.classList.contains('bt-row'))) return btn
    if (!fallback) fallback = btn
  }
  return fallback
}

const opener = makeOpener()
const BoardEntry = makeEntry()
let openBotSession = (detail) => { mark('open-session pending ' + JSON.stringify(detail || {})) }

const boardPlugin = {
  inject: ['slots'],
  apply(ctx) {
    mark('apply')
    ensureBoardChromeStyle()
    ensureBoardView()

    const workspaceRef = { current: null }
    try {
      const initialWs = ctx.get('uiWorkspace')
      if (initialWs) workspaceRef.current = initialWs
    } catch (error) { /* 异步挂载时稍后由 ctx.inject 捕获 */ }
    try {
      if (typeof ctx.inject === 'function') {
        ctx.inject(['uiWorkspace'], (injected) => {
          workspaceRef.current = injected && typeof injected.get === 'function' ? injected.get('uiWorkspace') : null
          return () => { workspaceRef.current = null }
        })
      }
    } catch (error) { /* 无 uiWorkspace 服务时保持 null */ }

    openBotSession = (detail) => {
      const info = detail || {}
      const targetId = info.sessionId || info.roomId || info.botId || info.key || ''
      if (!targetId || info.isUser || targetId === '__user__') return
      // 1. 优先命中 DS Bot 侧栏原会话按钮：自动走 DS Bot actions.openSession（清浮层 + 落到最新上下文分片）
      try {
        const hostBtn = findHostSessionButton(info)
        if (hostBtn && typeof hostBtn.click === 'function') {
          hostBtn.click()
          mark('open-session ok host-btn ' + targetId)
          return
        }
      } catch (error) {
        mark('open-session host-btn-fail ' + String(error && error.message ? error.message : error))
      }
      // 2. 兜底走 DSH 官方 uiWorkspace.openSession（侧栏收起或折叠时仍可用）
      try {
        const ws = workspaceRef.current || (typeof ctx.get === 'function' ? ctx.get('uiWorkspace') : null)
        if (ws && typeof ws.openSession === 'function') {
          ws.openSession(targetId)
          mark('open-session ok workspace ' + targetId)
          return
        }
      } catch (error) {
        mark('open-session fail ' + String(error && error.message ? error.message : error))
      }
      mark('open-session unavailable ' + targetId)
    }

    for (const slot of ['conversation.session.header.utilities', 'conversation.input.right']) {
      try {
        ctx.slots.inject(slot, () => ctx.slots.register({
          name: slot, id: 'dsbot-board:entry', order: 30,
          registrant: 'dsbot-starboard', inject: () => ({}),
        }, BoardEntry))
      } catch (error) {
        mark('apply:entry-fail ' + slot + ' ' + String(error && error.message ? error.message : error))
      }
    }
    mark('apply:entry')

    try {
      ctx.inject(['sidebarRightTabs', 'sidebarRight'], (injected) => {
        const tabs = injected.get('sidebarRightTabs')
        const right = injected.get('sidebarRight')
        opener.right = right
        window.__dsbotBoard__ = opener
        if (!tabs || typeof tabs.register !== 'function') {
          mark('apply:tabs-unavailable')
          return
        }

        const disposers = []
        try {
          disposers.push(tabs.register({
            id: KIND,
            kind: KIND,
            keepMounted: true,
            priority: 'extension',
            title: () => 'Starboard',
            guide: [{
              id: KIND,
              order: 45,
              title: () => 'Starboard',
              description: () => '全局查看谁派活给谁、谁在等回执，以及当前消息走到哪',
              icon: (props) => BrandMark({ size: props && props.size ? props.size : 16 }),
            }],
          }))
          disposers.push(ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
            name: 'sidebar.right.pane.tab', key: KIND, inject: (sessionId) => ({ sessionId }),
          }, NativeTabBody)))
          disposers.push(ctx.slots.inject('sidebar.right.pane.tab.title', () => ctx.slots.register({
            name: 'sidebar.right.pane.tab.title', key: KIND, inject: (sessionId) => ({ sessionId }),
          }, NativeTabTitle)))
          mark('apply:native-tab-ok')
        } catch (error) {
          mark('apply:native-tab-fail ' + String(error && error.message ? error.message : error))
          for (const dispose of disposers) { try { dispose() } catch (e) { /* 忽略清理失败 */ } }
          return
        }

        try {
          if (window.localStorage.getItem('__dsbotBoardNativeOpened:v4') !== '1') {
            window.localStorage.setItem('__dsbotBoardNativeOpened:v4', '1')
            opener.open()
            mark('apply:native-open-ok')
          }
        } catch (error) {
          mark('apply:native-open-fail ' + String(error && error.message ? error.message : error))
        }

        return () => {
          opener.right = null
          for (const dispose of disposers) { try { dispose() } catch (e) { /* 忽略清理失败 */ } }
        }
      })
    } catch (error) {
      mark('apply:native-inject-fail ' + String(error && error.message ? error.message : error))
    }
  },
}
