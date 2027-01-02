// 活跃任务视图回归：空闲 Bot 不上板、同任务成图、独立任务分开、等待关系保留。
const { loadDataModules } = require('./.test-harness.cjs')
const { buildActiveBoard, activeRoomIdsOf, activeBotIdsOf, boardBaseFromState } = loadDataModules()

let failures = 0
const check = (label, ok, detail = '') => {
  console.log((ok ? 'PASS ' : 'FAIL ') + label + (detail ? ' · ' + detail : ''))
  if (!ok) failures++
}

const bots = [
  { id: 'bot-a', name: 'Bot A', avatar: { shape: 'whale' } },
  { id: 'bot-b', name: 'Bot B', avatar: { shape: 'bear' } },
  { id: 'bot-c', name: 'Bot C', avatar: { shape: 'moon' } },
  { id: 'bot-idle', name: 'Idle Bot', avatar: { shape: 'star' } },
]
const rooms = [
  { id: 'room-1', name: 'Room One', admin: 'bot-a' },
  { id: 'room-2', name: 'Room Two', admin: 'bot-c' },
]
const roomItems = {
  'room-1': [
    { id: '1', kind: 'user', text: '@Bot A 开始', time: 1 },
    { id: '2', kind: 'bot', botId: 'bot-a', name: 'Bot A', text: '@Bot B 处理', time: 2 },
    { id: '3', kind: 'bot', botId: 'bot-b', name: 'Bot B', text: '收到', time: 3 },
  ],
  'room-2': [{ id: '4', kind: 'bot', botId: 'bot-c', name: 'Bot C', text: '独立任务', time: 4 }],
}
const botItems = { 'bot-idle': [{ id: '5', kind: 'bot', botId: 'bot-idle', name: 'Idle Bot', text: '历史消息', time: 0 }] }

const idle = buildActiveBoard({ bots, rooms, roomItems, botItems, work: {}, activity: {} })
check('没有活跃 work 时图为空', idle.groups.length === 0 && idle.nodes.length === 0)

const fullBase = boardBaseFromState({ bots, rooms }, null)
const unchangedBase = boardBaseFromState({
  unchanged: true,
  activity: { 'bot-a': 'working' },
  work: { bots: { 'bot-a': { since: 1 } }, rooms: {}, waiting: {} },
}, fullBase)
const afterUnchanged = buildActiveBoard({
  ...unchangedBase,
  roomItems,
  botItems,
  work: { bots: { 'bot-a': { since: 1 } }, rooms: {}, waiting: {} },
  activity: { 'bot-a': 'working' },
})
check('unchanged 轮询保留完整 Bot/房间清单', unchangedBase.bots === bots && unchangedBase.rooms === rooms)
check('unchanged 轮询后活跃 Bot 仍留在图中', afterUnchanged.groups.length === 1 && afterUnchanged.nodes.some((node) => node.id === 'bot-a'))

const one = buildActiveBoard({
  bots, rooms, roomItems, botItems,
  work: { bots: { 'bot-a': { status: 'working' } }, rooms: {}, waiting: {} },
  activity: {},
})
check('单个活跃 Bot 单独成图', one.groups.length === 1 && one.groups[0].nodes.length === 1)

const multi = buildActiveBoard({
  bots, rooms, roomItems, botItems,
  work: {
    bots: { 'bot-a': { roomId: 'room-1' }, 'bot-c': { roomId: 'room-2' } },
    rooms: { 'room-1': [{ botId: 'bot-a' }, { botId: 'bot-b' }], 'room-2': [{ botId: 'bot-c' }] },
    waiting: {},
  },
  activity: {},
})
check('同房协作 Bot 归到一图', multi.groups.length === 2 && multi.groups.find((group) => group.id === 'room:room-1').nodes.some((node) => node.id === 'bot-b'))
check('独立任务分成不同图簇', multi.groups.length === 2 && multi.groups.every((group) => group.nodes.length <= 3))
check('空闲 Bot 不上板', !multi.nodes.some((node) => node.id === 'bot-idle'))
check('活跃房间按需取数', activeRoomIdsOf({ bots: { 'bot-a': { roomId: 'room-1' } }, rooms: { 'room-2': [] }, activeRooms: [], waiting: {} }).includes('room-1'))
check('活跃 Bot 按需取数', activeBotIdsOf({ bots: { 'bot-a': {} }, rooms: { 'room-1': [{ botId: 'bot-b' }] }, waiting: { 'bot-c': { bots: ['bot-idle'] } } }, {}).includes('bot-idle'))

const prefixedBots = bots.map((bot) => ({ ...bot, id: 'session-' + bot.id }))
const prefixed = buildActiveBoard({
  bots: prefixedBots,
  rooms,
  roomItems,
  botItems,
  work: { bots: { 'bot-a': { roomId: 'room-1' } }, rooms: { 'room-1': [{ botId: 'bot-a' }, { botId: 'bot-b' }] }, waiting: {} },
  activity: { 'bot-a': 'working', 'bot-b': 'thinking' },
})
check('session- ID 与短 ID 能正确聚合', prefixed.groups.length === 1 && prefixed.nodes.some((node) => node.id === 'session-bot-a') && prefixed.nodes.some((node) => node.id === 'session-bot-b'))

const prefixedWait = buildActiveBoard({
  bots: prefixedBots,
  rooms,
  roomItems: {},
  botItems: {},
  work: { bots: { 'bot-a': {}, 'bot-b': {} }, rooms: {}, waiting: { 'bot-a': { bots: ['bot-b'], for: [], waits: [] } } },
  activity: {},
})
check('短 ID 等待关系不会拆开 session- Bot', prefixedWait.groups.length === 1 && prefixedWait.groups[0].nodes.length === 2)

const waiting = buildActiveBoard({
  bots, rooms, roomItems: {}, botItems: {},
  work: { bots: { 'bot-a': {}, 'bot-b': {} }, rooms: {}, waiting: { 'bot-a': { bots: ['bot-b'], for: [], waits: [] } } },
  activity: {},
})
check('私聊等待关系把两个 Bot 连成一图', waiting.groups.length === 1 && waiting.groups[0].nodes.length === 2)
check('等待关系生成 synthetic 等待事件', waiting.groups[0].messages.some((message) => message.synthetic && message.botId === 'bot-a' && message.to.includes('Bot B')))

const liveWait = buildActiveBoard({
  bots: bots.slice(0, 3),
  rooms,
  roomItems: {},
  botItems: {},
  work: {
    bots: { 'bot-b': { since: 1000 }, 'bot-c': { since: 1000 } },
    rooms: {},
    waiting: { 'bot-a': { bots: ['bot-b'], for: ['bot-c'], waits: [] } },
  },
  activity: { 'bot-b': 'thinking', 'bot-c': 'working' },
})
const liveWaitNodes = Object.fromEntries(liveWait.nodes.map((node) => [node.id, node]))
check('等待目标保留工作/思考状态', liveWaitNodes['bot-b'].activeStatus === 'thinking' && liveWaitNodes['bot-c'].activeStatus === 'working')
check('只有实际等待者计入 waiting', liveWaitNodes['bot-a'].activeStatus === 'waiting' && liveWait.waitingCount === 1)

const handoffBeforeRecipientStart = buildActiveBoard({
  bots: bots.slice(0, 2),
  rooms,
  roomItems: {},
  botItems: {
    'bot-a': [{ id: 'handoff', kind: 'bot', botId: 'bot-a', name: 'Bot A', text: '@Bot B 接任务', time: 1500 }],
  },
  work: {
    bots: { 'bot-a': { since: 1000 }, 'bot-b': { since: 2000 } },
    rooms: {},
    waiting: {},
  },
  activity: {},
})
check('派活消息按发送者工作区间保留', handoffBeforeRecipientStart.groups.length === 1 && handoffBeforeRecipientStart.nodes.some((node) => node.id === 'bot-b') && handoffBeforeRecipientStart.messages.some((message) => message.text === '@Bot B 接任务'))

const waitChain = buildActiveBoard({
  bots: bots.slice(0, 3),
  rooms,
  roomItems: {},
  botItems: {},
  work: {
    bots: { 'bot-a': {}, 'bot-b': {}, 'bot-c': {} },
    rooms: {},
    waiting: { 'bot-a': { bots: ['bot-b'], for: [], waits: [] }, 'bot-b': { bots: ['bot-c'], for: [], waits: [] } },
  },
  activity: {},
})
const chainWaits = waitChain.groups[0].messages.filter((message) => message.synthetic)
check('同时等待关系不会互相清除', chainWaits.some((message) => message.botId === 'bot-a' && message.to.includes('Bot B')) && chainWaits.some((message) => message.botId === 'bot-b' && message.to.includes('Bot C')))
const chainNodes = Object.fromEntries(waitChain.nodes.map((node) => [node.id, node]))
check('等待链所有者覆盖默认工作状态', chainNodes['bot-a'].activeStatus === 'waiting' && chainNodes['bot-b'].activeStatus === 'waiting' && waitChain.waitingCount === 2)
check('等待链目标保留工作状态', chainNodes['bot-c'].activeStatus === 'working')

const privateFanout = buildActiveBoard({
  bots: bots.slice(0, 3),
  rooms: [],
  roomItems: {},
  botItems: {},
  work: {
    bots: {},
    rooms: {},
    waiting: {},
    privateDelegations: [
      { parentWorkId: 'parent-1', callerBotId: 'bot-a', calleeBotId: 'bot-b', parentTitle: 'Shared private task', title: 'VPS check', createdAt: 1 },
      { parentWorkId: 'parent-1', callerBotId: 'bot-a', calleeBotId: 'bot-c', parentTitle: 'Shared private task', title: 'Paper review', createdAt: 2 },
    ],
  },
  activity: {},
})
check('私聊扇出按共同父任务连成一图', privateFanout.groups.length === 1 && privateFanout.groups[0].nodes.length === 3)
check('私聊扇出标签使用父任务标题', privateFanout.groups[0].label === 'Shared private task')
check('私聊扇出产生 delegation 关系', privateFanout.messages.filter((message) => message.relation === 'delegation').length === 2)
check('私聊扇出主控为派活 Bot', privateFanout.groups[0].coordId === 'bot-a')

const privateSeparate = buildActiveBoard({
  bots,
  rooms: [],
  roomItems: {},
  botItems: {},
  work: {
    bots: {},
    rooms: {},
    waiting: {},
    privateDelegations: [
      { parentWorkId: 'parent-a', callerBotId: 'bot-a', calleeBotId: 'bot-b', parentTitle: 'Task A', createdAt: 1 },
      { parentWorkId: 'parent-b', callerBotId: 'bot-c', calleeBotId: 'bot-idle', parentTitle: 'Task B', createdAt: 2 },
    ],
  },
  activity: {},
})
check('不同父任务的私聊委派保持分区', privateSeparate.groups.length === 2)

const sharedTargetWait = buildActiveBoard({
  bots: bots.slice(0, 3),
  rooms,
  roomItems: {},
  botItems: {},
  work: {
    bots: { 'bot-a': {}, 'bot-b': {}, 'bot-c': {} },
    rooms: {},
    waiting: { 'bot-a': { bots: ['bot-c'], for: [], waits: [] }, 'bot-b': { bots: ['bot-c'], for: [], waits: [] } },
  },
  activity: {},
})
const sharedWaits = sharedTargetWait.groups[0].messages.filter((message) => message.synthetic)
check('同目标多来源等待都保留', sharedWaits.some((message) => message.botId === 'bot-a' && message.to.includes('Bot C')) && sharedWaits.some((message) => message.botId === 'bot-b' && message.to.includes('Bot C')))

const staleRelation = buildActiveBoard({
  bots: bots.slice(0, 2),
  rooms,
  roomItems: {
    'room-1': [{ id: 'old', kind: 'bot', botId: 'bot-a', name: 'Bot A', text: '@Bot B 旧任务', time: 500 }],
    'room-2': [{ id: 'new', kind: 'bot', botId: 'bot-b', name: 'Bot B', text: '新任务', time: 2500 }],
  },
  botItems: {},
  work: {
    bots: { 'bot-a': { since: 1000, roomId: 'room-1' }, 'bot-b': { since: 2000, roomId: 'room-2' } },
    rooms: { 'room-1': [{ botId: 'bot-a' }], 'room-2': [{ botId: 'bot-b' }] },
    waiting: {},
  },
  activity: {},
})
check('旧消息不会合并当前独立任务', staleRelation.groups.length === 2, JSON.stringify(staleRelation.groups.map((group) => ({ id: group.id, nodes: group.nodes.map((node) => node.id) }))))

// 等待确认/批准（activity='alert' 或 work.approvals）映射为 approval，绝不标红为 failed
const approvalBoard = buildActiveBoard({
  bots: bots.slice(0, 3),
  rooms: [],
  roomItems: {},
  botItems: {},
  work: {
    bots: { 'bot-b': { since: 1000, tool: 'pwsh' } },
    rooms: {},
    waiting: {},
    approvals: [{ id: 'ap-1', botId: 'bot-b', tool: 'pwsh', detail: { text: '检查页面状态' }, answerable: true }],
    privateDelegations: [
      { parentWorkId: 'fg:bot-a', callerBotId: 'bot-a', calleeBotId: 'bot-b', parentStatus: 'waiting', status: 'running', parentTitle: '', title: '超长子任务标题一', createdAt: 1 },
      { parentWorkId: 'fg:bot-a', callerBotId: 'bot-a', calleeBotId: 'bot-c', parentStatus: 'waiting', status: 'running', parentTitle: '', title: '超长子任务标题二', createdAt: 2 },
    ],
  },
  activity: { 'bot-b': 'alert', 'bot-c': 'thinking' },
})
const apNodes = Object.fromEntries(approvalBoard.nodes.map((n) => [n.id, n]))
check('待确认/批准映射为 approval 而非 failed', apNodes['bot-b'].activeStatus === 'approval' && apNodes['bot-b'].failed === false && apNodes['bot-b'].approval && apNodes['bot-b'].approval.tool === 'pwsh')
check('父任务等待私聊回执时派活主控显示 waiting', apNodes['bot-a'].activeStatus === 'waiting' && approvalBoard.waitingCount === 1 && approvalBoard.approvalCount === 1)
check('多路私聊扇出无父标题时采用干净协作标题', approvalBoard.groups.length === 1 && approvalBoard.groups[0].label === 'Bot A · 派活协作')

// 多跳私聊链（即使子跳排在前面）仍能准确识别真正 DAG 根发起人为主控，且 needs_verification 子任务映射到 approval
const multiHopBoard = buildActiveBoard({
  bots: bots.slice(0, 3),
  rooms: [],
  roomItems: {},
  botItems: {},
  work: {
    bots: {},
    rooms: {},
    waiting: {},
    privateDelegations: [
      { parentWorkId: 'w-b', callerBotId: 'bot-b', calleeBotId: 'bot-c', parentStatus: 'waiting', status: 'needs_verification', parentTitle: '', title: '子任务', createdAt: 1 },
      { parentWorkId: 'fg:bot-a', callerBotId: 'bot-a', calleeBotId: 'bot-b', parentStatus: 'waiting', status: 'waiting', parentTitle: '', title: '根任务', createdAt: 2 },
    ],
  },
  activity: {},
})
const hopNodes = Object.fromEntries(multiHopBoard.nodes.map((n) => [n.id, n]))
check('多跳私聊委派识别真正根发起人为主控', multiHopBoard.groups.length === 1 && multiHopBoard.groups[0].coordId === 'bot-a' && multiHopBoard.groups[0].label === 'Bot A · 派活协作')
check('needs_verification 子任务映射为待确认而非工作中', hopNodes['bot-c'].activeStatus === 'approval' && hopNodes['bot-c'].failed === false)

console.log(failures === 0 ? 'ACTIVE BOARD PASS' : 'ACTIVE BOARD FAIL ' + failures)
process.exitCode = failures === 0 ? 0 : 1
