const fs = require('node:fs')
const path = require('node:path')

const dir = __dirname
const read = (name) => fs.readFileSync(path.join(dir, name), 'utf8')
const inline = (name) => read(name)
  .split(/\r?\n/)
  .filter((line) => !/^export default /.test(line.trim()))
  .filter((line) => !/^import\s/.test(line.trim()))
  .map((line) => line.replace(/^export\s+/, ''))
  .join('\n')

// 在内存里装载数据层，避免测试失败时留下 .tmp-* 文件。
function loadDataModules() {
  const helpers = [
    'const listOf = (v) => (Array.isArray(v) ? v : v && typeof v === "object" ? Object.values(v) : []);',
    'const pick = (obj, keys, fallback) => { for (const key of keys) { const value = obj ? obj[key] : undefined; if (value !== undefined && value !== null && value !== "") return value } return fallback };',
  ].join('\n')
  const source = [
    helpers,
    read('characters-data.js'),
    inline('characters-view.js'),
    inline('global-data.js'),
    inline('active-data.js'),
    'return { buildActiveBoard, activeRoomIdsOf, activeBotIdsOf, boardBaseFromState, boardBotIdAliases, resolveBoardBotId, modelCatalogIndex, resolveBotModel, formatCompactTokens, summarizeUsageByBot, summarizeRunStats, mergeBotTelemetry, listOf, buildGlobalBoard, mentionsOf, toBoardEvent, hostLookOf, hostDefaultShape, hostDefaultColor, hostFnv1a, HOST_DEFAULT_SHAPES, HOST_DEFAULT_COLORS, HOST_FALLBACK_SHAPE };',
  ].join('\n')
  return new Function(source)()
}

module.exports = { loadDataModules }
