// Agent AI — 动态数量，工作区/休息区随机漫步，不重叠
import { TILE, MAP_W, MAP_H, WORK_ZONE, REST_ZONE, generateLayout, getSeatPositions, getRestSpots, getFurnitureRects } from './office.js'
import { soundManager } from './sound.js'
import { getAgentStatus } from './agentStatus.js'

const SPEED = 1.0
const MIN_DIST = 40
const WANDER_INTERVAL = [180, 360]

let allAgents = {}
const seatAssign = {}

export function setAllAgents(agents) { allAgents = agents }

function hitsAgent(x, y, selfId) {
  for (const [id, a] of Object.entries(allAgents)) {
    if (id === selfId) continue
    const dx = a.x - x, dy = a.y - y
    if (Math.sqrt(dx * dx + dy * dy) < MIN_DIST) return true
  }
  return false
}

function assignSeat(agentId) {
  const seats = getSeatPositions()
  if (seatAssign[agentId] !== undefined && seatAssign[agentId] < seats.length) return seats[seatAssign[agentId]]
  const used = new Set(Object.values(seatAssign))
  for (let i = 0; i < seats.length; i++) {
    if (!used.has(i)) { seatAssign[agentId] = i; return seats[i] }
  }
  const i = Math.floor(Math.random() * seats.length)
  seatAssign[agentId] = i
  return seats[i]
}

function randomRestSpot(selfId) {
  const spots = getRestSpots()
  const shuffled = [...spots].sort(() => Math.random() - 0.5)
  for (const s of shuffled) {
    const jx = s.x + (Math.random() - 0.5) * 20
    const jy = s.y + (Math.random() - 0.5) * 20
    if (!hitsAgent(jx, jy, selfId)) return { x: jx, y: jy }
  }
  return { ...shuffled[0] }
}

// 动作类型 → 标题
const TITLES = {
  cmd: '执行命令', web: '浏览网页', think: '思考中',
  dispatch: '派发任务', tool: '使用工具', error: '遇到错误', done: '任务完成',
}

function getTitle(action) {
  if (TITLES[action.type]) return TITLES[action.type]
  if (action.type === 'file') {
    const t = action.text || ''
    if (t.startsWith('读取')) return '读取文件'
    if (t.startsWith('编辑')) return '编辑文件'
    return '写入文件'
  }
  return action.type
}

export function createAgent(id, info) {
  const actions = info.actions || []
  const lastAction = actions[actions.length - 1]
  const status = getAgentStatus(info)

  const isRest = status === 'idle'
  const zoneName = isRest ? 'rest' : 'work'
  const pos = isRest ? randomRestSpot(id) : assignSeat(id)

  const agent = {
    id, info,
    x: pos.x, y: pos.y,
    targetX: pos.x, targetY: pos.y,
    state: 'standing',
    direction: 0,
    frame: 0, frameTick: 0,
    bubble: null, bubbleTimer: -1,
    lastActionCount: actions.length,
    idleSince: 0,
    zone: zoneName,
    wanderTimer: 60 + Math.random() * 120 | 0,
  }

  // 设置初始气泡
  if (status === 'idle') {
    agent.bubble = { title: '空闲', text: '', type: 'idle' }
  } else if (status === 'done') {
    agent.bubble = { title: '任务完成', text: lastAction?.text?.slice(0, 40) || '', type: 'done' }
  } else if (lastAction) {
    agent.bubble = { title: getTitle(lastAction), text: lastAction.text?.slice(0, 40) || '', type: lastAction.type }
  }

  return agent
}

function walkTo(agent, x, y) {
  agent.targetX = x; agent.targetY = y
  agent.state = 'walking'
}

function moveToZone(agent, zone, zoneName) {
  agent.zone = zoneName
  const pos = zoneName === 'work' ? assignSeat(agent.id) : randomRestSpot(agent.id)
  walkTo(agent, pos.x, pos.y)
}

export function updateAgent(agent, dt, actions) {
  // 检测新动作 — 仅比较数量
  const hasNew = actions.length > agent.lastActionCount
  if (hasNew) {
    const newActions = actions.slice(agent.lastActionCount)
    agent.lastActionCount = actions.length
    agent.idleSince = 0

    for (const a of newActions) {
      const title = getTitle(a)
      agent.bubble = { title, text: a.text?.slice(0, 40) || '', type: a.type }
      agent.bubbleTimer = -1

      switch (a.type) {
        case 'cmd': case 'file': case 'tool': case 'web': case 'think':
          if (agent.zone !== 'work') moveToZone(agent, WORK_ZONE, 'work')
          if (a.type !== 'think') soundManager.playKeyboard()
          break
        case 'dispatch':
          if (agent.zone !== 'work') moveToZone(agent, WORK_ZONE, 'work')
          break
        case 'done':
          // 留在工作区，等30秒后由 getAgentStatus 判断变 idle 再走
          agent.bubble = { title: '任务完成', text: a.text?.slice(0, 40) || '', type: 'done' }
          soundManager.playSuccess()
          break
        case 'error':
          soundManager.playError()
          break
      }
    }
  } else {
    agent.idleSince++
    // 用统一状态判断区域和气泡
    const status = getAgentStatus({ actions })
    if (agent.zone === 'work') {
      if (status === 'idle') {
        moveToZone(agent, REST_ZONE, 'rest')
        agent.bubble = { title: '空闲', text: '', type: 'idle' }
        agent.bubbleTimer = -1
      } else if (status === 'done' && agent.bubble?.type !== 'done') {
        agent.bubble = { title: '任务完成', text: actions[actions.length - 1]?.text?.slice(0, 40) || '', type: 'done' }
      }
    }
  }

  // 空闲计时显示 — 仅在真正 idle 时覆盖气泡
  if (agent.zone === 'rest' && agent.bubble?.type === 'idle') {
    if (actions.length > 0 && actions[actions.length - 1].ts) {
      const elapsed = Math.floor((Date.now() - new Date(actions[actions.length - 1].ts).getTime()) / 1000)
      const m = Math.floor(elapsed / 60), s = elapsed % 60
      agent.bubble.text = m > 0 ? `已休息 ${m}分${s}秒` : `已休息 ${s}秒`
    } else {
      const secs = Math.floor(agent.idleSince / 60)
      agent.bubble.text = `已休息 ${secs}秒`
    }
  }

  // 随机漫步 — 只在休息区，走到可走动点
  if (agent.zone === 'rest' && agent.state !== 'walking') {
    agent.wanderTimer--
    if (agent.wanderTimer <= 0) {
      const pos = randomRestSpot(agent.id)
      walkTo(agent, pos.x, pos.y)
      agent.wanderTimer = WANDER_INTERVAL[0] + Math.random() * (WANDER_INTERVAL[1] - WANDER_INTERVAL[0]) | 0
    }
  }

  // 动画帧
  agent.frameTick++
  if (agent.frameTick >= 10) { agent.frameTick = 0; agent.frame = (agent.frame + 1) % 4 }

  // 移动
  if (agent.state === 'walking') {
    const dx = agent.targetX - agent.x, dy = agent.targetY - agent.y
    const dist = Math.sqrt(dx * dx + dy * dy)
    if (dist < SPEED * 2) {
      agent.x = agent.targetX; agent.y = agent.targetY
      agent.state = 'standing'
    } else {
      agent.x += (dx / dist) * SPEED
      agent.y += (dy / dist) * SPEED
      agent.direction = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 2 : 1) : (dy > 0 ? 0 : 3)
      agent.stepTick = (agent.stepTick || 0) + 1
      if (agent.stepTick >= 20) { agent.stepTick = 0; soundManager.playFootstep() }
    }
  }
}

// ===== 气泡 =====
const BUBBLE_COLORS = {
  cmd: { bg: '#0a0a1a', border: '#335' }, file: { bg: '#0a1a0a', border: '#253' },
  error: { bg: '#2a0a0a', border: '#633' }, done: { bg: '#0a2a0a', border: '#363' },
  dispatch: { bg: '#1a0a2a', border: '#436' }, think: { bg: '#1a1a2a', border: '#334' },
  web: { bg: '#0a1a2a', border: '#245' }, tool: { bg: '#1a1a0a', border: '#443' },
  idle: { bg: '#1a1a1a', border: '#333' },
}

export function drawBubble(ctx, agent) {
  if (!agent.bubble) return
  const bx = agent.x + 16, by = agent.y - 16
  const { title, text, type } = agent.bubble
  const c = BUBBLE_COLORS[type] || BUBBLE_COLORS.idle

  const trim = (s, max) => s && s.length > max ? s.slice(0, max) + '…' : (s || '')
  const tTitle = trim(title, 10)
  const tText = trim(text, 10)

  ctx.font = 'bold 9px sans-serif'
  const titleW = ctx.measureText(tTitle).width
  ctx.font = '8px sans-serif'
  const textW = tText ? ctx.measureText(tText).width : 0
  const pad = 12
  const tw = Math.max(titleW, textW) + pad
  const th = tText ? 28 : 16
  const bLeft = bx - tw / 2

  ctx.globalAlpha = 0.9
  ctx.fillStyle = c.bg; ctx.strokeStyle = c.border; ctx.lineWidth = 1
  ctx.beginPath(); ctx.roundRect(bLeft, by - th, tw, th, 5); ctx.fill(); ctx.stroke()

  ctx.fillStyle = c.bg
  ctx.beginPath(); ctx.moveTo(bx - 3, by); ctx.lineTo(bx + 3, by); ctx.lineTo(bx, by + 4); ctx.fill()

  ctx.fillStyle = '#ddd'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'left'
  ctx.fillText(tTitle, bLeft + pad / 2, by - th + 11)
  if (tText) {
    ctx.fillStyle = '#999'; ctx.font = '8px sans-serif'
    ctx.fillText(tText, bLeft + pad / 2, by - th + 22)
  }
  ctx.globalAlpha = 1
}

// ===== Dispatch 连线 =====
export const dispatchLines = []
export function addDispatchLine(from, to) { dispatchLines.push({ from, to, timer: 180 }) }
export function updateDispatchLines() { for (let i = dispatchLines.length - 1; i >= 0; i--) { if (--dispatchLines[i].timer <= 0) dispatchLines.splice(i, 1) } }
export function drawDispatchLines(ctx, agentObjs) {
  for (const line of dispatchLines) {
    const a = agentObjs[line.from], b = agentObjs[line.to]
    if (!a || !b) continue
    const x1 = a.x + 16, y1 = a.y, x2 = b.x + 16, y2 = b.y
    ctx.globalAlpha = Math.min(1, line.timer / 60)
    ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 2; ctx.setLineDash([6, 4])
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.setLineDash([])
    const ang = Math.atan2(y2 - y1, x2 - x1)
    ctx.fillStyle = '#a855f7'; ctx.beginPath(); ctx.moveTo(x2, y2)
    ctx.lineTo(x2 - 10 * Math.cos(ang - Math.PI / 6), y2 - 10 * Math.sin(ang - Math.PI / 6))
    ctx.lineTo(x2 - 10 * Math.cos(ang + Math.PI / 6), y2 - 10 * Math.sin(ang + Math.PI / 6))
    ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1
  }
}
