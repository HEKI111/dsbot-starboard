// 构建产物审查：确认旧 Signal Fabric 视觉已撤下、新星轨蜂巢真的进了 client.js，
// 且宿主接线（双入口 / 原生右栏 / 会话跳转 / 主题动效持久化 / 取数容错）一条没丢。
//   node .verify-build.cjs
const fs = require('node:fs')
const path = require('node:path')
const source = fs.readFileSync(path.join(__dirname, 'client.js'), 'utf8')

const has = (needle) => source.includes(needle)
const checks = [
  // ── 新视图与 WebGL GPU 引擎必须在场 ──
  ['新视图工厂已内联', has('createBoardView') && has('hiveStyleText')],
  ['星轨蜂巢样式已内联', has('.dsb-root') && has('dsb-pod') && has('dsb-orbit')],
  ['WebGL GPU 彗尾光束引擎已内联', has('BEAM_FS') && has('createSharedStageEngine') && has('HiveGlStage') && has('dsb-gl-canvas')],
  ['热升级覆盖旧样式且画布带内联尺寸双保险', has('style.textContent !== nextCss') && has("width: '100%'") && has("height: '100%'")],
  ['零 SVG feGaussianBlur 软光栅瓶颈', !has("'feGaussianBlur'") && !has('"feGaussianBlur"')],
  ['零高开销 backdrop-filter 读回', !has('backdrop-filter:')],
  ['性能诊断探针已内联', has('__dsbotBoardPerf')],
  ['模型/Token 遥测开关与胶囊已内联', has('__dsbotBoardTelemetry') && has('data-dsbot-board-telemetry-btn') && has('dsb-pod__telemetry') && has('useBotTelemetry') && has('summarizeUsageByBot')],
  ['PR #2 待命状态回退已合入源码', has("idle: '待命'") && has('dsb-pod--idle')],
  ['悬停聚焦高亮与详情浮卡已内联', has('dsb-inspector') && has('dsb-pod--dimmed') && has('dsb-pod--focused')],
  ['可见性感知与稳态零重建轮询已内联', has('visibilitychange') && has('liveSigRef')],
  ['待机坞已内联', has('dsb-dock') && has('data-dsbot-board-dock')],
  ['玻璃舱与状态环已内联', has('dsb-pod__ring') && has('dsb-halo') && has('dsb-pod__glow')],
  ['状态色齐全（工作/思考/等待/失败）', has('dsb-pod--working') && has('dsb-pod--thinking') && has('dsb-pod--waiting') && has('dsb-pod--failed')],
  ['主控冠标已内联', has('dsb-pod--coord') && has('dsb-pod__crown')],
  ['任务卡与页签已内联', has('dsb-task') && has('dsb-tabs') && has('data-active-group')],
  ['传送带布局已内联', has('layoutStrip') && has('data-mode')],
  ['标签避让与截断已内联', has('resolveLabels') && has('--dsb-name-max')],
  ['光束走廊布线已内联', has('corridor') && has('routeBeam')],
  ['舱体是可聚焦按钮', has("type: 'button'") && has("'aria-label': '打开 '")],
  ['角色眨眼动效已内联', has('dsb-eye-blink')],
  ['角色用抗锯齿渲染', has("shapeRendering: 'geometricPrecision'")],
  ['布局自检钩子已内联', has('__hive')],
  ['头像图片失败有回退', has('AvatarImg') && has('onError')],

  // ── 旧视觉必须撤下 ──
  ['旧像素网格已撤下', !has('BOARD_PIXEL') && !has('scanline')],
  ['旧角色砖样式已撤下', !has('boardStyleText') && !has('BOARD_MOTION')],
  ['旧模型层已撤下', !has('buildBoardModel') && !has('BOARD_TOKENS')],
  ['旧节点按钮样式已撤下', !has('dsb-node-open')],
  ['旧像素渲染已撤下', !has("shapeRendering: 'crispEdges'") && !has("imageRendering: 'pixelated'")],
  ['旧固定 300px 画布已撤下', !has('height: 300')],
  ['无浮层 overlay', !has('shell.overlay')],
  ['无 9.5px 小字', !has('fontSize: 9.5')],

  // ── 正式名与产品名 ──
  ['正式模块 ID 已内联', has("id: 'dsbot-starboard'")],
  ['正式 registrant 已内联', has("registrant: 'dsbot-starboard'")],
  ['正式页签 KIND 已内联', has("const KIND = 'dsbot-starboard:main'")],
  ['产品名显示为 Starboard', has("'Starboard'") && !has("'星图'")],
  ['不注入 DS Bot 侧栏全局头像规则', !has(':is(.bt-sec,.bt-rail-sec) .bt-row>.bt-mark') && !has(':is(.bt-sec,.bt-rail-sec) .bt-mark-live')],
  ['单任务高度适配已内联', has('singleTaskFills')],
  ['等待状态保留逻辑已内联', has('preserveStatus && previousAuthoritative')],
  ['私聊委派视图已内联', has('privateDelegations') && has('callerBotId') && has('calleeBotId')],
  ['私聊派活关系已内联', has("relation: 'delegation'") && has("m.relation === 'delegation'")],
  ['发送者工作区间过滤已内联', has('senderStart')],
  ['显式等待关系优先已内联', has('const syntheticWaits') && has('const syntheticDelegations') && source.indexOf('const syntheticWaits') < source.indexOf('const syntheticDelegations') && has('const synthetic = group.messages.filter') && source.indexOf('const synthetic = group.messages.filter') < source.indexOf('const real = group.messages.filter')],

  // ── 宿主接线必须保留 ──
  ['原生右栏注册保留', has("ctx.get('sidebarRightTabs')") || has("injected.get('sidebarRightTabs')")],
  ['会话头入口保留', has('conversation.session.header.utilities')],
  ['输入框入口保留', has('conversation.input.right')],
  ['会话跳转保留', has('openBotSession') && has('openSession')],
  ['高度跟随容器', has('ResizeObserver')],
  ['reduced-motion 保留', has('prefers-reduced-motion: reduce')],
  ['动效开关保留', has('__dsbotBoardMotion')],
  ['主题跟随与持久化保留', has('__dsbotBoardTheme')],
  ['任务筛选保留', has('__dsbotBoardScope')],
  ['原生右栏开关记忆保留', has('__dsbotBoardNativeOpened')],
  ['取数有超时', has('AbortController') && has('REQUEST_TIMEOUT_MS')],
  ['数据只走 /api/bot', has("'/api/bot'") && !has('fetch(\'http')],
  ['活跃任务聚合保留', has('buildActiveBoard') && has('activeRoomIdsOf') && has('activeBotIdsOf')],
  ['骨架屏保留', has('dsb-skeleton')],
  ['空状态保留', has('全员待命')],
  ['部分失败提示保留', has('部分空间读取失败')],
  ['错误态与重试保留', has('数据通道没通') && has('重试')],
  ['只被提及的 Bot 也进节点', has('mentionedNames')],
  ['同名空间使用稳定 ID', has('scopeOptions')],
  ['头像与宿主同源（lookOf 派生）', has('hostLookOf') && has('hostDefaultShape') && has('hostDefaultColor') && has('hostFnv1a')],
  ['图片头像优先，派生角色只做回退', has('look.image') && has('avatar.image') && has('AvatarImg') && has('fallback: glyph')],
  ['窄面板整体收紧（舞台 + chrome 密度）', has('densityOf') && has('chromeDensityOf') && has('--dsb-k') && has('--dsb-pk')],
  ['同角色节点渐变 ID 隔离', has('nodeKey: node.id') || has('nodeKey: node.key')],
  ['活跃视图不画历史线', !has('recentRelations') && !has('relationEventIndices') && !has('history: false')],
  ['健康轻查询刷新陈旧判断', has('lastChecked') && has('lastUpdated')],
  ['SVG 不抢语义', !has("role: 'img'")],
]

let failed = 0
for (const [label, ok] of checks) {
  if (!ok) failed++
  console.log((ok ? 'PASS ' : 'FAIL ') + label)
}
console.log(failed ? 'BUILD VERIFY FAIL ' + failed : 'BUILD VERIFY PASS (' + checks.length + ')')
process.exitCode = failed ? 1 : 0
