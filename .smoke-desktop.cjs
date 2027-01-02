// DS Bot Desktop 适配层回归：在无浏览器环境里装载 ui/index.js，
// 验证 dsBot.ui 入口、右栏 slot、主题样式与会话跳转桥接。
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { pathToFileURL } = require('node:url')

const dir = __dirname
const target = path.join(dir, 'ui', 'index.js')
const source = fs.readFileSync(target, 'utf8')
const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'ui', 'manifest.json'), 'utf8'))

const checks = [
  ['桌面入口导出 apply', source.includes('export { installDesktopPlugin as apply }')],
  ['注册原生右栏页签', source.includes("name: 'sidebar.right.pane.tab'") && source.includes("id: 'dsbot-starboard'")],
  ['使用 DS Bot Desktop 样式接口', source.includes('ctx.style(hiveStyleText())')],
  ['主题映射到 --bt-*', source.includes('desktopThemeVars') && source.includes('var(--bt-')],
  ['会话跳转使用 desktop actions', source.includes('actions.openSession')],
  ['兼容桌面 React 服务', source.includes('providedReact.useLayoutEffect || providedReact.useEffect')],
  ['不依赖 DSH 模块加载器', !source.includes('window.__ModuleLoader__')],
  ['drop-in manifest 正确', manifest.id === 'dsbot-starboard' && manifest.entry === './index.js'],
]
let failed = 0
for (const [label, ok] of checks) {
  console.log((ok ? 'PASS ' : 'FAIL ') + label)
  if (!ok) failed += 1
}

const store = new Map()
global.window = {
  localStorage: { getItem: (key) => store.get(key) || null, setItem: (key, value) => store.set(key, value) },
  matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
}
global.document = {
  documentElement: { getAttribute: () => null, classList: { contains: () => false } },
  body: { hasAttribute: () => false },
}

const fakeReact = {
  createElement: (type, props, ...children) => ({ type, props, children }),
  Fragment: 'Fragment',
  useState: (init) => [typeof init === 'function' ? init() : init, () => {}],
  useEffect: () => {},
  useMemo: (fn) => fn(),
  useCallback: (fn) => fn,
  useRef: () => ({ current: null }),
}

;(async () => {
  const mod = await import(pathToFileURL(target).href + '?smoke=' + Date.now())
  assert.equal(typeof mod.apply, 'function')
  let slot = null
  let css = ''
  const opened = []
  const ctx = {
    get: (name) => name === 'react' ? fakeReact : undefined,
    style: (text) => { css += text },
    slot: (spec, component) => { slot = { spec, component } },
  }
  mod.apply(ctx)
  assert.ok(slot, 'desktop slot was not registered')
  assert.equal(slot.spec.name, 'sidebar.right.pane.tab')
  assert.equal(slot.spec.id, 'dsbot-starboard')
  assert.equal(slot.spec.meta.label, 'Starboard')
  assert.ok(css.includes('.dsb-root'))
  const element = slot.component({ visible: true, active: true, actions: { openSession: (id) => opened.push(id) } })
  assert.equal(element.type.name, 'BoardBody')
  assert.equal(element.props.active, true)
  const hiddenElement = slot.component({ visible: false, active: false, actions: { openSession() {} } })
  assert.equal(hiddenElement.props.active, false)
  assert.ok(element.props.themeVars['--dsb-accent'].includes('var(--bt-accent'))
  assert.ok(element.props.themeVars['--dsb-stage-0'].includes('var(--bt-main'))
  element.props.onOpenSession({ botId: 'bot-a' })
  element.props.onOpenSession({ kind: 'room', roomId: 'room-1' })
  element.props.onOpenSession({ botId: '__user__', isUser: true })
  assert.deepEqual(opened, ['bot-a', 'room-1'])
  console.log('PASS 桌面适配层可装载并注册右栏页签')
  console.log('PASS 桌面主题变量、隐藏态停帧/停轮询与会话跳转桥接可用')

  store.set('__dsbotBoardTheme', 'light')
  const manualMod = await import(pathToFileURL(target).href + '?manual=' + Date.now())
  let manualSlot = null
  const manualCtx = {
    get: (name) => name === 'react' ? fakeReact : undefined,
    style: () => {},
    slot: (spec, component) => { manualSlot = { spec, component } },
  }
  manualMod.apply(manualCtx)
  const manualElement = manualSlot.component({ actions: { openSession() {} } })
  assert.equal(manualElement.props.themeName, 'light')
  assert.equal(manualElement.props.themeVars['--dsb-stage-0'], '#e6ebf4')
  assert.equal(manualElement.props.themeVars['--dsb-stage-0'].includes('var(--bt-'), false)
  console.log('PASS 手动切换主题使用明确的深浅色令牌')
  process.exitCode = failed === 0 ? 0 : 1
})().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
