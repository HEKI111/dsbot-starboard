// 回归：名字含空格时的 @ 匹配，以及跨会话全局序号。
const { loadDataModules } = require('./.test-harness.cjs')
const { mentionsOf, buildGlobalBoard } = loadDataModules()

let fail = 0
const check = (label, ok, extra) => {
  console.log((ok ? 'PASS ' : 'FAIL ') + label + (extra ? ' · ' + extra : ''))
  if (!ok) fail++
}

const names = ['Software Tester', 'Software Engineer', 'Lead Bot', 'Worker Bot']
check('长名优先，不截成 Software',
  JSON.stringify(mentionsOf('@Software Engineer 你看下', names)) === JSON.stringify(['Software Engineer']),
  JSON.stringify(mentionsOf('@Software Engineer 你看下', names)))
check('Tester 也能正确匹配',
  JSON.stringify(mentionsOf('@Software Tester 你看下', names)) === JSON.stringify(['Software Tester']),
  JSON.stringify(mentionsOf('@Software Tester 你看下', names)))
const two = mentionsOf('@Lead Bot 和 @Software Engineer 一起', names).slice().sort()
check('一句话 @ 两个双词名',
  JSON.stringify(two) === JSON.stringify(['Lead Bot', 'Software Engineer'].sort()),
  JSON.stringify(two))
check('短名照常工作',
  JSON.stringify(mentionsOf('@Worker Bot 你接', names)) === JSON.stringify(['Worker Bot']),
  JSON.stringify(mentionsOf('@Worker Bot 你接', names)))
check('中文顿号分隔多个提及',
  JSON.stringify(mentionsOf('@Worker Bot、@Lead Bot 请处理', ['Worker Bot', 'Lead Bot'])) === JSON.stringify(['Worker Bot', 'Lead Bot']),
  JSON.stringify(mentionsOf('@Worker Bot、@Lead Bot 请处理', ['Worker Bot', 'Lead Bot'])))
check('@Software 无匹配时不误派',
  JSON.stringify(mentionsOf('@Software 谁在', names)) === JSON.stringify([]),
  JSON.stringify(mentionsOf('@Software 谁在', names)))

const bots = [
  { id: 'bot-lead', name: 'Lead Bot', avatar: { shape: 'whale' } },
  { id: 'bot-worker', name: 'Worker Bot', avatar: { shape: 'moon' } },
]
const out = buildGlobalBoard({
  bots,
  rooms: [{ id: 'room-1', name: '群' }],
  roomItems: { 'room-1': [
    { id: '1', kind: 'user', text: '@Lead Bot 开始', time: 1 },
    { id: '2', kind: 'bot', botId: 'bot-lead', name: 'Lead Bot', text: '@Worker Bot 你接', time: 2, seq: 100 },
  ] },
  botItems: { 'bot-lead': [
    { id: '9', kind: 'bot', botId: 'bot-lead', name: 'Lead Bot', text: '@Worker Bot 私聊补充', time: 3, seq: 0 },
  ] },
})
const seqs = out.messages.map((message) => message.seq)
const monotonic = seqs.every((value, index) => index === 0 || value > seqs[index - 1])
check('全局 seq 单调递增', monotonic, JSON.stringify(seqs))
const last = out.messages[out.messages.length - 1]
check('最后一条是时间最新的', last && last.scopeLabel.includes('私聊'), last && last.scopeLabel)
check('原始序号保留', out.messages.every((message) => 'sourceSeq' in message))

const ordered = buildGlobalBoard({
  bots,
  rooms: [{ id: 'room-1', name: '群' }],
  roomItems: { 'room-1': [
    { id: '1', kind: 'user', text: '@Lead Bot 早上好', time: 1000 },
    { id: '2', kind: 'bot', botId: 'bot-lead', name: 'Lead Bot', text: '@Worker Bot 早上的活', time: 2000 },
    { id: '3', kind: 'user', text: '@Lead Bot 下午继续', time: 9000 },
  ] },
  botItems: { 'bot-lead': [
    { id: '9', kind: 'bot', botId: 'bot-lead', name: 'Lead Bot', text: '@Worker Bot 昨天的事', time: 500 },
  ] },
})
const times = ordered.messages.map((message) => message.time)
const timeSorted = times.every((value, index) => index === 0 || value >= times[index - 1])
check('全局顺序按时间排', timeSorted, JSON.stringify(times))
const lastMsg = ordered.messages[ordered.messages.length - 1]
check('最新一条是群里的 9000', lastMsg && lastMsg.time === 9000, lastMsg && String(lastMsg.time))
check('最旧一条是私聊的 500', ordered.messages[0] && ordered.messages[0].time === 500,
  ordered.messages[0] && String(ordered.messages[0].time))

const withUser = buildGlobalBoard({
  bots: [{ id: 'bot-lead', name: 'Lead Bot', avatar: { shape: 'whale' } }],
  rooms: [{ id: 'room-1', name: '群' }],
  roomItems: { 'room-1': [
    { id: '1', kind: 'user', text: '@Lead Bot 你好', time: 1 },
    { id: '2', kind: 'bot', botId: 'bot-lead', name: 'Lead Bot', text: '@User 我收到了', time: 2 },
  ] },
  botItems: {},
})
const reply = withUser.messages.find((message) => message.who === 'Lead Bot')
check('Bot 回 @User 保留成边', reply && reply.to.includes('User'), JSON.stringify(reply && reply.to))

console.log(fail === 0 ? 'MENTION/SEQ PASS' : 'MENTION/SEQ FAIL ' + fail)
process.exitCode = fail === 0 ? 0 : 1
