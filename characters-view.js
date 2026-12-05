// Starboard 角色渲染与画布样式。由 .build-client.cjs 内联；不能有 import/export。

function characterMarkupOf(shapeId, size) {
  const id = characterShapeId(shapeId)
  const def = id ? CHARACTERS[id] : null
  if (!def || !def.body) return null
  const scale = size / 100
  return { id, def, scale }
}

function characterShapeId(value) {
  const raw = String(value || '')
  const alias = {
    zed: 'bear', wave: 'octopus', hex: 'bloom', cushion: 'squircle',
    dolphin: 'whale', turtle: 'acorn', crab: 'octopus', puffer: 'cloud',
    jelly: 'octopus', starfish: 'star', seahorse: 'whale',
  }
  const id = alias[raw] || raw
  return Object.prototype.hasOwnProperty.call(CHARACTERS, id) ? id : null
}

// DS Bot 原生 Bot 色映射成角色渐变。UI chrome 不使用这些颜色，身份色只留在角色上。
const BOT_GRADIENTS = {
  deepseek: [[0, '#7c8cf8'], [1, '#4d5df5']],
  blue: [[0, '#63b3ff'], [1, '#2f80ed']],
  violet: [[0, '#c08cff'], [1, '#7c4dff']],
  orange: [[0, '#ffb36b'], [1, '#f2803c']],
  green: [[0, '#6fe0a8'], [1, '#2fae74']],
  magenta: [[0, '#ff8cc6'], [1, '#d4408f']],
  cyan: [[0, '#6fd8e8'], [1, '#2b93a8']],
  red: [[0, '#ff8f8f'], [1, '#d64545']],
  yellow: [[0, '#ffd76b'], [1, '#d9a021']],
  brown: [[0, '#c9a27a'], [1, '#8b6a45']],
  gray: [[0, '#b6bfcc'], [1, '#7d8794']],
  black: [[0, '#5a626e'], [1, '#2b3038']],
  aurora: [[0, '#A4FFB0'], [0.42, '#00F0E4'], [1, '#2E9EF7']],
  rose: [[0, '#ffa8c0'], [1, '#d95477']],
  sky: [[0, '#9ccfff'], [1, '#4f9bd9']],
  tangerine: [[0, '#ffc078'], [1, '#ef8a2b']],
  cobalt: [[0, '#8fa8ff'], [1, '#3f5ed6']],
  charcoal: [[0, '#767d88'], [1, '#3b4048']],
  graphite: [[0, '#8a9099'], [1, '#4c525b']],
}

function gradientOf(color, seed) {
  const key = String(color || '')
  if (BOT_GRADIENTS[key]) return BOT_GRADIENTS[key]
  if (GRADIENTS[key]) return GRADIENTS[key]
  if (/^#[0-9a-f]{6}$/i.test(key)) return [[0, key], [1, shadeHex(key, -0.35)]]
  let hash = 0
  const text = String(seed || key || 'x')
  for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) >>> 0
  const hue = hash % 360
  return [[0, 'hsl(' + hue + ' 62% 62%)'], [1, 'hsl(' + ((hue + 28) % 360) + ' 58% 44%)']]
}

function shadeHex(hex, amount) {
  const value = parseInt(String(hex).slice(1), 16)
  const clampByte = (channel) => Math.max(0, Math.min(255, Math.round(channel)))
  const red = clampByte(((value >> 16) & 255) * (1 + amount))
  const green = clampByte(((value >> 8) & 255) * (1 + amount))
  const blue = clampByte((value & 255) * (1 + amount))
  return '#' + ((1 << 24) + (red << 16) + (green << 8) + blue).toString(16).slice(1)
}

// ── 与 ds-bot 宿主逐字一致的默认头像派生 ────────────────────────────────
// 宿主 lookOf(bot)：bot 没配 avatar.shape / color 时，按 bot.id 做 FNV-1a 哈希派生角色与颜色。
// 看板以前自己按名字派生 + localStorage 注册表避让，导致同一个 bot 在宿主列表和看板里长成两只，
// 所以这里必须照抄宿主算法（常量与 ds-bot/client.js 的 DEFAULT_SHAPES / DEFAULT_COLORS 对齐）。
// DEFAULT_COLORS = CHARACTER_COLORS 去掉 black/gray/brown，再去掉 GRADIENTS 里有的 aurora。
const HOST_DEFAULT_SHAPES = ['star', 'moon', 'cloud', 'octopus', 'spark', 'bear', 'puppy', 'sprout', 'bloom', 'squircle', 'gumdrop', 'peanut', 'bunny', 'kitty', 'acorn']
const HOST_FALLBACK_SHAPE = 'gumdrop'
const HOST_DEFAULT_COLORS = ['red', 'orange', 'yellow', 'green', 'cyan', 'blue', 'violet', 'magenta']

function hostFnv1a(text) {
  let value = 2166136261
  for (let index = 0; index < text.length; index += 1) value = Math.imul(value ^ text.charCodeAt(index), 16777619)
  return value >>> 0
}

function hostDefaultColor(id) {
  const seed = hostFnv1a(id) + 1831565813 | 0
  let mixed = Math.imul(seed ^ seed >>> 15, 1 | seed)
  mixed = mixed + Math.imul(mixed ^ mixed >>> 7, 61 | mixed) ^ mixed
  return HOST_DEFAULT_COLORS[Math.floor(((mixed ^ mixed >>> 14) >>> 0) / 4294967296 * HOST_DEFAULT_COLORS.length)]
}

function hostDefaultShape(id) {
  let value = hostFnv1a(id) | 0
  value = Math.imul(value ^ value >>> 16, 73244475)
  value = Math.imul(value ^ value >>> 13, 3266489909)
  return HOST_DEFAULT_SHAPES[((value ^ value >>> 16) >>> 0) % HOST_DEFAULT_SHAPES.length]
}

function hostIsColor(color) {
  const key = String(color || '')
  return /^#[0-9a-f]{6}$/i.test(key)
    || Object.prototype.hasOwnProperty.call(BOT_GRADIENTS, key)
    || Object.prototype.hasOwnProperty.call(GRADIENTS, key)
}

// 宿主 lookOf(bot) 的等价实现：shape / color / image 三件套，看板任何地方画 bot 都走它。
function hostLookOf(bot) {
  const avatar = (bot && bot.avatar) || {}
  const stored = characterShapeId(avatar.shape)
  return {
    shape: stored || (bot && bot.id ? hostDefaultShape(String(bot.id)) : HOST_FALLBACK_SHAPE),
    image: typeof avatar.image === 'string' && avatar.image.length > 0 ? avatar.image : null,
    color: hostIsColor(bot && bot.color) ? bot.color : (bot && bot.id ? hostDefaultColor(String(bot.id)) : 'black'),
  }
}

function renderCharacter(h, opts) {
  const { def, id, r, color, uid, status, reducedMotion, active, seed, blinkDelay, nodeKey, simple } = opts
  const identity = String(nodeKey || seed || id).replace(/[^a-z0-9]/gi, '')
  const gradId = uid + '-cg-' + id + '-' + identity
  const maskId = uid + '-cm-' + id + '-' + identity
  const stops = gradientOf(color, seed)
  const scale = (r * 2) / 100
  const canBlink = !reducedMotion
  const group = {
    'aria-hidden': 'true',
    // Starboard里角色放大到 29–57px，曲线要抗锯齿才干净（旧像素风的 crispEdges 会出锯齿）
    shapeRendering: 'geometricPrecision',
    transform: 'translate(' + (-r) + ' ' + (-r) + ') scale(' + scale + ')',
  }
  const eyes = def.eyes
    ? h('g', { fill: '#0b1220' }, def.eyes.map(([cx, cy, width, height, tilt], index) => h('g', {
        key: index,
        transform: 'translate(' + cx + ' ' + cy + ') rotate(' + tilt + ')',
      }, h('g', {
        className: canBlink ? 'dsb-eye-blink' : undefined,
        style: canBlink ? { animationDelay: (blinkDelay == null ? -index * 0.37 : blinkDelay) + 's' } : undefined,
      }, h('rect', { x: -width / 2, y: -height / 2, width, height, rx: width / 2 })))))
    : null

  // 极简模式（待机坞 18px）：纯色身体 + 眼睛，不建渐变与遮罩。
  // 宿主里 url(#id) 引用偶发失效时，渐变身体会整块不画、只剩眼睛；小尺寸下纯色看不出差别。
  if (simple) {
    return h('g', group,
      h('path', { d: def.body, fill: stops[0][1] }),
      eyes)
  }

  return h('g', group,
  h('defs', null,
    h('linearGradient', {
      id: gradId, gradientUnits: 'userSpaceOnUse', x1: 18, y1: 10, x2: 78, y2: 92,
    }, stops.map(([offset, value], index) => h('stop', { key: index, offset, stopColor: value }))),
    h('mask', {
      id: maskId, maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: 100, height: 100,
    }, h('path', { d: def.body, fill: '#fff' }))),
  h('g', { mask: 'url(#' + maskId + ')' },
    h('path', { d: def.body, fill: 'url(#' + gradId + ')' }),
    (def.paints || []).map((paint, index) => Array.isArray(paint)
      ? h('path', {
          key: 'p' + index, d: paint[0], fill: paint[1] || '#fff',
          opacity: typeof paint[2] === 'number' ? paint[2] : 1,
        })
      : null),
    def.shade ? h('path', { d: def.shade, fill: '#000', opacity: 0.14 }) : null,
    def.light ? h('path', { d: def.light, fill: '#fff', opacity: 0.5 }) : null),
  eyes)
}

// 角色眨眼动效的 CSS 由 board-view.js 的 hiveStyleText() 提供（.dsb-eye-blink）。
