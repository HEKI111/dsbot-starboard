// 把 design-tokens.js + characters-* + board-view.js + global/active-data.js + ui.js
// 内联成宿主能加载的唯一入口 client.js。
// 宿主只认 package.json 的 ./client，模块工厂里没有 require 自己的包，所以用内联。
const fs = require('node:fs')
const path = require('node:path')

const dir = __dirname
const read = (name) => fs.readFileSync(path.join(dir, name), 'utf8')

// ESM → 工厂内局部声明：去掉 export 关键字与 export default 行。
function inline(name) {
  return read(name)
    .split(/\r?\n/)
    .filter((line) => !/^export default /.test(line.trim()))
    .filter((line) => !/^import\s/.test(line.trim()))
    .map((line) => line.replace(/^export\s+/, ''))
    .join('\n')
}

const tokens = read('design-tokens.js')
const gl = inline('starboard-gl.js')
const view = inline('board-view.js')
const charsData = read('characters-data.js')
const charsView = inline('characters-view.js')
const globalData = inline('global-data.js')
const activeData = inline('active-data.js')
const ui = read('ui.js')

const out = `window.__ModuleLoader__.load({
  id: 'dsbot-starboard',
  factory(require) {
    const React = require('react')

${tokens}

    // 角色数据必须在工厂顶层：boardViewModule 和 globalData 都要读它。
${charsData}

    // 视图 + GPU 引擎 + 角色渲染 + 样式文本各自一个作用域，避免同名工具函数互相覆盖。
    const boardViewModule = (function () {
${charsView}

${gl}

${view}
      return { createBoardView, hiveStyleText, hostLookOf }
    })()
    // hostLookOf 要给数据层用：节点和待机坞的头像必须跟宿主 ds-bot 的 lookOf() 同一套派生
    const { createBoardView, hiveStyleText, hostLookOf } = boardViewModule

    // 全局聚合（群 + 私聊）
    const listOf = (v) => (Array.isArray(v) ? v : v && typeof v === 'object' ? Object.values(v) : [])
    const pick = (obj, keys, fallback) => {
      for (const key of keys) {
        const value = obj ? obj[key] : undefined
        if (value !== undefined && value !== null && value !== '') return value
      }
      return fallback
    }
${globalData}

${activeData}

${ui}

    return boardPlugin
  },
})
`

const target = path.join(dir, 'client.js')
fs.writeFileSync(target, out)
console.log('client.js written', fs.statSync(target).size, 'bytes')
