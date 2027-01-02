// Starboard · 星轨蜂巢视图（WebGL 加速 + 模型/Token 遥测 + 悬停聚焦）。
// 由 .build-client.cjs / .build-desktop.cjs 内联；不能有 import/export。
// 宿主只提供 React.createElement，所以整份视图用 h() 手写，不依赖 JSX。
//
//   关系  edgesOf       最后一条真实消息的 @ = 派活；synthetic = 等待 / 私聊委派
//   布局  layoutHive    主控居中，其余绕椭圆星轨；开启模型/Token 遥测时自动预留标签空间
//         layoutStrip   主控在左、团队在右一到两排（多任务同屏、纵向不够时）
//   布线  routeBeam     径向走直线；环上互连走外弧/内弧，避开舱体、名字与遥测徽章
//   渲染  HiveGlStage（WebGL / Canvas2D）+ 轻量 GPU 合成舱体 + 悬停聚焦浮卡

const HIVE_STATUS_TEXT = {
  working: '工作中',
  thinking: '思考中',
  waiting: '等回执',
  approval: '待确认',
  failed: '失败',
  idle: '待命',
  user: '你',
}

// DS Bot 原生 Bot 色 → 身份辉光（rgb 分量，WebGL 与 CSS 共用）
const HIVE_TINT = {
  deepseek: '124,141,255', blue: '99,179,255', violet: '192,140,255', orange: '255,179,107',
  green: '111,224,168', cyan: '111,216,232', magenta: '255,140,198', rose: '255,168,192',
  tangerine: '255,192,120', sky: '156,207,255', cobalt: '143,168,255', yellow: '255,215,107',
  red: '255,143,143', brown: '201,162,122', charcoal: '150,158,170', graphite: '138,144,153',
  gray: '182,191,204', black: '120,130,145', aurora: '120,240,220',
}

// 三档密度：单任务大舱体、双任务、三个及以上任务同屏
// beam = 主控到卫星之间「光束」的基准长度。线优先于图标：舞台不够宽时先缩舱体，光束只缩到 BEAM_FLOOR 为止。
const HIVE_MODES = {
  solo: { pod: 68, coord: 84, name: 38, padT: 18, padB: 22, padX: 40, beam: 72 },
  duo: { pod: 50, coord: 60, name: 34, padT: 12, padB: 16, padX: 32, beam: 52 },
  crowd: { pod: 42, coord: 50, name: 18, padT: 10, padB: 12, padX: 34, beam: 44 },
}
const BEAM_FLOOR = 34   // 再窄的面板也至少留这么长一截光束
const LABEL_MIN_READABLE = 46   // 名字块宽度低于这个值就只剩「DS…」这种残桩，不如整个收起（悬停可看）
const TELEMETRY_PILL_H = 26     // 模型 + Token 遥测胶囊额外高度（含间距与底边安全余量）

function naturalWidthOf(modeKey) {
  const M = HIVE_MODES[modeKey] || HIVE_MODES.duo
  return M.coord + 2 * M.pod + 2 * M.beam + 2 * M.padX
}

function densityOf(modeKey, W) {
  if (!W) return 1
  return Math.max(0.55, Math.min(1, (W - 8) / naturalWidthOf(modeKey)))
}

function chromeDensityOf(width) {
  if (!width) return 1
  return Math.max(0.7, Math.min(1, width / 460))
}

const HIVE_HEAD_H = 28
const HIVE_GAP = 12
const HIVE_PAD_X = 12
const HIVE_PAD_Y = 16

function singleTaskFills(naturalTotal, canvasHeight) {
  return naturalTotal <= canvasHeight - HIVE_PAD_Y + 1
}

function formatTokensShort(count) {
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

function formatElapsed(since) {
  const ts = typeof since === 'number' && Number.isFinite(since) ? since : (typeof since === 'string' ? Date.parse(since) : NaN)
  if (!Number.isFinite(ts)) return ''
  const sec = Math.max(0, Math.floor((Date.now() - ts) / 1000))
  if (sec < 60) return sec + 's'
  const min = Math.floor(sec / 60)
  if (min < 60) return min + 'm ' + (sec % 60) + 's'
  const hr = Math.floor(min / 60)
  return hr + 'h ' + (min % 60) + 'm'
}

function localModelInfo(bot, catalogMap, defaultModel) {
  if (!bot) return { name: '', short: '', ref: '', provider: '', engine: '' }
  if (bot.model && bot.modelShort) {
    return {
      name: bot.model,
      short: bot.modelShort,
      ref: bot.modelRef || '',
      provider: bot.providerName || '',
      engine: bot.engine || '',
    }
  }
  const rawRef = String(bot.modelRef || bot.model || bot.appliedModel || defaultModel || '').trim()
  const strip = (s) => {
    const idx = s.indexOf('/')
    return idx >= 0 ? s.slice(idx + 1) : s
  }
  const prov = (s) => {
    const idx = s.indexOf('/')
    return idx > 0 ? s.slice(0, idx) : ''
  }
  const entry = rawRef && catalogMap ? (catalogMap.get(rawRef) || catalogMap.get(strip(rawRef))) : null
  const engine = typeof bot.engine === 'string' ? bot.engine.trim() : ''
  const name = String((entry && entry.name) || strip(rawRef) || engine || '').trim()
  let short = strip(name)
  const dotIdx = short.indexOf(' · ')
  if (dotIdx >= 3) short = short.slice(0, dotIdx).trim()
  const trimmed = short.replace(/\s*\([^)]{2,36}\)\s*$/, '').trim()
  if (trimmed.length >= 4) short = trimmed
  return {
    name,
    short,
    ref: rawRef,
    provider: String((entry && entry.providerName) || prov(rawRef) || '').trim(),
    engine,
  }
}

function hiveStyleText() {
  return [
    '.dsb-root { position: relative; height: 100%; min-height: 0; display: flex; flex-direction: column; overflow: hidden;',
    '  font-family: var(--dsb-font); color: var(--dsb-text-1); -webkit-font-smoothing: antialiased;',
    '  background: radial-gradient(130% 80% at 50% -10%, var(--dsb-stage-2) 0%, var(--dsb-stage-1) 46%, var(--dsb-stage-0) 100%); }',
    '.dsb-root *, .dsb-root *::before, .dsb-root *::after { box-sizing: border-box; }',

    // ── HUD ──（--dsb-k = 面板密度：侧栏拖窄时外围 chrome 一起收紧）
    '.dsb-hud { position: relative; z-index: 2; flex: 0 0 auto; padding: calc(12px * var(--dsb-k, 1)) calc(14px * var(--dsb-k, 1)) calc(10px * var(--dsb-k, 1)); display: grid;',
    '  grid-template-columns: auto 1fr auto; column-gap: calc(10px * var(--dsb-k, 1)); row-gap: calc(8px * var(--dsb-k, 1)); align-items: center; }',
    '.dsb-hud__brand { width: calc(34px * var(--dsb-k, 1)); height: calc(34px * var(--dsb-k, 1)); border-radius: calc(11px * var(--dsb-k, 1)); display: grid; place-items: center; color: #fff;',
    '  background: linear-gradient(140deg, #6f80ff 0%, #4d6bfe 45%, #2f49d8 100%);',
    '  box-shadow: 0 0 0 1px rgba(255,255,255,.14) inset, 0 8px 22px -8px rgba(77,107,254,.9); }',
    '.dsb-hud__title { display: flex; align-items: center; gap: calc(8px * var(--dsb-k, 1)); font-size: max(12px, calc(15px * var(--dsb-k, 1))); font-weight: 700; letter-spacing: .01em; }',
    '.dsb-hud__live { width: 7px; height: 7px; border-radius: 50%; background: var(--dsb-ok);',
    '  box-shadow: 0 0 0 3px rgba(43,217,138,.18); animation: dsb-pulse 2.4s ease-in-out infinite; }',
    '.dsb-hud__live[data-stale="true"] { background: var(--dsb-wait); box-shadow: 0 0 0 3px rgba(242,184,75,.18); animation: none; }',
    '.dsb-hud__sub { margin-top: 2px; font-size: max(10px, calc(11.5px * var(--dsb-k, 1))); line-height: 1.35; color: var(--dsb-text-3); display: flex; flex-wrap: wrap; row-gap: 3px; column-gap: 5px; align-items: center; font-variant-numeric: tabular-nums; }',
    '.dsb-hud__sub > span { white-space: nowrap; }',
    '.dsb-hud__sub b { font-family: var(--dsb-mono); font-weight: 600; color: var(--dsb-text-2); }',
    '.dsb-hud__sub .dsb-amber { color: var(--dsb-wait); }',
    '.dsb-hud__sub .dsb-tok-sum { color: var(--dsb-pill-tok); }',
    '.dsb-hud__tok { padding: 0.5px 6px; border-radius: 99px; background: var(--dsb-pill-bg); border: 1px solid var(--dsb-pill-border); font-size: max(10px, calc(10.5px * var(--dsb-k, 1))); color: var(--dsb-text-2); }',
    '.dsb-hud__actions { display: flex; gap: calc(6px * var(--dsb-k, 1)); }',
    '.dsb-hud__btn { width: calc(30px * var(--dsb-k, 1)); height: calc(30px * var(--dsb-k, 1)); border-radius: calc(9px * var(--dsb-k, 1)); border: 1px solid var(--dsb-hair); padding: 0;',
    '  background: var(--dsb-card); color: var(--dsb-text-2); display: grid; place-items: center; cursor: pointer;',
    '  transition: background-color .15s ease, border-color .15s ease, color .15s ease, transform .15s ease; }',
    '.dsb-hud__btn:hover { color: var(--dsb-text-1); border-color: var(--dsb-card-border); }',
    '.dsb-hud__btn:active { transform: translateY(1px); }',
    '.dsb-hud__btn[data-active="true"] { color: var(--dsb-accent-2); border-color: rgba(124,141,255,.45); background: rgba(77,107,254,.14); }',
    '.dsb-hud__btn:focus-visible, .dsb-tab:focus-visible, .dsb-retry:focus-visible, .dsb-dock__item:focus-visible { outline: 2px solid var(--dsb-accent-2); outline-offset: 2px; }',
    '.dsb-hud__meter { grid-column: 1 / -1; height: 4px; border-radius: 99px; display: flex; gap: 3px; }',
    '.dsb-hud__meter i { display: block; height: 100%; border-radius: 99px; transition: flex-grow .25s ease; }',
    '.dsb-hud__meter .dsb-m-work { background: linear-gradient(90deg, var(--dsb-accent), var(--dsb-cyan)); }',
    '.dsb-hud__meter .dsb-m-wait { background: var(--dsb-wait); }',
    '.dsb-hud__meter .dsb-m-idle { background: var(--dsb-orbit); }',

    // ── 任务页签 ──
    '.dsb-tabs { position: relative; z-index: 2; flex: 0 0 auto; display: flex; gap: calc(6px * var(--dsb-k, 1)); padding: 0 calc(14px * var(--dsb-k, 1)) calc(10px * var(--dsb-k, 1)); overflow-x: auto; scrollbar-width: none; }',
    '.dsb-tabs::-webkit-scrollbar { display: none; }',
    '.dsb-tab { flex: 0 0 auto; height: calc(26px * var(--dsb-k, 1)); padding: 0 calc(11px * var(--dsb-k, 1)) 0 calc(9px * var(--dsb-k, 1)); border-radius: 99px; display: inline-flex; align-items: center; gap: calc(6px * var(--dsb-k, 1));',
    '  font: inherit; font-size: max(10.5px, calc(11.5px * var(--dsb-k, 1))); font-weight: 600; color: var(--dsb-text-2); background: var(--dsb-card);',
    '  border: 1px solid var(--dsb-hair); white-space: nowrap; cursor: pointer;',
    '  transition: background-color .15s ease, border-color .15s ease, color .15s ease; }',
    '.dsb-tab i { width: 6px; height: 6px; border-radius: 50%; background: rgb(var(--dsb-tint, 124,141,255)); }',
    '.dsb-tab:hover { color: var(--dsb-text-1); }',
    '.dsb-tab[aria-pressed="true"] { color: var(--dsb-text-1); background: rgba(77,107,254,.16); border-color: rgba(124,141,255,.5); }',

    // ── 画布与任务卡（contain 隔离重排，消除全页联动） ──
    '.dsb-canvas { position: relative; z-index: 1; flex: 1 1 auto; min-height: 0; overflow-x: hidden; overflow-y: auto;',
    '  padding: 2px 12px 14px; display: grid; grid-template-columns: 1fr; grid-auto-rows: max-content; gap: 12px;',
    '  align-content: start; align-items: stretch; scrollbar-width: thin; scrollbar-color: var(--dsb-scroll) transparent; }',
    '.dsb-canvas[data-cols="2"] { grid-template-columns: 1fr 1fr; }',
    '.dsb-canvas[data-empty="true"] { align-content: center; }',
    '.dsb-canvas[data-center="true"] { align-content: center; }',
    '.dsb-canvas[data-fill="true"] { grid-auto-rows: minmax(0, 1fr); }',
    '.dsb-canvas::-webkit-scrollbar { width: 6px; }',
    '.dsb-canvas::-webkit-scrollbar-thumb { background: var(--dsb-scroll); border-radius: 99px; }',
    '.dsb-canvas::-webkit-scrollbar-track { background: transparent; }',
    '.dsb-task { position: relative; contain: layout style; display: flex; flex-direction: column; border-radius: calc(18px * var(--dsb-k, 1)); border: 1px solid var(--dsb-card-border);',
    '  background: var(--dsb-card); box-shadow: var(--dsb-shadow-card), inset 0 1px 0 var(--dsb-card-hi); overflow: hidden; }',
    '.dsb-task__head { position: relative; z-index: 2; display: flex; align-items: center; gap: calc(8px * var(--dsb-k, 1)); padding: calc(10px * var(--dsb-k, 1)) calc(12px * var(--dsb-k, 1)) 0; height: 28px; flex: 0 0 auto; }',
    '.dsb-task__dot { width: 8px; height: 8px; border-radius: 50%; flex: 0 0 auto; background: rgb(var(--dsb-card-tint, 124,141,255));',
    '  box-shadow: 0 0 8px rgba(var(--dsb-card-tint, 124,141,255), .75); }',
    '.dsb-task__name { font-size: max(11px, calc(12.5px * var(--dsb-k, 1))); font-weight: 700; letter-spacing: .01em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }',
    '.dsb-task__name--link { padding: 0; border: 0; background: none; color: inherit; font-family: inherit; text-align: left; cursor: pointer; display: inline-flex; align-items: center; gap: 4px; max-width: 100%; border-radius: 4px; transition: color .14s ease; }',
    '.dsb-task__name--link:hover { color: var(--dsb-accent-2); }',
    '.dsb-task__name--link:focus-visible { outline: 2px solid var(--dsb-accent-2); outline-offset: 2px; }',
    '.dsb-task__name-text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }',
    '.dsb-task__jump { font-size: 10px; opacity: 0; flex: 0 0 auto; transition: opacity .14s ease; }',
    '.dsb-task__name--link:hover .dsb-task__jump, .dsb-task__name--link:focus-visible .dsb-task__jump { opacity: .82; }',
    '.dsb-task__legend { display: inline-flex; align-items: center; gap: 8px; margin-left: 6px; font-size: 10px; color: var(--dsb-text-3); flex: 0 0 auto; }',
    '.dsb-task__legend span { display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; }',
    '.dsb-task__legend i { display: inline-block; width: 12px; height: 2px; border-radius: 99px; }',
    '.dsb-task__legend .dsb-leg-cur { background: linear-gradient(90deg, var(--dsb-accent), var(--dsb-cyan)); }',
    '.dsb-task__legend .dsb-leg-wait { background: repeating-linear-gradient(90deg, var(--dsb-wait) 0 4px, transparent 4px 7px); }',
    '.dsb-task__stats { margin-left: auto; font-size: max(10px, calc(11px * var(--dsb-k, 1))); color: var(--dsb-text-3); display: flex; gap: 6px; align-items: center; white-space: nowrap; flex: 0 0 auto; font-variant-numeric: tabular-nums; }',
    '.dsb-task__stats b { font-family: var(--dsb-mono); font-weight: 600; color: var(--dsb-text-2); }',
    '.dsb-task__stats .dsb-amber { color: var(--dsb-wait); }',
    '.dsb-stage { position: relative; flex: 1 1 auto; min-height: 0; }',
    '.dsb-gl-canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; pointer-events: none; z-index: 0; }',
    '.dsb-beams { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; z-index: 0; }',
    '.dsb-orbit { fill: none; stroke: var(--dsb-orbit); stroke-width: 1; stroke-dasharray: 2 7; stroke-linecap: round; }',

    // ── 角色舱（纯 GPU transform 合成，去掉动画元素上的 drop-shadow 滤波） ──
    '.dsb-pod { position: absolute; z-index: 1; width: 0; height: 0; margin: 0; padding: 0; border: 0; background: none;',
    '  font: inherit; color: inherit; text-align: inherit; cursor: pointer; -webkit-tap-highlight-color: transparent;',
    '  transition: opacity .16s ease; }',
    '.dsb-pod--dimmed { opacity: .38; }',
    '.dsb-pod--focused { z-index: 4; }',
    '.dsb-pod--static { cursor: default; }',
    '.dsb-pod:focus { outline: none; }',
    '.dsb-pod:focus-visible .dsb-pod__body { box-shadow: 0 0 0 2px var(--dsb-accent-2), var(--dsb-pod-shadow); transform: scale(1.06); }',
    '.dsb-pod:hover .dsb-pod__body { transform: scale(1.06); }',
    '.dsb-pod--static:hover .dsb-pod__body { transform: none; }',
    // SVG 降级时仍保留光晕类定义（WebGL 激活时由 GPU 统一绘制，不创建 DOM 节点）
    '.dsb-pod__glow { position: absolute; top: calc(var(--dsb-pod) / -2 - 10px); left: calc(var(--dsb-pod) / -2 - 10px);',
    '  width: calc(var(--dsb-pod) + 20px); height: calc(var(--dsb-pod) + 20px); border-radius: 50%; pointer-events: none;',
    '  background: radial-gradient(circle, rgba(var(--dsb-tint), .34) 0%, rgba(var(--dsb-tint), .10) 44%, transparent 70%); }',
    '.dsb-pod__body { position: absolute; top: calc(var(--dsb-pod) / -2); left: calc(var(--dsb-pod) / -2); width: var(--dsb-pod); height: var(--dsb-pod);',
    '  contain: layout style; border-radius: 50%; display: grid; place-items: center; background: var(--dsb-pod-bg); box-shadow: var(--dsb-pod-shadow);',
    '  transition: transform .16s ease, box-shadow .16s ease; }',
    '.dsb-pod__body::after { content: ""; position: absolute; inset: 0; border-radius: 50%; border: 1px solid var(--dsb-pod-ring); pointer-events: none; }',
    '.dsb-pod[data-current="true"] .dsb-pod__body::after { border-color: var(--dsb-accent-2); box-shadow: inset 0 0 0 1px rgba(139,155,255,.35); }',
    '.dsb-pod__badge { position: absolute; top: -2px; right: -2px; z-index: 3; width: 16px; height: 16px; border-radius: 50%; display: grid; place-items: center;',
    '  font-size: 10px; font-weight: 800; line-height: 1; color: #fff; border: 1.5px solid var(--dsb-stage-1); box-shadow: 0 2px 6px rgba(0,0,0,.35); pointer-events: none; }',
    '.dsb-pod__badge--approval { background: #e8960c; }',
    '.dsb-pod__badge--failed { background: #e03344; }',
    '.dsb-pod__char { position: relative; display: grid; place-items: center;',
    '  animation: dsb-ava-work 2.6s ease-in-out infinite; animation-delay: var(--dsb-ava-delay, 0s); }',
    '.dsb-pod--thinking .dsb-pod__char { animation: dsb-ava-think 3.4s ease-in-out infinite; }',
    '.dsb-pod--waiting .dsb-pod__char { animation: dsb-ava-breathe 2.4s ease-in-out infinite; }',
    '.dsb-pod--approval .dsb-pod__char { animation: dsb-ava-breathe 2.0s ease-in-out infinite; }',
    '.dsb-pod--failed .dsb-pod__char { animation: dsb-ava-shake 6s ease-in-out infinite; }',
    '.dsb-pod--idle .dsb-pod__char { animation: none; }',
    '.dsb-pod--user .dsb-pod__char { animation: none; }',
    // 多 Bot 密集视图下停掉每个 SVG 角色的持续 CSS 动画（动态全部交由 WebGL GPU 环与彗尾光束承担，零多合成层抖动）
    '.dsb-task[data-dense="true"] .dsb-pod__char { animation: none !important; }',
    '.dsb-pod__char img { width: 100%; height: 100%; border-radius: 50%; object-fit: cover; display: block; }',
    '.dsb-pod__user { display: grid; place-items: center; color: var(--dsb-text-2); }',
    '.dsb-pod__letter { font-size: 12px; font-weight: 700; color: var(--dsb-text-2); }',
    '.dsb-pod__ring { position: absolute; inset: -5px; width: calc(100% + 10px); height: calc(100% + 10px); pointer-events: none; overflow: visible; }',
    '.dsb-pod__ring circle { fill: none; stroke-width: 2; }',
    '.dsb-pod__ring .dsb-halo, .dsb-pod__ring .dsb-tick { opacity: 0; }',
    '.dsb-pod__ring .dsb-gold { stroke: #f2c96b; stroke-width: 1.3; opacity: .9; }',
    '.dsb-pod--working .dsb-pod__ring .dsb-arc { stroke: var(--dsb-accent-2); stroke-linecap: round; stroke-dasharray: 34 96; transform-origin: 50% 50%; animation: dsb-spin 2.6s linear infinite; }',
    '.dsb-pod--thinking .dsb-pod__ring .dsb-arc { stroke: var(--dsb-cyan); stroke-linecap: round; stroke-dasharray: 12 20; transform-origin: 50% 50%; animation: dsb-spin 3.4s linear infinite; }',
    '.dsb-pod--waiting .dsb-pod__ring .dsb-arc { stroke: var(--dsb-wait); stroke-linecap: round; stroke-dasharray: 5 7; transform-origin: 50% 50%; animation: dsb-breathe 2.2s ease-in-out infinite; }',
    '.dsb-pod--approval .dsb-pod__ring .dsb-arc { stroke: var(--dsb-wait); stroke-linecap: round; stroke-dasharray: 96 0; transform-origin: 50% 50%; animation: dsb-breathe 1.8s ease-in-out infinite; }',
    '.dsb-pod--failed .dsb-pod__ring .dsb-arc { stroke: var(--dsb-fail); stroke-linecap: round; stroke-dasharray: 96 0; }',
    '.dsb-pod--idle .dsb-pod__ring .dsb-arc { stroke: var(--dsb-orbit); stroke-linecap: round; stroke-dasharray: 4 6; animation: none; }',
    '.dsb-pod--user .dsb-pod__ring .dsb-arc { stroke: var(--dsb-text-3); stroke-linecap: round; stroke-dasharray: 2 6; }',
    '.dsb-pod__pulse { position: absolute; top: calc(var(--dsb-pod) / -2 - 5px); left: calc(var(--dsb-pod) / -2 - 5px);',
    '  width: calc(var(--dsb-pod) + 10px); height: calc(var(--dsb-pod) + 10px); border-radius: 50%; border: 1.5px solid var(--dsb-wait);',
    '  opacity: 0; animation: dsb-ripple 2.2s ease-out infinite; pointer-events: none; }',

    // ── 标签与模型/Token 遥测胶囊 ──
    '.dsb-pod__label { position: absolute; left: 0; top: calc(var(--dsb-pod) / 2 + 7px); transform: translateX(calc(-50% + var(--dsb-shift, 0px)));',
    '  display: flex; flex-direction: column; align-items: center; pointer-events: none; width: var(--dsb-label-w, max-content); }',
    '.dsb-pod--up .dsb-pod__label { top: auto; bottom: calc(var(--dsb-pod) / 2 + 7px); }',
    '.dsb-pod__name { font-size: 12px; font-weight: 650; line-height: 1.15; text-align: center; max-width: var(--dsb-name-max, 112px); overflow: hidden;',
    '  text-shadow: var(--dsb-name-shadow); white-space: nowrap; display: inline-flex; align-items: center; justify-content: center; gap: 5px; width: 100%; }',
    '.dsb-pod__name > span:last-child { min-width: 0; overflow: hidden; text-overflow: ellipsis; }',
    '.dsb-pod--coord .dsb-pod__name { max-width: 156px; }',
    '.dsb-pod__meta { margin-top: 2px; font-size: 10.5px; line-height: 1.1; color: var(--dsb-text-3); display: flex; align-items: center; gap: 4px; white-space: nowrap; }',
    '.dsb-pod__meta i { width: 5px; height: 5px; border-radius: 50%; background: currentColor; }',
    '.dsb-pod--working .dsb-pod__meta { color: var(--dsb-accent-2); }',
    '.dsb-pod--thinking .dsb-pod__meta { color: var(--dsb-cyan); }',
    '.dsb-pod--waiting .dsb-pod__meta { color: var(--dsb-wait); }',
    '.dsb-pod--approval .dsb-pod__meta { color: var(--dsb-wait); font-weight: 600; }',
    '.dsb-pod--failed .dsb-pod__meta { color: var(--dsb-fail); }',
    '.dsb-pod--idle .dsb-pod__meta { color: var(--dsb-text-3); }',
    '.dsb-pod__telemetry { margin-top: 3px; display: inline-flex; align-items: center; gap: 4px; max-width: var(--dsb-tel-max, 146px);',
    '  padding: 1.5px 6px; border-radius: 99px; background: var(--dsb-pill-bg); border: 1px solid var(--dsb-pill-border);',
    '  font-family: var(--dsb-mono); font-size: 10px; line-height: 1.25; white-space: nowrap; font-variant-numeric: tabular-nums; }',
    '.dsb-pod__model { min-width: 0; overflow: hidden; text-overflow: ellipsis; color: var(--dsb-pill-model); font-weight: 550; }',
    '.dsb-pod__tokens { flex: 0 0 auto; color: var(--dsb-pill-tok); font-weight: 650; }',
    '.dsb-pod__model + .dsb-pod__tokens { padding-left: 4px; border-left: 1px solid var(--dsb-hair); }',
    '.dsb-pod__crown { flex: 0 0 auto; height: 13px; padding: 0 5px; border-radius: 99px;',
    '  font-size: 9px; font-weight: 700; letter-spacing: .04em; display: inline-flex; align-items: center; color: #0b1020; white-space: nowrap;',
    '  text-shadow: none; background: linear-gradient(180deg, #ffe9a8, #f2b84b); box-shadow: 0 3px 8px -4px rgba(242,184,75,.8); }',
    '.dsb-pod--user .dsb-pod__name { color: var(--dsb-text-2); }',
    '.dsb-pod--user .dsb-pod__body { background: radial-gradient(circle at 50% 28%, rgba(255,255,255,.12), rgba(255,255,255,.03) 70%); }',

    '.dsb-task[data-mode="crowd"] .dsb-pod__label { top: calc(var(--dsb-pod) / 2 + 5px); }',
    '.dsb-task[data-mode="crowd"] .dsb-pod--up .dsb-pod__label { top: auto; bottom: calc(var(--dsb-pod) / 2 + 5px); }',
    '.dsb-task[data-mode="crowd"] .dsb-pod__name { font-size: 11px; }',
    '.dsb-task[data-mode="crowd"] .dsb-pod__meta { display: none; }',
    '.dsb-task[data-mode="crowd"] .dsb-pod__crown { height: 12px; font-size: 8.5px; padding: 0 4px; }',

    '.dsb-task[data-mode="strip"] .dsb-pod__label { top: calc(var(--dsb-pod) / 2 + 5px); }',
    '.dsb-task[data-mode="strip"] .dsb-pod--up .dsb-pod__label { top: auto; bottom: calc(var(--dsb-pod) / 2 + 5px); }',
    '.dsb-task[data-mode="strip"] .dsb-pod__meta { display: none; }',
    '.dsb-task[data-mode="strip"] .dsb-pod__name { font-size: 11px; }',
    '.dsb-task[data-mode="strip"] .dsb-pod__name > span:last-child { display: inline-block; max-width: var(--dsb-name-max, 74px); overflow: hidden; text-overflow: ellipsis; vertical-align: bottom; }',
    '.dsb-root .dsb-pod__name > span:last-child { max-width: var(--dsb-name-max, 112px); }',
    '.dsb-task[data-mode="strip"] .dsb-pod__crown { height: 12px; font-size: 8.5px; padding: 0 4px; }',

    // ── 悬停/聚焦详情浮卡（舞台内自适应象限定位，contain 隔离重排，绝不遮挡点击） ──
    '.dsb-inspector { position: absolute; z-index: 20; contain: layout style paint; width: 214px; max-width: calc(100% - 16px); padding: 9px 11px; border-radius: 12px;',
    '  background: var(--dsb-tip-bg); border: 1px solid var(--dsb-tip-border); box-shadow: var(--dsb-tip-shadow);',
    '  pointer-events: none; font-size: 11px; line-height: 1.45; color: var(--dsb-text-1); }',
    '.dsb-inspector__head { display: flex; align-items: center; gap: 6px; margin-bottom: 5px; }',
    '.dsb-inspector__name { font-weight: 700; font-size: 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }',
    '.dsb-inspector__badge { margin-left: auto; flex: 0 0 auto; padding: 1px 6px; border-radius: 99px; font-size: 10px; font-weight: 600; background: var(--dsb-card-hi); color: var(--dsb-text-2); }',
    '.dsb-inspector__badge[data-status="working"] { color: var(--dsb-accent-2); background: rgba(77,107,254,.16); }',
    '.dsb-inspector__badge[data-status="thinking"] { color: var(--dsb-cyan); background: rgba(98,214,255,.15); }',
    '.dsb-inspector__badge[data-status="waiting"] { color: var(--dsb-wait); background: rgba(242,184,75,.16); }',
    '.dsb-inspector__badge[data-status="approval"] { color: var(--dsb-wait); background: rgba(255,184,48,.20); }',
    '.dsb-inspector__badge[data-status="failed"] { color: var(--dsb-fail); background: rgba(255,107,114,.16); }',
    '.dsb-inspector__row { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin-top: 3px; font-size: 10.5px; color: var(--dsb-text-2); font-variant-numeric: tabular-nums; }',
    '.dsb-inspector__k { color: var(--dsb-text-3); flex: 0 0 auto; }',
    '.dsb-inspector__v { font-family: var(--dsb-mono); color: var(--dsb-text-1); text-align: right; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }',
    '.dsb-inspector__v--tok { color: var(--dsb-pill-tok); font-weight: 650; }',
    '.dsb-inspector__rel { margin-top: 5px; padding-top: 5px; border-top: 1px solid var(--dsb-hair); font-size: 10.5px; color: var(--dsb-text-2); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
    '.dsb-inspector__hint { margin-top: 5px; font-size: 10px; color: var(--dsb-text-3); display: flex; justify-content: space-between; align-items: center; }',

    // ── 待机坞（去掉昂贵 backdrop-filter，改为轻盈单层呼吸） ──
    '.dsb-dock { position: relative; z-index: 2; contain: layout style; flex: 0 0 auto; margin: 0 calc(12px * var(--dsb-k, 1)) calc(12px * var(--dsb-k, 1)); padding: calc(8px * var(--dsb-k, 1)) calc(10px * var(--dsb-k, 1)) calc(9px * var(--dsb-k, 1)); border-radius: calc(14px * var(--dsb-k, 1));',
    '  background: var(--dsb-dock); border: 1px solid var(--dsb-hair); box-shadow: inset 0 1px 0 var(--dsb-card-hi); }',
    '.dsb-dock__head { display: flex; align-items: center; gap: 6px; min-height: 16px; font-size: max(10px, calc(10.5px * var(--dsb-k, 1))); font-weight: 650; color: var(--dsb-text-3); letter-spacing: .04em; min-width: 0; }',
    '.dsb-dock__head b { font-family: var(--dsb-mono); color: var(--dsb-text-2); }',
    '.dsb-dock__probe { margin-left: auto; font-family: var(--dsb-mono); font-weight: 500; letter-spacing: 0; color: var(--dsb-text-2); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-variant-numeric: tabular-nums; }',
    '.dsb-dock__probe .dsb-tok-sum { color: var(--dsb-pill-tok); font-weight: 650; }',
    '.dsb-dock__row { margin-top: calc(7px * var(--dsb-k, 1)); display: flex; gap: calc(7px * var(--dsb-k, 1)); flex-wrap: wrap; }',
    '.dsb-dock__item { position: relative; width: calc(30px * var(--dsb-k, 1)); height: calc(30px * var(--dsb-k, 1)); padding: 0; border: 0; border-radius: 50%; display: grid; place-items: center;',
    '  background: var(--dsb-pod-bg); box-shadow: inset 0 1px 0 rgba(255,255,255,.10), 0 0 0 1px var(--dsb-pod-ring); opacity: .78; cursor: pointer;',
    '  transition: opacity .15s ease, transform .15s ease; }',
    '.dsb-dock__item--current { opacity: 1; box-shadow: inset 0 1px 0 rgba(255,255,255,.14), 0 0 0 1.5px var(--dsb-accent-2); }',
    '.dsb-dock__item:hover, .dsb-dock__item:focus-visible { opacity: 1; transform: translateY(-1.5px) scale(1.06); }',
    '.dsb-dock__glyph { display: grid; place-items: center; width: calc(20px * var(--dsb-k, 1)); height: calc(20px * var(--dsb-k, 1)); flex: 0 0 auto; }',
    '.dsb-dock__glyph > svg { display: block; width: calc(18px * var(--dsb-k, 1)); height: calc(18px * var(--dsb-k, 1)); flex: 0 0 auto; }',
    '.dsb-dock__letter { font-size: 11px; font-weight: 700; color: var(--dsb-text-2); }',

    // ── 空状态 ──
    '.dsb-empty { grid-column: 1 / -1; position: relative; display: grid; place-items: center; text-align: center; padding: 40px 20px; min-height: 260px; }',
    '.dsb-empty__orbit { position: absolute; width: 220px; height: 220px; border-radius: 50%; border: 1px dashed var(--dsb-orbit); animation: dsb-spin 40s linear infinite; }',
    '.dsb-empty__orbit::after { content: ""; position: absolute; top: -4px; left: 50%; width: 8px; height: 8px; border-radius: 50%;',
    '  background: var(--dsb-accent-2); box-shadow: 0 0 12px var(--dsb-accent-2); }',
    '.dsb-empty__core { position: relative; margin: 0 auto; width: 54px; height: 54px; border-radius: 50%; background: var(--dsb-pod-bg);',
    '  box-shadow: var(--dsb-pod-shadow); display: grid; place-items: center; color: var(--dsb-text-3); }',
    '.dsb-empty__title { position: relative; margin-top: 16px; font-size: 13.5px; font-weight: 650; color: var(--dsb-text-2); }',
    '.dsb-empty__sub { position: relative; margin-top: 6px; font-size: 11.5px; color: var(--dsb-text-3); }',

    // ── 局部提示 / 骨架 / 错误 ──
    '.dsb-banner { position: relative; z-index: 2; flex: 0 0 auto; display: flex; align-items: center; gap: 6px; margin: 0 calc(12px * var(--dsb-k, 1)) calc(8px * var(--dsb-k, 1)); padding: 6px 10px;',
    '  border-radius: 10px; border: 1px solid rgba(242,184,75,.28); background: rgba(242,184,75,.10); color: var(--dsb-wait); font-size: 11px; }',
    '.dsb-skeleton { position: relative; z-index: 1; flex: 1 1 auto; min-height: 0; padding: 16px; display: flex; flex-direction: column; gap: 12px; }',
    '.dsb-skeleton__row, .dsb-skeleton__dot { background: linear-gradient(100deg, var(--dsb-card) 20%, var(--dsb-card-hi) 45%, var(--dsb-card) 70%);',
    '  background-size: 220% 100%; animation: dsb-skeleton-flow 1.4s ease-in-out infinite; border-radius: 10px; }',
    '.dsb-skeleton__stage { position: relative; flex: 1 1 auto; min-height: 180px; }',
    '.dsb-skeleton__dot { position: absolute; border-radius: 50%; }',
    '.dsb-error { position: relative; z-index: 1; flex: 1 1 auto; min-height: 0; display: grid; place-items: center; padding: 24px; }',
    '.dsb-error__box { max-width: 280px; text-align: center; }',
    '.dsb-error__icon { display: flex; justify-content: center; color: var(--dsb-fail); margin-bottom: 12px; }',
    '.dsb-error__title { font-size: 12.5px; font-weight: 650; margin-bottom: 4px; }',
    '.dsb-error__msg { font-size: 11px; line-height: 1.7; color: var(--dsb-text-2); font-family: var(--dsb-mono); word-break: break-word; }',
    '.dsb-retry { margin-top: 16px; display: inline-flex; align-items: center; gap: 8px; padding: 8px 12px; border-radius: 10px;',
    '  border: 1px solid var(--dsb-card-border); background: var(--dsb-card); color: var(--dsb-text-1); font: inherit; font-size: 11px; cursor: pointer; }',
    '.dsb-retry:hover { border-color: var(--dsb-accent-2); }',

    '@keyframes dsb-pulse { 0%,100% { opacity: 1 } 50% { opacity: .45 } }',
    '@keyframes dsb-spin { to { transform: rotate(360deg) } }',
    '@keyframes dsb-breathe { 0%,100% { opacity: 1 } 50% { opacity: .45 } }',
    '@keyframes dsb-ripple { 0% { transform: scale(1); opacity: .55 } 100% { transform: scale(1.34); opacity: 0 } }',
    '@keyframes dsb-dock-breathe { 0%,100% { opacity: .66 } 50% { opacity: .88 } }',
    '@keyframes dsb-skeleton-flow { from { background-position: 120% 0 } to { background-position: -120% 0 } }',
    '@keyframes dsb-eye-blink { 0%,90%,100% { transform: scaleY(1) } 95% { transform: scaleY(.08) } }',
    '.dsb-root .dsb-pod:hover .dsb-eye-blink, .dsb-root .dsb-pod:focus-visible .dsb-eye-blink { transform-box: fill-box; transform-origin: center; animation: dsb-eye-blink 2.2s ease-in-out infinite; }',
    '@keyframes dsb-ava-work { 0%,100% { transform: translateY(0) rotate(0deg) } 30% { transform: translateY(-1.5px) rotate(-2.2deg) } 65% { transform: translateY(-.5px) rotate(1.8deg) } }',
    '@keyframes dsb-ava-think { 0%,100% { transform: rotate(-4.5deg) translateY(0) } 50% { transform: rotate(4.5deg) translateY(-1px) } }',
    '@keyframes dsb-ava-breathe { 0%,100% { transform: scale(1) } 50% { transform: scale(1.06) } }',
    '@keyframes dsb-ava-shake { 0%,84%,100% { transform: translateX(0) } 88% { transform: translateX(-2px) } 92% { transform: translateX(2px) } 96% { transform: translateX(-1px) } }',
    '@keyframes dsb-ava-idle { 0%,100% { transform: scale(1) } 50% { transform: scale(1.05) } }',

    '.dsb-motion-off .dsb-pod__ring .dsb-arc, .dsb-motion-off .dsb-pod__pulse, .dsb-motion-off .dsb-hud__live,',
    '.dsb-motion-off .dsb-dock__item, .dsb-motion-off .dsb-empty__orbit, .dsb-motion-off .dsb-skeleton__row,',
    '.dsb-motion-off .dsb-skeleton__dot, .dsb-motion-off .dsb-eye-blink,',
    '.dsb-motion-off .dsb-pod__char, .dsb-motion-off .dsb-dock__glyph { animation: none !important; }',
    '.dsb-motion-off .dsb-skeleton__row, .dsb-motion-off .dsb-skeleton__dot { background: var(--dsb-card); }',
    '@media (prefers-reduced-motion: reduce) {',
    '  .dsb-root .dsb-pod__ring .dsb-arc, .dsb-root .dsb-pod__pulse, .dsb-root .dsb-hud__live, .dsb-root .dsb-dock__item,',
    '  .dsb-root .dsb-empty__orbit, .dsb-root .dsb-skeleton__row, .dsb-root .dsb-skeleton__dot, .dsb-root .dsb-eye-blink,',
    '  .dsb-root .dsb-pod__char, .dsb-root .dsb-dock__glyph { animation: none !important; }',
    '  .dsb-root .dsb-skeleton__row, .dsb-root .dsb-skeleton__dot { background: var(--dsb-card); }',
    '}',
  ].join('\n')
}

function createBoardView(React) {
  const h = React.createElement
  const Fragment = React.Fragment
  const { useState, useLayoutEffect, useMemo, useRef, useEffect } = React
  const memo = typeof React.memo === 'function' ? React.memo : (comp) => comp

  let fallbackInstance = 0
  function useInstanceId() {
    if (typeof React.useId === 'function') return React.useId().replace(/[^a-zA-Z0-9]/g, '')
    const slot = useRef(null)
    if (slot.current === null) slot.current = 'i' + (++fallbackInstance)
    return slot.current
  }

  const tintOf = (color) => HIVE_TINT[color] || '124,141,255'

  // ── 关系：最后一条真实消息的 @ = 派活；synthetic.wait = 等待；synthetic.delegation = 私聊派活 ──
  function edgesOf(group) {
    const byName = {}
    for (const node of group.nodes) byName[node.name] = node
    const out = []
    const seen = {}
    const synthetic = group.messages.filter((m) => m.synthetic)
    for (const m of synthetic) {
      const target = byName[(m.to || [])[0]]
      if (!target || !m.botId) continue
      const key = m.botId + '>' + target.id
      if (seen[key]) continue
      seen[key] = 1
      out.push({ from: m.botId, to: target.id, kind: m.relation === 'delegation' ? 'cur' : 'wait' })
    }
    const real = group.messages.filter((m) => !m.synthetic)
    const last = real[real.length - 1]
    if (last) {
      const fromId = last.botId || (last.who === 'User' ? '__user__' : '')
      for (const name of last.to || []) {
        const target = byName[name]
        if (!target || !fromId || target.id === fromId) continue
        const key = fromId + '>' + target.id
        if (seen[key]) continue
        seen[key] = 1
        out.push({ from: fromId, to: target.id, kind: 'cur' })
      }
    }
    return out
  }

  // ── 布局：主控居中，其余绕椭圆星轨 ──
  function anglesFor(n) {
    if (n <= 0) return []
    if (n === 1) return [0]
    if (n === 2) return [180, 0]
    const out = []
    for (let i = 0; i < n; i++) out.push(-90 + (i * 360) / n)
    return out
  }

  function evenAngles(rx, ry, n) {
    if (n < 3) return anglesFor(n)
    const STEPS = 360
    const cum = [0]
    let px = rx * Math.cos(-Math.PI / 2)
    let py = ry * Math.sin(-Math.PI / 2)
    for (let i = 1; i <= STEPS; i++) {
      const a = -Math.PI / 2 + (i / STEPS) * 2 * Math.PI
      const x = rx * Math.cos(a)
      const y = ry * Math.sin(a)
      cum.push(cum[i - 1] + Math.hypot(x - px, y - py))
      px = x
      py = y
    }
    const total = cum[STEPS]
    const out = []
    for (let k = 0; k < n; k++) {
      const target = (k / n) * total
      let i = 1
      while (i < STEPS && cum[i] < target) i++
      const span = Math.max(1e-6, cum[i] - cum[i - 1])
      const t = (target - cum[i - 1]) / span
      out.push((-90 + ((i - 1 + t) / STEPS) * 360))
    }
    return out
  }

  function minSpacing(rx, ry, angles) {
    const n = angles.length
    if (n < 2) return Infinity
    let min = Infinity
    for (let i = 0; i < n; i++) {
      const a = (angles[i] * Math.PI) / 180
      const b = (angles[(i + 1) % n] * Math.PI) / 180
      min = Math.min(min, Math.hypot(rx * (Math.cos(b) - Math.cos(a)), ry * (Math.sin(b) - Math.sin(a))))
    }
    return min
  }

  function telemetryTextOf(node, telemetryByBot, telemetryLoaded) {
    if (!node || node.isUser) return null
    const modelText = String(node.modelShort || node.model || '').trim()
    const stat = telemetryByBot && telemetryByBot[node.id]
    let tokText = ''
    if (stat && typeof stat.tokens === 'number' && stat.tokens > 0) {
      tokText = formatTokensShort(stat.tokens)
    } else if ((stat && stat.tokens === 0) || telemetryLoaded) {
      tokText = '0'
    }
    if (!modelText && !tokText) return null
    return { modelText, tokText }
  }

  // 名字块宽度估算（开启遥测时一并计入胶囊宽度，保证碰撞避让不压字）
  function estimateLabelWidth(node, d, showTelemetry, telemetryByBot) {
    const k = d == null ? 1 : d
    const name = String(node.name || '')
    let w = 0
    for (const ch of name) w += ch.charCodeAt(0) > 0x2e7f ? 12 : 6.7
    if (node.coord) w += 33
    let base = Math.min(node.coord ? 156 : 112, Math.max(26, w))
    if (showTelemetry && !node.isUser) {
      const tel = telemetryTextOf(node, telemetryByBot)
      if (tel) {
        let tw = 16
        if (tel.modelText) tw += Math.min(18, tel.modelText.length) * 6.1
        if (tel.tokText) tw += tel.tokText.length * 6.2 + (tel.modelText ? 9 : 0)
        base = Math.max(base, Math.min(node.coord ? 160 : 138, Math.max(58, tw)))
      }
    }
    return base * k
  }

  function resolveLabels(pos, nodes, W, H, labelH, gap, center, lockUp, d, opts) {
    const showTelemetry = !!(opts && opts.showTelemetry)
    const telemetryByBot = opts && opts.telemetryByBot
    const items = []
    for (const node of nodes) {
      const p = pos[node.id]
      if (!p) continue
      const hasTel = showTelemetry && !node.isUser && !!telemetryTextOf(node, telemetryByBot)
      items.push({
        id: node.id,
        node,
        p,
        lh: labelH + (hasTel ? TELEMETRY_PILL_H : 0),
        hw: Math.min(estimateLabelWidth(node, d, showTelemetry, telemetryByBot), p.labelMax || 999) / 2,
      })
    }
    const circles = items.map((it) => ({ id: it.id, x: it.p.x, y: it.p.y, r: it.p.pod / 2 }))
    const rectOf = (it, up, shift) => {
      const cx = it.p.x + shift
      const y0 = up ? it.p.y - it.p.pod / 2 - gap - it.lh : it.p.y + it.p.pod / 2 + gap
      return { x0: cx - it.hw, x1: cx + it.hw, y0, y1: y0 + it.lh }
    }
    const countHits = (rect, selfId, placed) => {
      let hits = 0
      if (rect.x0 < 4 || rect.x1 > W - 4 || rect.y0 < 2 || rect.y1 > H - 2) hits += 2
      for (const c of circles) {
        if (c.id === selfId) continue
        const nx = Math.max(rect.x0, Math.min(c.x, rect.x1))
        const ny = Math.max(rect.y0, Math.min(c.y, rect.y1))
        if (Math.hypot(nx - c.x, ny - c.y) < c.r + 5) hits += 1
      }
      for (const other of placed) {
        if (other.id === selfId) continue
        if (rect.x0 < other.rect.x1 + 2 && rect.x1 > other.rect.x0 - 2 &&
            rect.y0 < other.rect.y1 + 1 && rect.y1 > other.rect.y0 - 1) hits += 1
      }
      return hits
    }
    const placed = []
    let total = 0
    items.sort((a, b) => (b.p.isCenter ? 1 : 0) - (a.p.isCenter ? 1 : 0))
    for (const it of items) {
      const out = it.p.x >= center.x ? 1 : -1
      const shifts = [0]
      for (let s = 6; s <= 78; s += 6) { shifts.push(out * s); shifts.push(-out * s) }
      const ups = lockUp ? [!!it.p.labelUp] : (it.p.labelUp ? [true, false] : [false, true])
      let best = null
      for (const up of ups) {
        for (const shift of shifts) {
          const lo = 4 + it.hw
          const hi = W - 4 - it.hw
          const cx = hi > lo ? Math.min(hi, Math.max(lo, it.p.x + shift)) : it.p.x
          const real = cx - it.p.x
          const rect = rectOf(it, up, real)
          const hits = countHits(rect, it.id, placed)
          if (!best || hits < best.hits) best = { up, shift: real, rect, hits }
          if (hits === 0) break
        }
        if (best && best.hits === 0) break
      }
      it.p.labelUp = best.up
      it.p.nameShift = best.shift
      total += best.hits
      placed.push({ id: it.id, rect: best.rect })
    }
    return total
  }

  function layoutHiveRaw(nodes, W, availH, modeKey, viewH, scale, dense, fill, cap, density, noLabels, opts) {
    const showTelemetry = !!(opts && opts.showTelemetry)
    const base0 = HIVE_MODES[modeKey] || HIVE_MODES.duo
    const d = density == null ? 1 : density
    const base = d === 1 ? base0 : {
      ...base0,
      pod: Math.round(base0.pod * d),
      coord: Math.round(base0.coord * d),
      name: Math.round(base0.name * d),
      padT: Math.round(base0.padT * d),
      padB: Math.round(base0.padB * d),
      padX: Math.round(base0.padX * d),
    }
    const M = scale === 1
      ? base
      : { ...base, pod: Math.round(base.pod * scale), coord: Math.round(base.coord * scale) }
    const beam = Math.max(BEAM_FLOOR, Math.round(base0.beam * d))
    const seg = Math.round(beam * 0.6)
    const compact = dense || modeKey === 'crowd'
    const telExtra = showTelemetry ? TELEMETRY_PILL_H : 0
    const nameH = (compact ? 18 : base0.name) + telExtra
    const satLabelH = noLabels ? 0 : nameH
    const coord = nodes.find((n) => n.coord) || nodes[0]
    const others = nodes.filter((n) => n !== coord)
    const n = others.length
    const rx = Math.max(M.coord / 2 + M.pod / 2 + beam, W / 2 - M.pod / 2 - M.padX)
    let ryNeed = 0
    for (const deg of anglesFor(n)) {
      const rad = (deg * Math.PI) / 180
      const s = Math.sin(rad)
      const dx = Math.abs(Math.cos(rad)) * rx
      let need = 0
      if (s < -0.3) {
        need = !noLabels && dx < M.coord / 2 + M.pod / 2 + Math.round(seg * 0.5) ? M.coord / 2 + M.pod / 2 + 8 * d + seg : 0
      } else if (s > 0.02) {
        if (dx - M.pod / 2 < Math.round(beam * 0.8)) need = M.coord / 2 + nameH + 8 * d + M.pod / 2 + (noLabels ? 6 : seg)
        else if (dx < Math.round(beam * 1.5)) need = M.coord / 2 + nameH + 8 * d - M.pod / 2
      }
      if (need > 0) ryNeed = Math.max(ryNeed, need / Math.max(Math.abs(s), 0.2))
    }
    const needLen = n * (M.pod + (showTelemetry ? 22 : 14) * d)
    const ryCap2 = needLen > 0 ? Math.sqrt(Math.max(0, 2 * Math.pow(needLen / (2 * Math.PI), 2) - rx * rx)) : 0
    const padTExtra = showTelemetry ? 6 : 0
    const padBExtra = showTelemetry ? 8 : 0
    const ryFloor = 56 * d
    const ryCap = Math.max(ryFloor, availH / 2 - M.pod / 2 - satLabelH - 8 * d - (M.padT + M.padB + padTExtra + padBExtra) / 2 - 2)
    const ry = fill
      ? Math.max(ryNeed, ryCap, ryFloor)
      : Math.max(ryNeed, Math.min(ryCap, Math.max(rx * 0.84, ryCap2)), ryFloor)
    const angles = evenAngles(rx, ry, n)
    let top = M.coord / 2 + 20 * d
    let bottom = M.coord / 2 + nameH + 8 * d
    for (const deg of angles) {
      const s = Math.sin((deg * Math.PI) / 180)
      const up = s < -0.3
      top = Math.max(top, -s * ry + M.pod / 2 + (up ? satLabelH + 8 * d : 0) + 2)
      bottom = Math.max(bottom, s * ry + M.pod / 2 + (up ? 0 : satLabelH + 8 * d))
    }
    let cy = M.padT + padTExtra + top
    const height = Math.round(cy + bottom + M.padB + padBExtra)
    if (viewH && height < viewH) cy += (viewH - height) / 2
    const pos = {}
    pos[coord.id] = { x: W / 2, y: cy, pod: M.coord, isCenter: true, angle: null, labelUp: false }
    others.forEach((node, i) => {
      const rad = (angles[i] * Math.PI) / 180
      pos[node.id] = {
        x: W / 2 + rx * Math.cos(rad),
        y: cy + ry * Math.sin(rad),
        pod: M.pod,
        isCenter: false,
        angle: angles[i],
        labelUp: Math.sin(rad) < -0.3,
        labelMax: cap || 0,
      }
    })
    let minX = Infinity
    let maxX = -Infinity
    for (const id of Object.keys(pos)) {
      minX = Math.min(minX, pos[id].x - pos[id].pod / 2)
      maxX = Math.max(maxX, pos[id].x + pos[id].pod / 2)
    }
    const shift = (W - (maxX - minX)) / 2 - minX
    for (const id of Object.keys(pos)) pos[id].x += shift
    const center = { x: W / 2 + shift, y: cy }
    const labelHits = noLabels
      ? 0
      : resolveLabels(pos, nodes, W, Math.max(height, viewH || 0), compact ? 16 : 28, compact ? 5 : 7, center, false, 1, opts)
    return {
      pos, center, rx, ry, height, angles, mode: M, coordId: coord.id, ringCount: n,
      strip: false, hideMeta: compact, labelHits, density: d, hideLabels: !!noLabels, showTelemetry,
    }
  }

  function layoutHive(nodes, W, availH, modeKey, viewH, density, opts) {
    const d = density == null ? 1 : density
    const showTelemetry = !!(opts && opts.showTelemetry)
    const growCap = (W - 8) / (naturalWidthOf(modeKey) * d)
    let scale = 1
    let dense = false
    let fill = false
    let cap = 0
    let L = layoutHiveRaw(nodes, W, availH, modeKey, viewH, 1, false, false, 0, d, false, opts)
    const outOfBounds = (layout) => Object.keys(layout.pos).some((id) => {
      const p = layout.pos[id]
      return p.x - p.pod / 2 < -0.5 || p.x + p.pod / 2 > W + 0.5
    })
    if (availH && L.ringCount >= 1 && L.height < availH * 0.6) {
      const grow = Math.min(1.35, (availH * 0.6) / L.height, growCap)
      if (grow > 1.06) {
        const G = layoutHiveRaw(nodes, W, availH, modeKey, viewH, grow, false, false, 0, d, false, opts)
        if (!outOfBounds(G) && G.labelHits === 0 && (G.ringCount < 2 || minSpacing(G.rx, G.ry, G.angles) >= G.mode.pod + 8)) {
          scale = grow
          L = G
        }
      }
    }
    for (let i = 0; i < 12; i++) {
      const have = L.ringCount >= 2 ? minSpacing(L.rx, L.ry, L.angles) : Infinity
      const need = L.mode.pod + 8
      if (have < need || outOfBounds(L)) {
        if (scale <= 0.42) break
        const k = have < need ? Math.max(0.75, Math.min(0.98, have / need)) : 0.94
        scale = Math.max(0.42, scale * k)
        L = layoutHiveRaw(nodes, W, availH, modeKey, viewH, scale, dense, fill, cap, d, false, opts)
        continue
      }
      if (L.labelHits > 0) {
        if (!dense) dense = true
        else if (!fill) fill = true
        else if (scale > 0.42) scale = Math.max(0.42, scale * 0.88)
        else cap = Math.max(Math.round((showTelemetry ? 58 : 40) * d), Math.round(have - 4))
        L = layoutHiveRaw(nodes, W, availH, modeKey, viewH, scale, dense, fill, cap, d, false, opts)
        continue
      }
      break
    }
    const haveNow = L.ringCount >= 2 ? minSpacing(L.rx, L.ry, L.angles) : Infinity
    const tight = L.labelHits > 0 ? Math.max(showTelemetry ? 52 : 26, Math.round(haveNow - 4)) : (cap || 999)
    if (L.labelHits > 0) L = layoutHiveRaw(nodes, W, availH, modeKey, viewH, scale, true, true, tight, d, false, opts)
    if (!showTelemetry && (L.labelHits > 0 || tight < LABEL_MIN_READABLE)) {
      L = layoutHiveRaw(nodes, W, availH, modeKey, viewH, scale, true, true, 0, d, true, opts)
    } else if (showTelemetry && L.labelHits > 0) {
      // 用户主动开启模型/Token 遥测时尽量保留胶囊；实在放不下再按截断宽兜底
      L = layoutHiveRaw(nodes, W, availH, modeKey, viewH, Math.max(0.42, scale * 0.9), true, true, Math.max(58, tight), d, false, opts)
    }
    return L
  }

  // ── 紧凑「传送带」布局：主控在左，其余在右侧一到两排 ──
  function layoutStrip(nodes, W, viewH, modeKey, density, opts) {
    const showTelemetry = !!(opts && opts.showTelemetry)
    const d = density == null ? 1 : density
    const base0 = HIVE_MODES[modeKey] || HIVE_MODES.duo
    const M = d === 1 ? base0 : { ...base0, pod: Math.round(base0.pod * d), coord: Math.round(base0.coord * d) }
    const coord = nodes.find((n) => n.coord) || nodes[0]
    const others = nodes.filter((n) => n !== coord)
    const n = others.length
    let rows = n >= 2 ? 2 : 1
    const padX = Math.round(16 * d)
    const labelH = 18 + (showTelemetry ? TELEMETRY_PILL_H : 0)
    const labelBlock = 6 + labelH
    const beamX = Math.max(BEAM_FLOOR, Math.round(base0.beam * 0.8 * d))
    const corridor = Math.max(26, Math.round(base0.beam * 0.6 * d))
    const coordSize = M.coord
    const xa = padX + coordSize / 2
    const rawPod = (r) => {
      const per = Math.ceil(n / r)
      if (per <= 1) return M.pod
      const x0 = xa + coordSize / 2 + beamX + M.pod / 2
      const xb = W - 22 * d - M.pod / 2
      return Math.min(M.pod, Math.floor((xb - x0) / (per - 1)) - 8)
    }
    let pod = rawPod(rows)
    if (rows < 3) {
      const wide = rawPod(3)
      if (pod < 22 && wide > pod + 6) { rows = 3; pod = wide }
    }
    pod = Math.max(18, pod)
    const perRow = Math.ceil(n / rows)
    const x0 = xa + coordSize / 2 + beamX + pod / 2
    const xb = W - 22 * d - pod / 2
    const rowH = pod + labelBlock
    const rowY = []
    let height
    if (rows === 2) {
      const y0 = 10 + labelBlock + pod / 2
      rowY.push(y0, y0 + pod + corridor)
      height = Math.round(rowY[1] + pod / 2 + labelBlock + 10)
    } else if (rows === 1) {
      const y = 22 + pod / 2
      rowY.push(y)
      height = Math.round(y + pod / 2 + labelBlock + 10)
    } else {
      const y0 = 12 + pod / 2
      for (let r = 0; r < rows; r++) rowY.push(y0 + r * (rowH + 10))
      height = Math.round(rowY[rows - 1] + pod / 2 + labelBlock + 10)
    }
    const cy = rows === 2 ? (rowY[0] + rowY[1]) / 2 : rowY[Math.floor(rows / 2)]
    const shiftY = viewH && viewH > height ? (viewH - height) / 2 : 0
    const spacing = perRow > 1 ? (xb - x0) / (perRow - 1) : xb - x0
    const labelMax = Math.max(showTelemetry ? 64 : 38, Math.min(showTelemetry ? 116 : 74, Math.floor(spacing + 4)))
    const pos = {}
    pos[coord.id] = { x: xa, y: cy + shiftY, pod: coordSize, isCenter: true, angle: null, labelUp: false }
    others.forEach((node, i) => {
      const row = Math.floor(i / perRow)
      const col = i % perRow
      const cnt = Math.min(perRow, n - perRow * row)
      const t = cnt === 1 ? (rows === 2 ? (row === 0 ? 0.38 : 0.62) : 0.5) : col / (cnt - 1)
      pos[node.id] = {
        x: x0 + (xb - x0) * t,
        y: rowY[Math.min(row, rowY.length - 1)] + shiftY,
        pod,
        isCenter: false,
        angle: null,
        labelUp: rows === 2 && row === 0,
        labelMax,
      }
    })
    const center = { x: xa, y: cy + shiftY }
    resolveLabels(pos, nodes, W, Math.max(height, viewH || 0), 16, 5, center, rows === 2, 1, opts)
    return {
      pos, center, rx: 0, ry: 0, height, mode: M, coordId: coord.id, ringCount: n,
      strip: true, hideMeta: false, labelHits: 0, density: d, showTelemetry,
      corridor: rows === 2 ? cy + shiftY : null,
    }
  }

  // ── 布线：径向走直线，环上互连走外弧/内弧，传送带走中间走廊；全部避开舱体与名字 ──
  function curve(s, c, e) {
    return {
      d: 'M' + s.x.toFixed(1) + ' ' + s.y.toFixed(1) + ' Q' + c.x.toFixed(1) + ' ' + c.y.toFixed(1) + ' ' + e.x.toFixed(1) + ' ' + e.y.toFixed(1),
      sx: s.x, sy: s.y, cx: c.x, cy: c.y, ex: e.x, ey: e.y,
    }
  }

  function cubic(s, c1, c2, e) {
    return {
      d: 'M' + s.x.toFixed(1) + ' ' + s.y.toFixed(1) + ' C' + c1.x.toFixed(1) + ' ' + c1.y.toFixed(1) + ' ' + c2.x.toFixed(1) + ' ' + c2.y.toFixed(1) + ' ' + e.x.toFixed(1) + ' ' + e.y.toFixed(1),
      sx: s.x, sy: s.y, c1x: c1.x, c1y: c1.y, c2x: c2.x, c2y: c2.y, ex: e.x, ey: e.y,
    }
  }

  function pointAt(p, t) {
    const u = 1 - t
    if (p.c1x != null) {
      return {
        x: u * u * u * p.sx + 3 * u * u * t * p.c1x + 3 * u * t * t * p.c2x + t * t * t * p.ex,
        y: u * u * u * p.sy + 3 * u * u * t * p.c1y + 3 * u * t * t * p.c2y + t * t * t * p.ey,
      }
    }
    return {
      x: u * u * p.sx + 2 * u * t * p.cx + t * t * p.ex,
      y: u * u * p.sy + 2 * u * t * p.cy + t * t * p.ey,
    }
  }

  function curveLength(p) {
    let len = 0
    let prev = pointAt(p, 0)
    for (let i = 1; i <= 24; i++) {
      const cur = pointAt(p, i / 24)
      len += Math.hypot(cur.x - prev.x, cur.y - prev.y)
      prev = cur
    }
    return len
  }

  function collides(p, pods, skipA, skipB, W, H) {
    for (let i = 1; i <= 20; i++) {
      const t = i / 20
      const q = pointAt(p, t)
      const x = q.x
      const y = q.y
      if (x < 3 || x > W - 3 || y < 3 || y > H - 3) return true
      for (const pod of pods) {
        const isA = pod.id === skipA
        const isB = pod.id === skipB
        if (isA || isB) {
          if (!pod.rect) continue
          if (isB || t > 0.06) {
            const rc = pod.rect
            if (x > rc.x0 && x < rc.x1 && y > rc.y0 && y < rc.y1) return true
          }
          continue
        }
        if (Math.hypot(x - pod.x, y - pod.y) < pod.pod / 2 + 10) return true
        const rc = pod.rect
        if (rc && x > rc.x0 && x < rc.x1 && y > rc.y0 && y < rc.y1) return true
      }
    }
    return false
  }

  function routeBeam(a, b, L, pods, W, H) {
    const ra = a.pod / 2
    const rb = b.pod / 2
    const dx = b.x - a.x
    const dy = b.y - a.y
    const len = Math.hypot(dx, dy) || 1
    const ux = dx / len
    const uy = dy / len
    const s = { x: a.x + ux * (ra + 8), y: a.y + uy * (ra + 8) }
    const e = { x: b.x - ux * (rb + 8), y: b.y - uy * (rb + 8) }
    const mid = { x: (s.x + e.x) / 2, y: (s.y + e.y) / 2 }
    const chord = Math.hypot(e.x - s.x, e.y - s.y)
    const nx = -uy
    const ny = ux
    const cands = []
    if (L.strip && L.corridor != null) {
      const cy = L.corridor
      const s2 = a.isCenter
        ? { x: a.x + (b.x >= a.x ? 1 : -1) * (ra + 8), y: a.y }
        : { x: a.x, y: a.y + (cy > a.y ? 1 : -1) * (ra + 8) }
      const e2 = b.isCenter
        ? { x: b.x - (b.x >= a.x ? 1 : -1) * (rb + 8), y: b.y }
        : { x: b.x, y: b.y + (cy > b.y ? 1 : -1) * (rb + 8) }
      const span = e2.x - s2.x
      for (const k of [0.16, 0.3, 0.46]) {
        cands.push(cubic(s2, { x: s2.x + span * k, y: cy }, { x: e2.x - span * k, y: cy }, e2))
      }
    }
    if (a.isCenter || b.isCenter) {
      if (L.strip) {
        const toMid = mid.y - L.center.y > 0 ? -1 : 1
        for (const k of [0.14, 0.28, 0.42, 0.6]) {
          cands.push({ x: mid.x, y: mid.y + toMid * chord * k })
          cands.push({ x: mid.x, y: mid.y - toMid * chord * k })
        }
      } else {
        for (const k of [0.08, 0.16, 0.26, 0.38, 0.52]) {
          cands.push({ x: mid.x + nx * chord * k, y: mid.y + ny * chord * k })
          cands.push({ x: mid.x - nx * chord * k, y: mid.y - ny * chord * k })
        }
      }
    } else {
      let ox = mid.x - L.center.x
      let oy = mid.y - L.center.y
      let ol = Math.hypot(ox, oy)
      if (ol < 10) { ox = nx; oy = ny; ol = 1 }
      ox /= ol
      oy /= ol
      for (let k = 0.08; k <= 0.96; k += 0.06) {
        cands.push({ x: mid.x + ox * chord * k, y: mid.y + oy * chord * k })
        cands.push({ x: mid.x - ox * chord * k, y: mid.y - oy * chord * k })
        cands.push({ x: mid.x + nx * chord * k, y: mid.y + ny * chord * k })
        cands.push({ x: mid.x - nx * chord * k, y: mid.y - ny * chord * k })
      }
    }
    let picked = null
    const sourcePod = pods.find((p) => p.id === a.id)
    const starts = [s]
    if (sourcePod && sourcePod.rect) {
      const rc = sourcePod.rect
      const crossesSource = (s.x > rc.x0 && s.x < rc.x1 && s.y > rc.y0 && s.y < rc.y1)
        || (dy > 0 && !a.labelUp && Math.abs(dx) < (rc.x1 - rc.x0) * 0.75)
      if (crossesSource) {
        const baseA = Math.atan2(s.y - a.y, s.x - a.x)
        for (const da of [0.95, -0.95, 1.45, -1.45]) {
          starts.push({ x: a.x + Math.cos(baseA + da) * (ra + 8), y: a.y + Math.sin(baseA + da) * (ra + 8) })
        }
        const midRcY = (rc.y0 + rc.y1) / 2
        cands.push({ x: rc.x1 + 18, y: midRcY })
        cands.push({ x: rc.x0 - 18, y: midRcY })
        cands.push({ x: rc.x1 + 28, y: rc.y1 + 12 })
        cands.push({ x: rc.x0 - 28, y: rc.y1 + 12 })
      }
    }
    const target = pods.find((p) => p.id === b.id)
    const ends = [e]
    if (target && target.rect && e.x > target.rect.x0 && e.x < target.rect.x1 && e.y > target.rect.y0 && e.y < target.rect.y1) {
      const base = Math.atan2(e.y - b.y, e.x - b.x)
      for (const d of [1.05, -1.05, 1.6, -1.6]) {
        ends.push({ x: b.x + Math.cos(base + d) * (rb + 8), y: b.y + Math.sin(base + d) * (rb + 8) })
      }
    }
    for (const cand of cands) {
      if (cand.d) {
        if (!collides(cand, pods, a.id, b.id, W, H)) { picked = cand; break }
        continue
      }
      for (const st of starts) {
        for (const end of ends) {
          const p = curve(st, cand, end)
          if (!collides(p, pods, a.id, b.id, W, H)) { picked = p; break }
        }
        if (picked) break
      }
      if (picked) break
    }
    if (!picked) picked = curve(s, mid, e)
    picked.len = curveLength(picked)
    const tx = picked.ex - (picked.c1x != null ? picked.c2x : picked.cx)
    const ty = picked.ey - (picked.c1y != null ? picked.c2y : picked.cy)
    const tl = Math.hypot(tx, ty) || 1
    picked.angle = (Math.atan2(ty / tl, tx / tl) * 180) / Math.PI
    return picked
  }

  // ── 图标 ──
  function strokeProps() {
    return { fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round' }
  }

  function HudIcon({ name, size = 16 }) {
    const common = strokeProps()
    let body = null
    if (name === 'telemetry') {
      // 芯片/遥测图标：直观表达 AI 模型与 Token 消耗开关
      body = h(Fragment, null,
        h('rect', { x: 6, y: 6, width: 12, height: 12, rx: 2.5, ...common }),
        h('rect', { x: 9.5, y: 9.5, width: 5, height: 5, rx: 1, ...common }),
        h('path', { d: 'M9 2.5v3.5M15 2.5v3.5M9 18v3.5M15 18v3.5M2.5 9h3.5M2.5 15h3.5M18 9h3.5M18 15h3.5', ...common }))
    } else if (name === 'sun') {
      body = h(Fragment, null,
        h('circle', { cx: 12, cy: 12, r: 4, ...common }),
        h('path', { d: 'M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4', ...common }))
    } else if (name === 'moon') {
      body = h('path', { d: 'M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5 8.5 8.5 0 1 0 20.5 14.2Z', ...common })
    } else if (name === 'motion') {
      body = h('path', { d: 'M3 12h4l2.5-6 5 12 2.5-6h4', ...common })
    } else if (name === 'still') {
      body = h('path', { d: 'M8 5v14M16 5v14', ...common })
    } else if (name === 'refresh') {
      body = h(Fragment, null,
        h('path', { d: 'M20 7v5h-5M4 17v-5h5', ...common }),
        h('path', { d: 'M6.1 8a7 7 0 0 1 11.6-2L20 8M4 16l2.3 2A7 7 0 0 0 18 16', ...common }))
    } else if (name === 'alert') {
      body = h(Fragment, null,
        h('path', { d: 'M12 8v5M12 16h.01', ...common }),
        h('path', { d: 'M10.3 4.1 2.6 17.2A2 2 0 0 0 4.3 20h15.4a2 2 0 0 0 1.7-2.8L13.7 4.1a2 2 0 0 0-3.4 0Z', ...common }))
    }
    return h('svg', { width: size, height: size, viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false', style: { display: 'block' } }, body)
  }

  function BrandGlyph({ size = 18, stroke = 1.9 }) {
    return h('svg', {
      viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor',
      strokeWidth: stroke, strokeLinecap: 'round', 'aria-hidden': 'true', focusable: 'false', style: { display: 'block' },
    },
    h('path', { d: 'M12 6.5v5M12 11.5l-5 4M12 11.5l5 4' }),
    h('circle', { cx: 12, cy: 5, r: 2.4, fill: 'currentColor', stroke: 'none' }),
    h('circle', { cx: 7, cy: 17.5, r: 2.1, fill: 'currentColor', stroke: 'none' }),
    h('circle', { cx: 17, cy: 17.5, r: 2.1, fill: 'currentColor', stroke: 'none' }))
  }

  function UserGlyph({ size = 20 }) {
    return h('svg', {
      viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor',
      strokeWidth: 1.6, strokeLinecap: 'round', 'aria-hidden': 'true', focusable: 'false', style: { display: 'block' },
    },
    h('circle', { cx: 12, cy: 8.5, r: 3.6 }),
    h('path', { d: 'M4.6 20c1.2-3.6 4-5.4 7.4-5.4s6.2 1.8 7.4 5.4' }))
  }

  // ── WebGL / Canvas2D 舞台层（单共享 WebGL 上下文，0 SVG blur 开销） ──
  const hasStageCanvas = () => typeof document !== 'undefined' && typeof document.createElement === 'function' && typeof getStageEngine === 'function'

  const HiveGlStage = memo(function HiveGlStage({ scene }) {
    const canvasRef = useRef(null)
    const handleRef = useRef(null)
    useEffect(() => {
      const el = canvasRef.current
      if (!el || !hasStageCanvas()) return undefined
      const handle = getStageEngine().register(el)
      handleRef.current = handle
      if (scene) handle.update(scene)
      return () => {
        handle.destroy()
        handleRef.current = null
      }
    }, [])
    useEffect(() => {
      if (handleRef.current && scene) handleRef.current.update(scene)
    }, [scene])
    return h('canvas', {
      ref: canvasRef,
      className: 'dsb-gl-canvas',
      'data-dsbot-board-gl': '1',
      'aria-hidden': 'true',
      style: {
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        display: 'block',
        pointerEvents: 'none',
        zIndex: 0,
      },
    })
  })

  // SVG 兜底光束（仅在无 Canvas 的 Node 回归或极端受限宿主里使用；不用 feGaussianBlur）
  function svgFallbackBeams(routes, L, W, H, modeKey, uid, motion) {
    const orbit = !L.strip && (L.ringCount > 2 || (modeKey === 'solo' && L.ringCount > 0))
      ? h('ellipse', { key: 'orbit', className: 'dsb-orbit', cx: L.center.x.toFixed(1), cy: L.center.y.toFixed(1), rx: L.rx.toFixed(1), ry: L.ry.toFixed(1) })
      : null
    const beams = routes.map((item, i) => {
      const isWait = item.kind === 'wait'
      const p = item.route
      const color = isWait ? 'var(--dsb-wait)' : 'var(--dsb-cyan)'
      const dur = isWait ? 3.2 : 2.0
      return h(Fragment, { key: item.from + '>' + item.to + ':' + item.kind + ':' + i },
        h('path', {
          className: 'dsb-beam',
          d: p.d, fill: 'none', stroke: color, strokeWidth: isWait ? 5.5 : 6.5,
          strokeLinecap: 'round', opacity: 0.22,
          strokeDasharray: isWait ? '4 6' : undefined,
        }),
        h('path', {
          d: p.d, fill: 'none', stroke: color, strokeWidth: isWait ? 2 : 2.5,
          strokeLinecap: 'round', opacity: 0.9,
          strokeDasharray: isWait ? '4 6' : undefined,
        }),
        motion ? h('circle', { r: isWait ? 2.8 : 3.4, fill: isWait ? '#ffe2a6' : '#e8fbff' },
          h('animateMotion', { dur: dur + 's', repeatCount: 'indefinite', path: p.d, calcMode: 'linear', keyPoints: '0;1', keyTimes: '0;1' })) : null,
        h('path', {
          d: 'M-5 -4 L1 0 L-5 4', fill: 'none', stroke: color, strokeWidth: 2,
          strokeLinecap: 'round', strokeLinejoin: 'round',
          transform: 'translate(' + p.ex.toFixed(1) + ' ' + p.ey.toFixed(1) + ') rotate(' + p.angle.toFixed(1) + ')',
        }))
    })
    return h('svg', {
      key: 'beams', className: 'dsb-beams', viewBox: '0 0 ' + W + ' ' + H,
      'aria-hidden': 'true', focusable: 'false',
    }, orbit, beams)
  }

  // 头像图片：加载失败时回退到形状/字母，避免宿主里出现破图占位
  function AvatarImg({ src, alt, style, fallback }) {
    const [bad, setBad] = useState(false)
    useEffect(() => { setBad(false) }, [src])
    if (!src || bad) return fallback || null
    return h('img', { src, alt: alt || '', style, onError: () => { setBad(true) } })
  }

  function matchesSessionId(currentSessionId, ...ids) {
    if (!currentSessionId) return false
    const cur = String(currentSessionId)
    const curShort = cur.replace(/^session-/, '')
    for (const raw of ids) {
      if (!raw) continue
      const s = String(raw)
      if (s === cur || s.replace(/^session-/, '') === curShort) return true
    }
    return false
  }

  // ── 角色舱（React.memo 隔离，单节点悬停不重绘整组 SVG） ──
  const HivePod = memo(function HivePod({
    node, p, modeKey, uid, motion, hideLabels, telemetryOn, telemetryLoaded, telemetryStat,
    useGl, focused, dimmed, isCurrent, onHover, onOpenSession,
  }) {
    // PR #2 修复：未显式声明活跃状态的节点默认显示「待命」（idle），不误报「工作中」
    const status = node.isUser ? 'user' : (node.failed ? 'failed' : (node.activeStatus || 'idle'))
    const statusText = HIVE_STATUS_TEXT[status] || '待命'
    const size = Math.round(p.pod * 0.62)
    const mark = node.shape ? characterMarkupOf(node.shape, size) : null
    const glyph = mark
      ? h('svg', {
        width: size, height: size, viewBox: '-50 -50 100 100', 'aria-hidden': 'true', focusable: 'false',
        style: { width: size, height: size, display: 'block', flex: '0 0 auto' },
      },
        renderCharacter(h, {
          def: mark.def, id: mark.id, r: 50, color: node.color,
          uid: uid + '-' + node.id, status,
          reducedMotion: !motion, active: true, seed: node.name, nodeKey: node.id,
        }))
      : h('span', { className: 'dsb-pod__letter' }, String(node.name || '?').slice(0, 1))
    let inner
    if (node.isUser) {
      inner = h('span', { className: 'dsb-pod__user' }, h(UserGlyph, { size: Math.round(p.pod * 0.42) }))
    } else if (node.avatar && node.avatar.image) {
      const box = Math.round(p.pod * 0.74)
      inner = h('span', { className: 'dsb-pod__char', style: { width: box, height: box } },
        h(AvatarImg, { src: node.avatar.image, alt: '', fallback: glyph }))
    } else {
      inner = h('span', { className: 'dsb-pod__char' }, glyph)
    }
    const ring = useGl
      ? null
      : h('svg', { className: 'dsb-pod__ring', viewBox: '0 0 100 100', 'aria-hidden': 'true', focusable: 'false' },
        h('circle', { className: 'dsb-halo', cx: 50, cy: 50, r: 47 }),
        h('circle', { className: 'dsb-tick', cx: 50, cy: 50, r: 47 }),
        node.coord ? h('circle', { className: 'dsb-gold', cx: 50, cy: 50, r: 52 }) : null,
        h('circle', { className: 'dsb-arc', cx: 50, cy: 50, r: 47 }))

    const tel = telemetryOn && !node.isUser
      ? telemetryTextOf(node, telemetryStat ? { [node.id]: telemetryStat } : null, telemetryLoaded)
      : null
    const telPill = tel
      ? h('div', { className: 'dsb-pod__telemetry', 'data-dsbot-board-telemetry': '1' },
        tel.modelText ? h('span', { className: 'dsb-pod__model', title: node.model || tel.modelText }, tel.modelText) : null,
        tel.tokText ? h('span', { className: 'dsb-pod__tokens', title: 'Token 消耗 ' + tel.tokText }, tel.tokText) : null)
      : null

    const label = hideLabels && !node.coord && !telPill
      ? null
      : h('div', { className: 'dsb-pod__label' },
        h('div', { className: 'dsb-pod__name' },
          node.coord ? h('span', { className: 'dsb-pod__crown' }, '主控') : null,
          h('span', { title: node.name }, node.name)),
        modeKey === 'crowd' || modeKey === 'strip'
          ? null
          : h('div', { className: 'dsb-pod__meta' }, h('i'), statusText),
        telPill)

    const labelW = Math.min(estimateLabelWidth(node, 1, telemetryOn, telemetryStat ? { [node.id]: telemetryStat } : null), p.labelMax || 999)
    const nameMax = node.coord ? Math.max(40, Math.round(labelW - 33)) : (p.labelMax || 0)
    const telMax = Math.max(58, Math.round(p.labelMax ? Math.min(148, p.labelMax + 8) : (node.coord ? 164 : 142)))
    let avaSeed = 0
    const seedText = String(node.id || node.name || '')
    for (let i = 0; i < seedText.length; i++) avaSeed = (avaSeed * 31 + seedText.charCodeAt(i)) >>> 0
    const style = {
      left: p.x.toFixed(1) + 'px',
      top: p.y.toFixed(1) + 'px',
      '--dsb-pod': p.pod + 'px',
      '--dsb-tint': tintOf(node.color),
      '--dsb-shift': (p.nameShift || 0).toFixed(1) + 'px',
      '--dsb-name-max': nameMax ? nameMax + 'px' : undefined,
      '--dsb-tel-max': telMax + 'px',
      '--dsb-label-w': labelW + 'px',
      '--dsb-ava-delay': (-((avaSeed % 30) / 10)).toFixed(1) + 's',
    }
    const cls = 'dsb-pod dsb-pod--' + status
      + (node.coord ? ' dsb-pod--coord' : '')
      + (p.labelUp ? ' dsb-pod--up' : '')
      + (focused ? ' dsb-pod--focused' : '')
      + (dimmed ? ' dsb-pod--dimmed' : '')
    const cornerBadge = status === 'approval'
      ? h('span', { className: 'dsb-pod__badge dsb-pod__badge--approval', 'aria-hidden': 'true' }, '!')
      : (status === 'failed'
        ? h('span', { className: 'dsb-pod__badge dsb-pod__badge--failed', 'aria-hidden': 'true' }, '×')
        : null)
    const body = h('div', { className: 'dsb-pod__body' }, ring, inner, cornerBadge)

    const titleParts = [node.name, statusText]
    if (node.model) titleParts.push(node.model)
    if (telemetryStat && telemetryStat.tokens > 0) titleParts.push(formatTokensShort(telemetryStat.tokens) + ' tok')
    const fullTitle = titleParts.join(' · ')

    if (node.isUser) {
      return h('div', { key: node.id, className: cls + ' dsb-pod--static', style, 'aria-hidden': 'true' },
        !useGl ? h('div', { className: 'dsb-pod__glow' }) : null,
        body,
        label)
    }
    return h('button', {
      type: 'button',
      className: cls,
      style,
      title: fullTitle,
      'data-current': isCurrent ? 'true' : undefined,
      'aria-current': isCurrent ? 'page' : undefined,
      'aria-label': '打开 ' + node.name + ' 的会话（' + statusText + (node.model ? '，模型 ' + node.model : '') + '）',
      onMouseEnter: () => { if (onHover) onHover(node.id) },
      onMouseLeave: () => { if (onHover) onHover(null) },
      onFocus: () => { if (onHover) onHover(node.id) },
      onBlur: () => { if (onHover) onHover(null) },
      onKeyDown: (ev) => {
        if (ev && ev.key === 'Escape') {
          if (onHover) onHover(null)
          if (ev.currentTarget && typeof ev.currentTarget.blur === 'function') ev.currentTarget.blur()
        }
      },
      onClick: (ev) => {
        if (onHover) onHover(null)
        if (ev && ev.currentTarget && typeof ev.currentTarget.blur === 'function') ev.currentTarget.blur()
        if (onOpenSession && !node.isUser) {
          onOpenSession({
            kind: 'bot',
            botId: node.id,
            sessionId: node.sessionId || node.id,
            key: node.key,
            name: node.name,
          })
        }
      },
    },
    !useGl ? h('div', { className: 'dsb-pod__glow' }) : null,
    !useGl && (status === 'waiting' || status === 'approval') ? h('div', { className: 'dsb-pod__pulse' }) : null,
    body,
    label)
  })

  // ── 悬停/聚焦详情浮卡 ──
  function HiveInspector({ node, p, W, H, edges, nodeById, telemetryStat, isCurrent }) {
    if (!node || !p || node.isUser || W < 180 || H < 120) return null
    const status = node.failed ? 'failed' : (node.activeStatus || 'idle')
    const statusText = HIVE_STATUS_TEXT[status] || '待命'
    const tipW = Math.min(218, Math.max(156, W - 16))
    const estH = 158
    const rightX = p.x + p.pod / 2 + 16
    const leftX = p.x - p.pod / 2 - 16 - tipW
    const rightFits = rightX + tipW <= W - 8
    const leftFits = leftX >= 8
    let left
    let top
    if (rightFits && (!leftFits || p.x <= W * 0.54)) {
      left = rightX
      top = Math.max(8, Math.min(H - estH - 8, p.y - estH * 0.52))
    } else if (leftFits) {
      left = leftX
      top = Math.max(8, Math.min(H - estH - 8, p.y - estH * 0.52))
    } else {
      // 水平居中的节点（如顶/中/底节点）：自动放到舱体正下方或正上方，彻底避免回弹盖住被悬停节点
      left = Math.max(8, Math.min(W - tipW - 8, p.x - tipW / 2))
      const belowTop = p.y + p.pod / 2 + (p.labelUp ? 14 : 58)
      const aboveTop = p.y - p.pod / 2 - (p.labelUp ? 58 : 14) - estH
      if (p.y < H * 0.52 && belowTop + estH <= H - 8) top = belowTop
      else if (aboveTop >= 8) top = aboveTop
      else top = Math.max(8, Math.min(H - estH - 8, p.y < H * 0.5 ? belowTop : aboveTop))
    }

    const outgoing = []
    const incoming = []
    for (const e of edges) {
      if (e.from === node.id) {
        const target = nodeById[e.to]
        if (target) outgoing.push((e.kind === 'wait' ? '等 ' : '→ ') + target.name)
      } else if (e.to === node.id) {
        const src = nodeById[e.from]
        if (src) incoming.push((e.kind === 'wait' ? '被等 ← ' : '← ') + src.name)
      }
    }
    const relLine = outgoing.concat(incoming).slice(0, 3).join(' · ')
    const elapsed = node.since != null ? formatElapsed(node.since) : ''
    const hasTok = telemetryStat && telemetryStat.tokens > 0
    const modelLine = node.model || node.modelShort || ''
    const providerSuffix = node.providerName && !modelLine.includes(node.providerName) ? ' · ' + node.providerName : ''

    return h('div', {
      className: 'dsb-inspector',
      'data-dsbot-board-inspector': node.id,
      style: { left: Math.round(left) + 'px', top: Math.round(top) + 'px', width: Math.round(tipW) + 'px' },
      'aria-hidden': 'true',
    },
    h('div', { className: 'dsb-inspector__head' },
      h('span', { className: 'dsb-inspector__name' }, node.name),
      h('span', { className: 'dsb-inspector__badge', 'data-status': status }, statusText)),
    modelLine
      ? h('div', { className: 'dsb-inspector__row' },
        h('span', { className: 'dsb-inspector__k' }, '模型'),
        h('span', { className: 'dsb-inspector__v' }, modelLine + providerSuffix))
      : null,
    hasTok
      ? h('div', { className: 'dsb-inspector__row' },
        h('span', { className: 'dsb-inspector__k' }, '今日 Token'),
        h('span', { className: 'dsb-inspector__v dsb-inspector__v--tok' },
          formatTokensShort(telemetryStat.tokens)
          + (telemetryStat.cacheHitPct > 0 ? ' · 缓存 ' + telemetryStat.cacheHitPct + '%' : '')))
      : null,
    hasTok && (telemetryStat.input > 0 || telemetryStat.output > 0)
      ? h('div', { className: 'dsb-inspector__row' },
        h('span', { className: 'dsb-inspector__k' }, '入 / 出'),
        h('span', { className: 'dsb-inspector__v' },
          formatTokensShort(telemetryStat.input + telemetryStat.cacheRead) + ' / ' + formatTokensShort(telemetryStat.output)
          + (telemetryStat.contextPct != null ? ' · 上下文 ' + telemetryStat.contextPct + '%' : '')))
      : null,
    node.approval
      ? h('div', { className: 'dsb-inspector__row' },
        h('span', { className: 'dsb-inspector__k' }, '待确认'),
        h('span', { className: 'dsb-inspector__v' },
          (node.approval.tool ? node.approval.tool + (node.approval.text ? ' · ' : '') : '') + (node.approval.text || '需要用户批准')))
      : (node.tool || node.note
        ? h('div', { className: 'dsb-inspector__row' },
          h('span', { className: 'dsb-inspector__k' }, node.tool ? '工具' : '当前'),
          h('span', { className: 'dsb-inspector__v' }, node.tool || node.note))
        : null),
    relLine ? h('div', { className: 'dsb-inspector__rel' }, relLine) : null,
    h('div', { className: 'dsb-inspector__hint' },
      h('span', null, elapsed ? '已运行 ' + elapsed : (node.engine ? '引擎 ' + node.engine : '活跃节点')),
      h('span', null, status === 'approval'
        ? (isCurrent ? '当前会话 · 请确认' : '点击前往确认 ↗')
        : (isCurrent ? '当前会话' : '点击进会话 ↗'))))
  }

  // ── 组件：任务卡（布局与光束全 memo，悬停只刷新轻量焦点状态） ──
  function HiveCard({
    group, index, stageW, availH, budget, fill, modeKey, density, motion,
    themeName, telemetryOn, telemetryLoaded, telemetryByBot, currentSessionId, onOpenSession, instanceId, naturalFromParent,
  }) {
    const layoutOpts = useMemo(
      () => (telemetryOn ? { showTelemetry: true, telemetryByBot } : null),
      [telemetryOn, telemetryByBot],
    )
    const natural = useMemo(
      () => (naturalFromParent != null
        ? naturalFromParent
        : (stageW ? layoutHive(group.nodes, stageW, availH, modeKey, 0, density, layoutOpts).height : 0)),
      [naturalFromParent, group, stageW, availH, modeKey, density, layoutOpts],
    )
    const strip = !fill && budget != null && budget < natural + HIVE_HEAD_H
    const probe = useMemo(
      () => (strip && stageW ? layoutStrip(group.nodes, stageW, 0, modeKey, density, layoutOpts).height : natural),
      [strip, group, stageW, modeKey, natural, density, layoutOpts],
    )
    const stageH = fill ? null : (strip ? Math.max(probe, budget - HIVE_HEAD_H) : natural)

    const [box, setBox] = useState(null)
    const [hoveredId, setHoveredId] = useState(null)
    const ref = useRef(null)

    // 用 ResizeObserver 替代无依赖 useLayoutEffect，彻底消灭每次渲染的同步回流
    useLayoutEffect(() => {
      const el = ref.current
      if (!el) return undefined
      const measure = () => {
        const w = Math.round(el.clientWidth)
        const hgt = Math.round(el.clientHeight)
        if (hgt <= 0) return
        setBox((prev) => (prev && Math.abs(prev.w - w) <= 1 && Math.abs(prev.h - hgt) <= 1 ? prev : { w, h: hgt }))
      }
      measure()
      if (typeof ResizeObserver === 'undefined') return undefined
      const ro = new ResizeObserver(measure)
      ro.observe(el)
      return () => ro.disconnect()
    }, [])

    const W = box ? box.w : stageW
    const H = box ? box.h : (stageH || availH)

    const L = useMemo(
      () => (W
        ? (strip
          ? layoutStrip(group.nodes, W, H, modeKey, density, layoutOpts)
          : layoutHive(group.nodes, W, availH, modeKey, H, density, layoutOpts))
        : null),
      [group, W, H, availH, modeKey, strip, density, layoutOpts],
    )

    const edges = useMemo(() => edgesOf(group), [group])

    const effMode = L ? (L.strip ? 'strip' : (L.hideMeta ? 'crowd' : modeKey)) : modeKey

    const routes = useMemo(() => {
      if (!L || !W || !H) return []
      const compact = effMode !== modeKey || modeKey === 'crowd'
      const baseLabelH = compact ? 16 : 28
      const gap = compact ? 5 : 7
      const pods = []
      for (const node of group.nodes) {
        const p = L.pos[node.id]
        if (!p) continue
        const sh = p.nameShift || 0
        const hasTel = telemetryOn && !node.isUser && !!telemetryTextOf(node, telemetryByBot)
        const labelH = baseLabelH + (hasTel ? TELEMETRY_PILL_H : 0)
        const half = Math.min(estimateLabelWidth(node, 1, telemetryOn, telemetryByBot), p.labelMax || 999) / 2
        const pad = 5
        const rect = L.hideLabels && !node.coord && !hasTel
          ? null
          : (p.labelUp
            ? { x0: p.x - half - pad + sh, x1: p.x + half + pad + sh, y0: p.y - p.pod / 2 - gap - labelH - 2, y1: p.y - p.pod / 2 - 3 }
            : { x0: p.x - half - pad + sh, x1: p.x + half + pad + sh, y0: p.y + p.pod / 2 + 3, y1: p.y + p.pod / 2 + gap + labelH + 2 })
        pods.push({ id: node.id, x: p.x, y: p.y, pod: p.pod, rect })
      }
      const out = []
      edges.forEach((edge) => {
        const a = L.pos[edge.from]
        const b = L.pos[edge.to]
        if (!a || !b) return
        const route = routeBeam(
          { id: edge.from, x: a.x, y: a.y, pod: a.pod, isCenter: a.isCenter },
          { id: edge.to, x: b.x, y: b.y, pod: b.pod, isCenter: b.isCenter },
          L, pods, W, H,
        )
        out.push({ from: edge.from, to: edge.to, kind: edge.kind, route })
      })
      return out
    }, [group, L, W, H, effMode, modeKey, edges, telemetryOn, telemetryByBot])

    const nodeById = useMemo(() => {
      const map = {}
      for (const n of group.nodes) map[n.id] = n
      return map
    }, [group])

    const activeHoverId = hoveredId && nodeById[hoveredId] ? hoveredId : null

    const connectedSet = useMemo(() => {
      if (!activeHoverId) return null
      const set = { [activeHoverId]: 1 }
      for (const e of edges) {
        if (e.from === activeHoverId) set[e.to] = 1
        if (e.to === activeHoverId) set[e.from] = 1
      }
      return set
    }, [activeHoverId, edges])

    const coord = group.nodes.find((n) => n.coord) || group.nodes[0]
    const cardTint = tintOf(coord && coord.color)
    const dark = themeName !== 'light'

    const glScene = useMemo(() => {
      if (!L || !W || !H) return null
      const showOrbit = !L.strip && (L.ringCount > 2 || (modeKey === 'solo' && L.ringCount > 0))
      return {
        width: W,
        height: H,
        dark,
        motion,
        cardTint,
        orbit: showOrbit ? { cx: L.center.x, cy: L.center.y, rx: L.rx, ry: L.ry } : null,
        corridor: L.strip && L.corridor != null ? L.corridor : null,
        pods: group.nodes.map((node) => {
          const p = L.pos[node.id]
          if (!p) return null
          const status = node.isUser ? 'user' : (node.failed ? 'failed' : (node.activeStatus || 'idle'))
          return {
            id: node.id,
            x: p.x,
            y: p.y,
            pod: p.pod,
            tint: tintOf(node.color),
            status,
            coord: !!node.coord,
            focused: activeHoverId === node.id,
            dimmed: !!(connectedSet && !connectedSet[node.id]),
          }
        }).filter(Boolean),
        beams: routes.map((item) => {
          const rel = !!(activeHoverId && (item.from === activeHoverId || item.to === activeHoverId))
          return {
            from: item.from,
            to: item.to,
            kind: item.kind,
            route: item.route,
            focused: rel,
            dimmed: !!(activeHoverId && !rel),
          }
        }),
      }
    }, [L, W, H, dark, motion, cardTint, modeKey, group, routes, activeHoverId, connectedSet])

    if (!L) return null
    const botCount = group.nodes.filter((n) => !n.isUser).length
    const waitCount = group.nodes.filter((n) => n.activeStatus === 'waiting').length
    const approvalCount = group.nodes.filter((n) => n.activeStatus === 'approval').length
    const hasCurEdge = edges.some((e) => e.kind === 'cur')
    const hasWaitEdge = edges.some((e) => e.kind === 'wait')
    const showLegend = W >= 320 && (hasCurEdge || hasWaitEdge)
    const hoveredNode = activeHoverId ? nodeById[activeHoverId] : null
    const uid = instanceId + 'dsb' + index
    const useGl = hasStageCanvas()
    const canOpenRoom = !!(onOpenSession && group.roomId)

    const denseCard = botCount >= 6 || strip || modeKey === 'crowd' || !!L.hideMeta

    return h('section', {
      className: 'dsb-task',
      'data-mode': strip ? 'strip' : (L.hideMeta ? 'crowd' : modeKey),
      'data-dense': denseCard ? 'true' : undefined,
      'data-active-group': group.id,
      style: { '--dsb-card-tint': cardTint },
    },
    h('div', { className: 'dsb-task__head' },
      h('span', { className: 'dsb-task__dot' }),
      canOpenRoom
        ? h('button', {
          type: 'button',
          className: 'dsb-task__name dsb-task__name--link',
          'data-dsbot-board-open-room': group.roomId,
          title: '打开群聊 · ' + group.label,
          'aria-label': '打开群聊 ' + group.label,
          onClick: () => onOpenSession({
            kind: 'room',
            roomId: group.roomId,
            sessionId: group.roomSessionId || group.roomId,
            key: group.roomId,
            name: group.label,
          }),
        },
        h('span', { className: 'dsb-task__name-text' }, group.label),
        h('span', { className: 'dsb-task__jump', 'aria-hidden': 'true' }, '↗'))
        : h('span', { className: 'dsb-task__name', title: group.label }, group.label),
      showLegend
        ? h('span', { className: 'dsb-task__legend', 'aria-hidden': 'true' },
          hasCurEdge ? h('span', null, h('i', { className: 'dsb-leg-cur' }), '派活') : null,
          hasWaitEdge ? h('span', null, h('i', { className: 'dsb-leg-wait' }), '等回执') : null)
        : null,
      h('span', { className: 'dsb-task__stats' },
        h('b', null, String(botCount)), 'Bot',
        waitCount ? h(Fragment, null, ' · ', h('b', { className: 'dsb-amber' }, String(waitCount)), '等待') : null,
        approvalCount ? h(Fragment, null, ' · ', h('b', { className: 'dsb-amber' }, String(approvalCount)), '待确认') : null)),
    h('div', {
      className: 'dsb-stage',
      ref,
      style: Object.assign({ '--dsb-pk': String(density) }, stageH != null ? { height: stageH } : null),
    },
      useGl
        ? h(HiveGlStage, { scene: glScene })
        : svgFallbackBeams(routes, L, W, H, strip ? 'strip' : modeKey, uid, motion),
      group.nodes.map((node) => {
        const p = L.pos[node.id]
        if (!p) return null
        return h(HivePod, {
          key: node.id,
          node,
          p,
          modeKey: effMode,
          uid,
          motion,
          hideLabels: !!L.hideLabels,
          telemetryOn,
          telemetryLoaded,
          telemetryStat: telemetryByBot ? telemetryByBot[node.id] : null,
          useGl,
          focused: activeHoverId === node.id,
          dimmed: !!(connectedSet && !connectedSet[node.id]),
          isCurrent: matchesSessionId(currentSessionId, node.id, node.sessionId),
          onHover: setHoveredId,
          onOpenSession,
        })
      }),
      hoveredNode
        ? h(HiveInspector, {
          node: hoveredNode,
          p: L.pos[hoveredNode.id],
          W,
          H,
          edges,
          nodeById,
          telemetryStat: telemetryByBot ? telemetryByBot[hoveredNode.id] : null,
          isCurrent: matchesSessionId(currentSessionId, hoveredNode.id, hoveredNode.sessionId),
        })
        : null))
  }

  // ── 组件：画布（量宽高 → 算一次自然高度并透传给子卡，不再重复计算） ──
  function HiveCanvas({ groups, modeKey, motion, themeName, telemetryOn, telemetryLoaded, telemetryByBot, currentSessionId, onOpenSession }) {
    const ref = useRef(null)
    const instanceId = useInstanceId()
    const [size, setSize] = useState({ w: 0, h: 0 })
    useLayoutEffect(() => {
      const el = ref.current
      if (!el) return undefined
      const measure = () => {
        const w = Math.round(el.clientWidth)
        const hgt = Math.round(el.clientHeight)
        setSize((prev) => (prev.w === w && prev.h === hgt ? prev : { w, h: hgt }))
      }
      measure()
      if (typeof ResizeObserver === 'undefined') return undefined
      const ro = new ResizeObserver(measure)
      ro.observe(el)
      return () => ro.disconnect()
    }, [])

    const cols = size.w >= 760 && groups.length > 1 ? 2 : 1
    const rows = Math.max(1, Math.ceil(groups.length / cols))
    const stageW = size.w ? Math.max(140, Math.floor((size.w - HIVE_PAD_X * 2 - HIVE_GAP * (cols - 1)) / cols) - 2) : 0
    const availH = size.h ? Math.max(120, Math.floor((size.h - HIVE_PAD_Y - HIVE_GAP * (rows - 1)) / rows) - HIVE_HEAD_H) : 0
    const density = stageW ? densityOf(modeKey, stageW) : 1
    const layoutOpts = useMemo(
      () => (telemetryOn ? { showTelemetry: true, telemetryByBot } : null),
      [telemetryOn, telemetryByBot],
    )
    const naturalHeights = useMemo(
      () => (stageW ? groups.map((g) => layoutHive(g.nodes, stageW, availH, modeKey, 0, density, layoutOpts).height) : []),
      [groups, stageW, availH, modeKey, density, layoutOpts],
    )
    const naturals = useMemo(
      () => naturalHeights.map((hgt) => hgt + HIVE_HEAD_H),
      [naturalHeights],
    )
    const compact = groups.length === 1 && density < 0.999 && !!size.h && naturals.length === 1 && naturals[0] < (size.h - HIVE_PAD_Y) * 0.62
    const fill = groups.length === 1 && !compact && singleTaskFills(naturals[0], size.h)
    const cardAvailH = compact ? Math.max(120, naturals[0] - HIVE_HEAD_H) : availH
    const budget = useMemo(() => {
      if (fill || !size.h || groups.length < 2 || !naturals.length) return null
      const rowNeed = []
      for (let r = 0; r < rows; r++) {
        let m = 0
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c
          if (i < groups.length) m = Math.max(m, naturals[i])
        }
        rowNeed.push(m)
      }
      const need = rowNeed.reduce((a, b) => a + b, 0) + (rows - 1) * HIVE_GAP
      if (need <= size.h - HIVE_PAD_Y + 1) return null
      const free = size.h - HIVE_PAD_Y - (rows - 1) * HIVE_GAP
      if (cols === 1) {
        const weights = groups.map((g) => Math.pow(g.nodes.length, 0.7))
        const total = weights.reduce((a, b) => a + b, 0)
        return weights.map((w) => Math.floor((free * w) / total))
      }
      return groups.map(() => Math.floor(free / rows))
    }, [fill, size.h, groups, naturals, rows, cols])

    return h('div', {
      className: 'dsb-canvas',
      ref,
      'data-cols': String(cols),
      'data-fill': fill ? 'true' : 'false',
      'data-center': compact ? 'true' : 'false',
      'data-empty': groups.length ? 'false' : 'true',
    },
    groups.length
      ? groups.map((group, i) => h(HiveCard, {
        key: group.id,
        group,
        index: i,
        stageW,
        availH: cardAvailH,
        budget: budget ? budget[i] : null,
        fill,
        modeKey,
        density,
        motion,
        themeName,
        telemetryOn,
        telemetryLoaded,
        telemetryByBot,
        currentSessionId,
        onOpenSession,
        instanceId,
        naturalFromParent: compact ? null : naturalHeights[i],
      }))
      : h(HiveEmpty))
  }

  function HiveEmpty() {
    return h('div', { className: 'dsb-empty' },
      h('div', { className: 'dsb-empty__orbit' }),
      h('div', null,
        h('div', { className: 'dsb-empty__core' }, h(BrandGlyph, { size: 22, stroke: 1.6 })),
        h('div', { className: 'dsb-empty__title' }, '全员待命'),
        h('div', { className: 'dsb-empty__sub' }, '在会话里 @ 一个 Bot，星轨就会亮起来')))
  }

  // ── 组件：HUD / 页签 / 待机坞 ──
  const HiveHud = memo(function HiveHud({
    groups, botTotal, waiting, approvalCount, idleCount, stale, themeName, motionOn,
    telemetryOn, teamTokens, onToggleTelemetry, onToggleTheme, onToggleMotion,
  }) {
    const waitAndApprove = waiting + (approvalCount || 0)
    const working = Math.max(0, botTotal - waitAndApprove)
    return h('div', { className: 'dsb-hud' },
      h('div', { className: 'dsb-hud__brand' }, h(BrandGlyph, { size: 18 })),
      h('div', { style: { minWidth: 0 } },
        h('div', { className: 'dsb-hud__title' },
          'Starboard',
          h('span', {
            className: 'dsb-hud__live',
            'data-stale': stale ? 'true' : 'false',
            title: stale ? '数据已陈旧，下一轮自动重试' : '数据已同步',
          })),
        h('div', { className: 'dsb-hud__sub', 'aria-live': 'polite', 'aria-atomic': 'true' },
          h('span', null, h('b', null, String(groups)), ' 个任务'),
          h('span', null, '· ', h('b', null, String(botTotal)), ' Bot 在岗'),
          waiting ? h('span', null, '· ', h('b', { className: 'dsb-amber' }, String(waiting)), ' 等待') : null,
          approvalCount ? h('span', null, '· ', h('b', { className: 'dsb-amber' }, String(approvalCount)), ' 待确认') : null,
          telemetryOn && teamTokens > 0
            ? h('span', { className: 'dsb-hud__tok' }, '今日 ', h('b', { className: 'dsb-tok-sum' }, formatTokensShort(teamTokens)), ' tok')
            : null)),
      h('div', { className: 'dsb-hud__actions' },
        // Issue #4：放在日/夜切换前面，一键开启/关闭头像下方的 AI 模型与 Token 消耗显示
        onToggleTelemetry
          ? h('button', {
            type: 'button',
            className: 'dsb-hud__btn',
            'data-dsbot-board-telemetry-btn': '1',
            onClick: onToggleTelemetry,
            title: telemetryOn ? '隐藏模型与 Token' : '显示模型与 Token',
            'aria-label': telemetryOn ? '隐藏模型与 Token' : '显示模型与 Token',
            'aria-pressed': telemetryOn ? 'true' : 'false',
            'data-active': telemetryOn ? 'true' : 'false',
          }, h(HudIcon, { name: 'telemetry', size: 15 }))
          : null,
        h('button', {
          type: 'button', className: 'dsb-hud__btn', onClick: onToggleTheme,
          title: themeName === 'dark' ? '切换浅色' : '切换深色',
          'aria-label': themeName === 'dark' ? '切换浅色' : '切换深色',
        }, h(HudIcon, { name: themeName === 'dark' ? 'sun' : 'moon', size: 15 })),
        h('button', {
          type: 'button', className: 'dsb-hud__btn', onClick: onToggleMotion,
          title: motionOn ? '暂停动效' : '开启动效',
          'aria-label': motionOn ? '暂停动效' : '开启动效',
          'aria-pressed': motionOn ? 'true' : 'false',
          'data-active': motionOn ? 'true' : 'false',
        }, h(HudIcon, { name: motionOn ? 'motion' : 'still', size: 15 }))),
      h('div', { className: 'dsb-hud__meter', 'aria-hidden': 'true' },
        working ? h('i', { className: 'dsb-m-work', style: { flex: working } }) : null,
        waitAndApprove ? h('i', { className: 'dsb-m-wait', style: { flex: waitAndApprove } }) : null,
        h('i', { className: 'dsb-m-idle', style: { flex: Math.max(1, idleCount) } })))
  })

  const HiveTabs = memo(function HiveTabs({ options, scope, onSelect }) {
    return h('div', { className: 'dsb-tabs', role: 'group', 'aria-label': '按活跃任务筛选' },
      h('button', {
        type: 'button', className: 'dsb-tab', onClick: () => onSelect('all'),
        'aria-pressed': scope === 'all' ? 'true' : 'false',
        style: { '--dsb-tint': '124,141,255' },
      }, h('i'), '全部'),
      options.map((item) => h('button', {
        key: item.id, type: 'button', className: 'dsb-tab', onClick: () => onSelect(item.id),
        'aria-pressed': scope === item.id ? 'true' : 'false',
        title: item.label,
        style: { '--dsb-tint': item.tint || '124,141,255' },
      }, h('i'), item.label)))
  })

  const HiveDock = memo(function HiveDock({ bots, motion, density, telemetryOn, telemetryByBot, currentSessionId, onOpenSession }) {
    const [hoveredBotId, setHoveredBotId] = useState(null)
    const d = density == null ? 1 : density
    const glyphSize = Math.round(18 * d)
    const boxSize = Math.round(20 * d)
    const hoveredBot = hoveredBotId ? bots.find((b) => b.id === hoveredBotId) : null
    const hoveredStat = hoveredBot && telemetryByBot ? telemetryByBot[hoveredBot.id] : null

    return h('div', { className: 'dsb-dock', 'data-dsbot-board-dock': '' },
      h('div', { className: 'dsb-dock__head' },
        h('span', null, '待命 ', h('b', null, String(bots.length)), hoveredBot ? '' : ' · 随时可派活'),
        hoveredBot
          ? h('span', { className: 'dsb-dock__probe' },
            hoveredBot.name,
            hoveredBot.modelShort ? ' · ' + hoveredBot.modelShort : '',
            hoveredStat && hoveredStat.tokens > 0
              ? h(Fragment, null, ' · ', h('span', { className: 'dsb-tok-sum' }, formatTokensShort(hoveredStat.tokens) + ' tok'))
              : '')
          : null),
      h('div', { className: 'dsb-dock__row' }, bots.map((bot, i) => {
        const avatar = bot.avatar || {}
        const mark = avatar.shape ? characterMarkupOf(avatar.shape, glyphSize) : null
        const glyph = mark
          ? h('svg', {
            width: glyphSize, height: glyphSize, viewBox: '-50 -50 100 100', 'aria-hidden': 'true', focusable: 'false',
            style: { width: glyphSize, height: glyphSize, display: 'block', flex: '0 0 auto' },
          },
            renderCharacter(h, {
              def: mark.def, id: mark.id, r: 50, color: bot.color,
              uid: 'dsbdock' + i, status: 'idle', reducedMotion: true, active: false,
              seed: bot.name, nodeKey: bot.id,
              simple: true,
            }))
          : h('span', { className: 'dsb-dock__letter' }, String(bot.name || '?').slice(0, 1))
        const inner = avatar.image
          ? h(AvatarImg, {
            src: avatar.image,
            alt: '',
            style: { width: boxSize, height: boxSize, borderRadius: '50%', objectFit: 'cover', display: 'block' },
            fallback: glyph,
          })
          : glyph
        const stat = telemetryByBot ? telemetryByBot[bot.id] : null
        const isCurrent = matchesSessionId(currentSessionId, bot.id, bot.sessionId)
        const titleParts = [bot.name, '待命']
        if (bot.model) titleParts.push(bot.model)
        if (telemetryOn && stat && stat.tokens > 0) titleParts.push('今日 ' + formatTokensShort(stat.tokens) + ' tok')
        return h('button', {
          key: bot.id,
          type: 'button',
          className: 'dsb-dock__item' + (isCurrent ? ' dsb-dock__item--current' : ''),
          'aria-current': isCurrent ? 'page' : undefined,
          title: titleParts.join(' · '),
          'aria-label': '打开 ' + bot.name + ' 的会话',
          onMouseEnter: () => setHoveredBotId(bot.id),
          onMouseLeave: () => setHoveredBotId((prev) => (prev === bot.id ? null : prev)),
          onFocus: () => setHoveredBotId(bot.id),
          onBlur: () => setHoveredBotId((prev) => (prev === bot.id ? null : prev)),
          onClick: () => {
            if (onOpenSession) {
              onOpenSession({
                kind: 'bot',
                botId: bot.id,
                sessionId: bot.sessionId || bot.id,
                key: bot.id,
                name: bot.name,
              })
            }
          },
        }, h('span', { className: 'dsb-dock__glyph' }, inner))
      })))
  })

  function HiveSkeleton() {
    return h('div', { className: 'dsb-skeleton', 'data-dsbot-board-skeleton': '' },
      h('div', { className: 'dsb-skeleton__row', style: { width: '42%', height: 14 } }),
      h('div', { className: 'dsb-skeleton__row', style: { width: '100%', height: 1, opacity: 0.5 } }),
      h('div', { className: 'dsb-skeleton__stage' },
        h('div', { className: 'dsb-skeleton__dot', style: { left: '18%', top: '22%', width: 72, height: 72 } }),
        h('div', { className: 'dsb-skeleton__dot', style: { right: '16%', top: '48%', width: 88, height: 88 } }),
        h('div', { className: 'dsb-skeleton__dot', style: { left: '46%', top: '68%', width: 64, height: 64 } })),
      h('div', { className: 'dsb-skeleton__row', style: { width: '100%', height: 44 } }))
  }

  function HiveError({ message, onRetry }) {
    return h('div', { className: 'dsb-error' },
      h('div', { className: 'dsb-error__box' },
        h('div', { className: 'dsb-error__icon' }, h(HudIcon, { name: 'alert', size: 24 })),
        h('div', { className: 'dsb-error__title' }, '数据通道没通'),
        h('div', { className: 'dsb-error__msg' }, message),
        h('button', { type: 'button', className: 'dsb-retry', onClick: onRetry },
          h(HudIcon, { name: 'refresh', size: 14 }), '重试')))
  }

  function isDomNodeHidden(el) {
    if (!el || typeof window === 'undefined' || typeof window.getComputedStyle !== 'function') return false
    if (typeof el.getBoundingClientRect === 'function') {
      const r = el.getBoundingClientRect()
      if (r.width > 0 || r.height > 0) return false
    }
    let cur = el
    while (cur && cur.nodeType === 1) {
      if (cur.hidden) return true
      const cs = window.getComputedStyle(cur)
      if (cs && (cs.display === 'none' || cs.visibility === 'hidden')) return true
      cur = cur.parentElement
    }
    return false
  }

  // ── 根组件 ──
  function BoardView(props) {
    const {
      active, phase, message, board, bots, models, defaultModel, failed, privateUnavailable, lastChecked, lastUpdated, getLastChecked,
      themeName, themeVars, onToggleTheme, motionOn, onToggleMotion,
      telemetryOn, onToggleTelemetry, telemetry, currentSessionId,
      scope, onSelectScope, onRetry, onOpenSession, onDomVisibleChange,
    } = props
    const vars = Object.assign({}, HIVE_VARS[themeName] || HIVE_VARS.dark, themeVars || {})
    const rootRef = useRef(null)
    const [panelW, setPanelW] = useState(0)
    useLayoutEffect(() => {
      const el = rootRef.current
      if (!el) return undefined
      let lastVisible = null
      const reportVis = () => {
        if (typeof onDomVisibleChange !== 'function') return
        const vis = !isDomNodeHidden(el)
        if (vis !== lastVisible) {
          lastVisible = vis
          onDomVisibleChange(vis)
        }
      }
      const measure = () => {
        const w = Math.round(el.clientWidth)
        setPanelW((prev) => (prev === w ? prev : w))
        reportVis()
      }
      measure()
      const cleanups = []
      if (typeof ResizeObserver !== 'undefined') {
        const ro = new ResizeObserver(measure)
        ro.observe(el)
        cleanups.push(() => ro.disconnect())
      }
      if (typeof IntersectionObserver !== 'undefined') {
        const io = new IntersectionObserver(() => reportVis(), { threshold: 0 })
        io.observe(el)
        cleanups.push(() => io.disconnect())
      }
      return () => { for (const fn of cleanups) fn() }
    }, [onDomVisibleChange])

    const chromeK = chromeDensityOf(panelW)
    const reduced = useMemo(() => {
      try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) } catch (error) { return false }
    }, [])
    // 当面板切到其他标签页或隐藏时（keepMounted），同步暂停 WebGL 渲染与 CSS 动效，确保后台 0% CPU/GPU
    const motion = motionOn !== false && !reduced && active !== false
    const showTelemetry = telemetryOn === true
    const telemetryLoaded = !!(telemetry && telemetry.loaded === true)
    const telemetryByBot = telemetry && telemetry.byBot ? telemetry.byBot : null
    const teamTokens = telemetry && typeof telemetry.teamTotal === 'number' ? telemetry.teamTotal : 0
    const groups = (board && board.groups) || []
    const visible = scope === 'all' ? groups : groups.filter((g) => g.id === scope)
    const modeKey = visible.length >= 3 ? 'crowd' : visible.length === 2 ? 'duo' : 'solo'

    const catalogMap = useMemo(() => {
      const map = new Map()
      for (const entry of (Array.isArray(models) ? models : [])) {
        if (!entry || typeof entry !== 'object') continue
        if (entry.ref) map.set(String(entry.ref), entry)
        if (entry.id && !map.has(String(entry.id))) map.set(String(entry.id), entry)
      }
      return map
    }, [models])

    const activeIds = useMemo(() => {
      const set = {}
      for (const g of groups) for (const n of g.nodes) if (!n.isUser) set[n.id] = 1
      return set
    }, [groups])

    const idle = useMemo(() => {
      const list = (bots || []).filter((b) => !activeIds[b.id])
      return list.map((b) => {
        let look = null
        try { look = hostLookOf(b) } catch (e) {}
        const m = localModelInfo(b, catalogMap, defaultModel)
        return {
          ...b,
          ...(look ? { color: look.color, avatar: { ...(b.avatar || {}), shape: look.shape } } : {}),
          ...(m.name ? { model: m.name, modelShort: m.short, modelRef: m.ref, providerName: m.provider } : {}),
        }
      })
    }, [bots, activeIds, catalogMap, defaultModel])

    const botTotal = board ? board.activeCount : 0
    const waiting = board ? board.waitingCount : 0
    const approvalCount = board && typeof board.approvalCount === 'number'
      ? board.approvalCount
      : groups.reduce((acc, g) => acc + g.nodes.filter((n) => n.activeStatus === 'approval').length, 0)
    const liveChecked = typeof getLastChecked === 'function' ? getLastChecked() : 0
    const freshAt = Math.max(lastChecked || 0, lastUpdated || 0, liveChecked || 0)
    const stale = phase === 'ok' && (failed > 0 || (freshAt > 0 && Date.now() - freshAt > 15000))
    const tabOptions = useMemo(() => groups.map((g) => {
      const coord = g.nodes.find((n) => n.coord) || g.nodes[0]
      return { id: g.id, label: g.label, tint: tintOf(coord && coord.color) }
    }), [groups])

    let content
    if (phase === 'loading') {
      content = h(HiveSkeleton)
    } else if (phase === 'error') {
      content = h(HiveError, { message, onRetry })
    } else {
      content = h(HiveCanvas, {
        groups: visible,
        modeKey,
        motion,
        themeName,
        telemetryOn: showTelemetry,
        telemetryLoaded,
        telemetryByBot,
        currentSessionId,
        onOpenSession,
      })
    }

    return h('div', {
      className: 'dsb-root' + (motion ? '' : ' dsb-motion-off'),
      ref: rootRef,
      style: Object.assign({}, vars, { '--dsb-k': String(chromeK) }),
      'data-dsbot-board-shell': '',
      'data-telemetry': showTelemetry ? 'on' : 'off',
    },
    phase === 'ok'
      ? h(HiveHud, {
        groups: groups.length,
        botTotal,
        waiting,
        approvalCount,
        idleCount: idle.length,
        stale,
        themeName,
        motionOn: motionOn !== false,
        telemetryOn: showTelemetry,
        teamTokens,
        onToggleTelemetry,
        onToggleTheme,
        onToggleMotion,
      })
      : null,
    phase === 'ok' && groups.length > 1
      ? h(HiveTabs, { options: tabOptions, scope, onSelect: onSelectScope })
      : null,
    phase === 'ok' && failed
      ? h('div', { className: 'dsb-banner', role: 'status' },
        h(HudIcon, { name: 'alert', size: 13 }), '部分空间读取失败，正在自动重试')
      : null,
    phase === 'ok' && !failed && privateUnavailable && groups.some((g) => !g.roomId)
      ? h('div', { className: 'dsb-banner', role: 'status', 'data-dsbot-board-private-warn': '1' },
        h(HudIcon, { name: 'alert', size: 13 }), '私聊委派通道未启用（404）：请在 DS Bot 插件管理中确认 Starboard 数据插件已授权')
      : null,
    content,
    phase === 'ok' && idle.length
      ? h(HiveDock, { bots: idle, motion, density: chromeK, telemetryOn: showTelemetry, telemetryByBot, currentSessionId, onOpenSession })
      : null)
  }

  // 供回归测试直接驱动纯布局/布线/状态与几何函数（不依赖 DOM）
  BoardView.__hive = {
    HIVE_MODES, HIVE_STATUS_TEXT, naturalWidthOf, densityOf, chromeDensityOf,
    edgesOf, anglesFor, evenAngles, minSpacing, estimateLabelWidth, telemetryTextOf, formatTokensShort,
    resolveLabels, layoutHive, layoutStrip, routeBeam, curveLength, pointAt, collides, singleTaskFills,
    tessellateBezier: typeof tessellateBezier === 'function' ? tessellateBezier : null,
    buildStageGeometry: typeof buildStageGeometry === 'function' ? buildStageGeometry : null,
  }
  return BoardView
}
