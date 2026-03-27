// 统一的 agent 状态判断 — 所有组件共用此逻辑
// 默认值，会被 /api/config 的 timing 覆盖
let IDLE_MS = 60000
let DONE_MS = 30000

export function setTiming({ idleMs, doneMs }) {
  if (idleMs) IDLE_MS = idleMs
  if (doneMs) DONE_MS = doneMs
}

export function getAgentStatus(agent) {
  const actions = agent?.actions
  if (!actions || actions.length === 0) return 'idle'

  const last = actions[actions.length - 1]
  const age = last.ts ? Date.now() - new Date(last.ts).getTime() : Infinity

  if (last.type === 'done') return age < DONE_MS ? 'done' : 'idle'
  if (age > IDLE_MS) return 'idle'
  if (last.type === 'error') return 'error'
  return 'working'
}
