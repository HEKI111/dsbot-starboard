// 全局聚合适配层自测：节点、提及、空间与宿主同源头像。
const { loadDataModules } = require('./.test-harness.cjs')
const { buildGlobalBoard, mentionsOf, hostLookOf, hostDefaultShape, hostDefaultColor } = loadDataModules()

let fail = 0
const check = (label, ok, extra) => {
  console.log((ok ? 'PASS ' : 'FAIL ') + label + (extra ? ' · ' + extra : ''))
  if (!ok) fail++
}

const bots = [
  { id: 'bot-lead', name: 'Lead Bot', color: 'deepseek', avatar: { shape: 'whale' } },
  { id: 'bot-worker', name: 'Worker Bot', color: 'blue', avatar: { shape: 'squircle' } },
  { id: 'bot-review', name: 'Review Bot', avatar: { shape: 'moon' } },
  { id: 'bot-private', name: 'Private Bot', avatar: { shape: 'owl' } },
  { id: 'bot-idle', name: 'Idle Bot', avatar: { shape: 'star' } },
]
const roomRows = [
  { id: '1', kind: 'user', text: '@Lead Bot 分一下', time: 1 },
  { id: '2', kind: 'bot', botId: 'bot-lead', name: 'Lead Bot', text: '@Worker Bot 你接图标 @Review Bot 你校对', time: 2 },
  { id: '3', kind: 'bot', botId: 'bot-worker', name: 'Worker Bot', text: '收到', time: 3 },
]
const privateRows = [
  { id: '9', kind: 'bot', botId: 'bot-private', name: 'Private Bot', text: '@Lead Bot 验收口径确认', time: 9 },
]

const out = buildGlobalBoard({
  bots,
  rooms: [{ id: 'room-1', name: 'Team Room', members: ['bot-lead', 'bot-worker', 'bot-review'] }],
  roomItems: { 'room-1': roomRows },
  botItems: { 'bot-private': privateRows },
})

check('群 + 私聊都进同一张图', out.messages.length === 4, 'events=' + out.messages.length)
check('私聊空间出现在 scope 列表', out.scopeOptions.some((scope) => scope.label.includes('私聊')), out.scopeOptions.map((scope) => scope.label).join(' | '))
check('节点带原生角色 shape', out.nodes.filter((node) => node.shape).length === 4, out.nodes.map((node) => node.name + '/' + (node.shape || '-')).join(', '))
check('未被提及的空会话 Bot 不占版面', !out.nodes.some((node) => node.name === 'Idle Bot'), out.nodes.map((node) => node.name).join(', '))

const configured = hostLookOf({ id: 'bot-custom', color: 'blue', avatar: { shape: 'whale', image: 'data:image/png;base64,AA' } })
check('宿主同源头像保留配置 shape', configured.shape === 'whale')
check('宿主同源头像保留配置 color', configured.color === 'blue')
check('宿主同源头像保留图片头像', configured.image === 'data:image/png;base64,AA')
check('默认头像按 Bot id 稳定派生', hostDefaultShape('bot-stable') === hostDefaultShape('bot-stable') && hostDefaultColor('bot-stable') === hostDefaultColor('bot-stable'))
check('主控被识别', out.nodes.some((node) => node.coord), out.nodes.filter((node) => node.coord).map((node) => node.name).join(','))
check('User 进节点集', out.nodes.some((node) => node.isUser))
const leadMsg = out.messages.find((message) => message.who === 'Lead Bot')
check('一条消息 @ 到两个人', leadMsg && leadMsg.to.length === 2, JSON.stringify(leadMsg && leadMsg.to))
check('长名字优先匹配', JSON.stringify(mentionsOf('@Review Bot 和 @Worker Bot', bots.map((bot) => bot.name)).slice().sort()) === JSON.stringify(['Review Bot', 'Worker Bot'].sort()))
check('私聊里的 @ 也算协作边', out.messages.some((message) => message.scopeLabel.includes('私聊') && message.to.length === 1))

const imageBot = { id: 'bot-image', name: 'Image Bot', avatar: { image: 'data:image/png;base64,AA' } }
const imageOut = buildGlobalBoard({
  bots: [imageBot], rooms: [{ id: 'room-1', name: 'Room' }],
  roomItems: { 'room-1': [{ id: '1', kind: 'bot', botId: 'bot-image', name: 'Image Bot', text: '在' }] }, botItems: {},
})
check('图片头像进入节点数据', imageOut.nodes[0].avatar && imageOut.nodes[0].avatar.image.includes('data:image'))

const mentionOnly = buildGlobalBoard({
  bots: [
    { id: 'bot-a', name: 'Bot A', avatar: { shape: 'whale' } },
    { id: 'bot-b', name: 'Bot B', avatar: { shape: 'bear' } },
  ],
  rooms: [{ id: 'room-1', name: 'Room' }],
  roomItems: { 'room-1': [{ id: '1', kind: 'bot', botId: 'bot-a', name: 'Bot A', text: '@Bot B 接任务' }] }, botItems: {},
})
check('只被提及尚未发言的 Bot 也生成节点', mentionOnly.nodes.some((node) => node.id === 'bot-b'))

const duplicateScopes = buildGlobalBoard({
  bots: [{ id: 'bot-a', name: 'Bot A', avatar: { shape: 'whale' } }],
  rooms: [{ id: 'room-1', name: '同名' }, { id: 'room-2', name: '同名' }],
  roomItems: {
    'room-1': [{ id: '1', kind: 'bot', botId: 'bot-a', name: 'Bot A', text: '一' }],
    'room-2': [{ id: '2', kind: 'bot', botId: 'bot-a', name: 'Bot A', text: '二' }],
  },
  botItems: {},
})
check('同名空间保留不同稳定 ID', duplicateScopes.scopeOptions.length === 2 && new Set(duplicateScopes.scopeOptions.map((item) => item.id)).size === 2)

const blockedOut = buildGlobalBoard({
  bots: [{ id: 'bot-a', name: 'Bot A', avatar: { shape: 'whale' }, blocked: { code: 'TEST' } }],
  rooms: [{ id: 'room-1', name: 'Room' }],
  roomItems: { 'room-1': [{ id: '1', kind: 'bot', botId: 'bot-a', name: 'Bot A', text: '在' }] }, botItems: {},
})
check('Bot blocked 映射为失败节点', blockedOut.nodes[0].failed === true)

console.log(fail === 0 ? 'GLOBAL DATA PASS' : 'GLOBAL DATA FAIL ' + fail)
process.exitCode = fail === 0 ? 0 : 1
