// 校验看板内的宿主头像派生算法与当前 ds-bot/client.js 是否一致。
// 用法：node .verify-host-look.cjs [path/to/ds-bot/client.js]
const fs = require('node:fs')
const path = require('node:path')
const { loadDataModules } = require('./.test-harness.cjs')

const candidates = [
  process.argv[2],
  process.env.DS_BOT_CLIENT,
  process.env.DSH_PROFILE_DIR && path.join(process.env.DSH_PROFILE_DIR, 'node_modules', 'ds-bot', 'client.js'),
  path.join(process.cwd(), 'node_modules', 'ds-bot', 'client.js'),
].filter(Boolean)
const hostPath = candidates.find((candidate) => fs.existsSync(candidate))
if (!hostPath) {
  console.error('FAIL 找不到 ds-bot/client.js；请把宿主 client.js 路径作为第一个参数，或设置 DS_BOT_CLIENT / DSH_PROFILE_DIR。')
  process.exit(2)
}

const source = fs.readFileSync(hostPath, 'utf8')
const extractArray = (name) => {
  const match = source.match(new RegExp('(?:var|const)\\s+' + name + '\\s*=\\s*(\\[[^\\]]*\\])'))
  if (!match) throw new Error('宿主缺少 ' + name)
  return JSON.parse(match[1])
}
const extractString = (name) => {
  const match = source.match(new RegExp('(?:var|const)\\s+' + name + '\\s*=\\s*["\']([^"\']+)["\']'))
  if (!match) throw new Error('宿主缺少 ' + name)
  return match[1]
}
const extractFunction = (name) => {
  const start = source.indexOf('function ' + name + '(')
  if (start < 0) throw new Error('宿主缺少函数 ' + name)
  const brace = source.indexOf('{', start)
  let depth = 0
  for (let index = brace; index < source.length; index += 1) {
    if (source[index] === '{') depth += 1
    if (source[index] === '}') depth -= 1
    if (depth === 0) return source.slice(start, index + 1)
  }
  throw new Error('宿主函数 ' + name + ' 没有正常闭合')
}

let host
try {
  const characterColors = extractArray('CHARACTER_COLORS')
  const gradientsMatch = source.match(/(?:var|const)\s+GRADIENTS\s*=\s*(\{.*?\});/)
  if (!gradientsMatch) throw new Error('宿主缺少 GRADIENTS')
  const gradients = new Function('return (' + gradientsMatch[1] + ')')()
  const defaultColorsExpression = source.match(/(?:var|const)\s+DEFAULT_COLORS\s*=\s*([^;]+);/)[1]
  const sandbox = [
    'const CHARACTER_COLORS = ' + JSON.stringify(characterColors) + ';',
    'const GRADIENTS = ' + JSON.stringify(gradients) + ';',
    'const DEFAULT_SHAPES = ' + JSON.stringify(extractArray('DEFAULT_SHAPES')) + ';',
    'const FALLBACK_SHAPE = ' + JSON.stringify(extractString('FALLBACK_SHAPE')) + ';',
    'const DEFAULT_COLORS = ' + defaultColorsExpression + ';',
    extractFunction('fnv1a'),
    extractFunction('defaultColor'),
    extractFunction('defaultShape'),
    'return { DEFAULT_SHAPES, DEFAULT_COLORS, FALLBACK_SHAPE, fnv1a, defaultColor, defaultShape };',
  ].join('\n')
  host = new Function(sandbox)()
} catch (error) {
  console.error('FAIL 解析宿主头像算法失败：' + error.message)
  process.exit(1)
}

const local = loadDataModules()
let failed = 0
const check = (label, ok) => {
  console.log((ok ? 'PASS ' : 'FAIL ') + label)
  if (!ok) failed += 1
}

check('DEFAULT_SHAPES 与宿主一致', JSON.stringify(local.HOST_DEFAULT_SHAPES) === JSON.stringify(host.DEFAULT_SHAPES))
check('DEFAULT_COLORS 与宿主一致', JSON.stringify(local.HOST_DEFAULT_COLORS) === JSON.stringify(host.DEFAULT_COLORS))
check('FALLBACK_SHAPE 与宿主一致', local.HOST_FALLBACK_SHAPE === host.FALLBACK_SHAPE)

const ids = ['bot-a', 'bot-b', 'session-12345678-1234-1234-1234-123456789abc', 'example-user', 'starboard']
for (const id of ids) {
  check('fnv1a ' + id, local.hostFnv1a(id) === host.fnv1a(id))
  check('defaultShape ' + id, local.hostDefaultShape(id) === host.defaultShape(id))
  check('defaultColor ' + id, local.hostDefaultColor(id) === host.defaultColor(id))
}

console.log(failed === 0 ? 'HOST LOOK PASS' : 'HOST LOOK FAIL ' + failed)
process.exitCode = failed === 0 ? 0 : 1
