// 办公室地图 — 等距视角（Isometric 2.5D），动态工位
import { MAP_CONFIG, isDaytime as configIsDaytime } from './config.js'

export const TILE = MAP_CONFIG.TILE
export const MAP_W = 36
export const MAP_H = 28

export const WORK_ZONE = { x: 1 * TILE, y: 2 * TILE, w: 16 * TILE, h: 22 * TILE }
export const REST_ZONE = { x: 19 * TILE, y: 2 * TILE, w: 16 * TILE, h: 22 * TILE }

const T = TILE

// ===== 等距投影 =====
// 世界坐标 → 屏幕坐标
export function toIso(wx, wy) {
  return {
    x: (wx - wy) * 0.5,
    y: (wx + wy) * 0.25,
  }
}

// ===== 动态布局（逻辑坐标，不变）=====
let deskPositions = []
let seatPositions = []
let restSpots = []
let furnitureRects = []

const FIXED_FURNITURE = []
const FIXED_REST_SPOTS = []

function initFixedLayout() {
  FIXED_FURNITURE.length = 0
  FIXED_REST_SPOTS.length = 0
  for (let row = 0; row < 4; row++)
    for (let col = 0; col < 3; col++)
      FIXED_REST_SPOTS.push({ x: REST_ZONE.x + 2.5 * T + col * 5 * T, y: REST_ZONE.y + 10 * T + row * 3.5 * T })
}
initFixedLayout()

export function generateLayout(agentCount) {
  const n = Math.max(agentCount, 1)

  deskPositions = []
  seatPositions = []
  furnitureRects = [...FIXED_FURNITURE]

  // 服务器机柜靠后墙排列，agent 站在机柜前方
  const rackW = 1.2 * T
  const totalW = n * rackW + (n - 1) * 2.0 * T
  const startX = WORK_ZONE.x + (WORK_ZONE.w - totalW) / 2
  const rackY = WORK_ZONE.y + 0.5 * T  // 靠后墙

  for (let i = 0; i < n; i++) {
    const rx = startX + i * (rackW + 2.0 * T)
    deskPositions.push({ x: rx, y: rackY })
    seatPositions.push({ x: rx + 0.3 * T, y: rackY + 2.5 * T })  // 机柜前方
    furnitureRects.push({ x: rx, y: rackY, w: rackW, h: 1.5 * T })
  }

  for (let i = 0; i < 2; i++) {
    const cx = REST_ZONE.x + 2 * T + i * 8 * T
    furnitureRects.push({ x: cx - 0.3 * T, y: REST_ZONE.y + 0.5 * T, w: 5.6 * T, h: 2.5 * T })
  }
  furnitureRects.push({ x: REST_ZONE.x + 6 * T, y: REST_ZONE.y + 3.5 * T, w: 3 * T, h: 1.5 * T })
  restSpots = [...FIXED_REST_SPOTS]
}
generateLayout(5)

export function getDeskPositions() { return deskPositions }
export function getSeatPositions() { return seatPositions }
export function getRestSpots() { return restSpots }
export function getFurnitureRects() { return furnitureRects }

// ===== 日夜循环 =====
let cachedDaytime = true, lastChange = 0, progress = 1
export function isDaytime() {
  const d = configIsDaytime()
  if (d !== cachedDaytime) { cachedDaytime = d; lastChange = Date.now(); progress = 0 }
  progress = Math.min(1, (Date.now() - lastChange) / 5000)
  return cachedDaytime
}
export function getDayNightProgress() { return progress }

// ===== 等距绘制辅助 =====
function isoRect(ctx, wx, wy, ww, wh) {
  const tl = toIso(wx, wy)
  const tr = toIso(wx + ww, wy)
  const br = toIso(wx + ww, wy + wh)
  const bl = toIso(wx, wy + wh)
  ctx.beginPath()
  ctx.moveTo(tl.x, tl.y); ctx.lineTo(tr.x, tr.y)
  ctx.lineTo(br.x, br.y); ctx.lineTo(bl.x, bl.y)
  ctx.closePath()
}

// 等距方块（顶面 + 左面 + 前面 + 右面）
function isoBox(ctx, wx, wy, ww, wh, height, topColor, leftColor, rightColor) {
  const h = height
  const tl = toIso(wx, wy), tr = toIso(wx + ww, wy), br = toIso(wx + ww, wy + wh), bl = toIso(wx, wy + wh)
  // 左面（tl→bl，朝左下）
  ctx.fillStyle = leftColor
  ctx.beginPath()
  ctx.moveTo(tl.x, tl.y - h); ctx.lineTo(bl.x, bl.y - h)
  ctx.lineTo(bl.x, bl.y); ctx.lineTo(tl.x, tl.y)
  ctx.closePath(); ctx.fill()
  // 前面（bl→br，朝正下）
  ctx.fillStyle = rightColor
  ctx.beginPath()
  ctx.moveTo(bl.x, bl.y - h); ctx.lineTo(br.x, br.y - h)
  ctx.lineTo(br.x, br.y); ctx.lineTo(bl.x, bl.y)
  ctx.closePath(); ctx.fill()
  // 右面（tr→br，朝右下）
  ctx.fillStyle = leftColor
  ctx.beginPath()
  ctx.moveTo(tr.x, tr.y - h); ctx.lineTo(br.x, br.y - h)
  ctx.lineTo(br.x, br.y); ctx.lineTo(tr.x, tr.y)
  ctx.closePath(); ctx.fill()
  // 顶面
  ctx.fillStyle = topColor
  ctx.beginPath()
  ctx.moveTo(tl.x, tl.y - h); ctx.lineTo(tr.x, tr.y - h)
  ctx.lineTo(br.x, br.y - h); ctx.lineTo(bl.x, bl.y - h)
  ctx.closePath(); ctx.fill()
}

// 后墙上的矩形（贴在 y=0 的墙面上，沿 x 轴展开）
// wx1,wx2: 世界 x 范围, hBot,hTop: 距地面的像素高度
function backWallRect(ctx, wx1, wx2, hBot, hTop, color) {
  const p1 = toIso(wx1, 0), p2 = toIso(wx2, 0)
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(p1.x, p1.y - hTop); ctx.lineTo(p2.x, p2.y - hTop)
  ctx.lineTo(p2.x, p2.y - hBot); ctx.lineTo(p1.x, p1.y - hBot)
  ctx.closePath(); ctx.fill()
}

// 左墙上的矩形（贴在 x=0 的墙面上，沿 y 轴展开）
// wy1,wy2: 世界 y 范围, hBot,hTop: 距地面的像素高度
function leftWallRect(ctx, wy1, wy2, hBot, hTop, color) {
  const p1 = toIso(0, wy1), p2 = toIso(0, wy2)
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(p1.x, p1.y - hTop); ctx.lineTo(p2.x, p2.y - hTop)
  ctx.lineTo(p2.x, p2.y - hBot); ctx.lineTo(p1.x, p1.y - hBot)
  ctx.closePath(); ctx.fill()
}

// ===== 主绘制 =====
export function drawOffice(ctx, canvasW, canvasH, scale) {
  const day = isDaytime()
  const W = MAP_W * T, H = MAP_H * T
  const wallH = 56

  // 等距地板
  const f1 = day ? '#2a2d3a' : '#1a1d2a', f2 = day ? '#2c2f3e' : '#1c1f2e'
  for (let gy = 0; gy < MAP_H; gy++)
    for (let gx = 0; gx < MAP_W; gx++) {
      ctx.fillStyle = (gx + gy) % 2 === 0 ? f1 : f2
      isoRect(ctx, gx * T, gy * T, T, T); ctx.fill()
      // 地砖边线
      ctx.strokeStyle = 'rgba(255,255,255,0.015)'; ctx.lineWidth = 0.5
      isoRect(ctx, gx * T, gy * T, T, T); ctx.stroke()
    }

  // ===== 后墙（沿 y=0，从左到右）=====
  const backWallColor = day ? '#2e3050' : '#1e2040'
  const backWallLight = day ? '#363860' : '#262850'
  // 墙面
  const bwTL = toIso(0, 0), bwTR = toIso(W, 0)
  ctx.fillStyle = backWallColor
  ctx.beginPath()
  ctx.moveTo(bwTL.x, bwTL.y - wallH); ctx.lineTo(bwTR.x, bwTR.y - wallH)
  ctx.lineTo(bwTR.x, bwTR.y); ctx.lineTo(bwTL.x, bwTL.y)
  ctx.closePath(); ctx.fill()
  // 墙顶线
  ctx.strokeStyle = day ? '#404268' : '#303258'; ctx.lineWidth = 1.5
  ctx.beginPath(); ctx.moveTo(bwTL.x, bwTL.y - wallH); ctx.lineTo(bwTR.x, bwTR.y - wallH); ctx.stroke()
  // 踢脚线
  ctx.strokeStyle = day ? '#252740' : '#151730'; ctx.lineWidth = 2
  ctx.beginPath(); ctx.moveTo(bwTL.x, bwTL.y); ctx.lineTo(bwTR.x, bwTR.y); ctx.stroke()

  // 后墙窗户（等距透视）
  for (const wx of [4, 12, 23, 31]) {
    const x1 = wx * T, x2 = (wx + 3) * T
    // 窗台
    backWallRect(ctx, x1 - 0.3 * T, x2 + 0.3 * T, 14, 16, day ? '#3a3c5a' : '#2a2c4a')
    // 窗框
    backWallRect(ctx, x1 - 0.2 * T, x2 + 0.2 * T, 15, wallH - 7, day ? '#484a68' : '#383a58')
    // 玻璃
    backWallRect(ctx, x1, x2, 16, wallH - 8, day ? '#5a9ee6' : '#0a1530')
    backWallRect(ctx, x1, x2 * 0.5 + x1 * 0.5, 16, wallH - 8, day ? '#7ab8f0' : '#0e1e40')
    // 窗格十字
    backWallRect(ctx, (x1 + x2) / 2 - 1, (x1 + x2) / 2 + 1, 16, wallH - 8, day ? '#5a7a9a' : '#1a3050')
    const midH = (16 + wallH - 8) / 2
    backWallRect(ctx, x1, x2, midH - 0.5, midH + 0.5, day ? '#5a7a9a' : '#1a3050')
    // 反光
    if (day) backWallRect(ctx, x1 + 0.2 * T, x1 + 1 * T, wallH - 20, wallH - 10, 'rgba(255,255,255,0.1)')
  }

  // ===== 左墙（沿 x=0，从上到下）=====
  const leftWallColor = day ? '#282a48' : '#181a38'
  const lwTL = toIso(0, 0), lwBL = toIso(0, H)
  ctx.fillStyle = leftWallColor
  ctx.beginPath()
  ctx.moveTo(lwTL.x, lwTL.y - wallH); ctx.lineTo(lwTL.x, lwTL.y)
  ctx.lineTo(lwBL.x, lwBL.y); ctx.lineTo(lwBL.x, lwBL.y - wallH)
  ctx.closePath(); ctx.fill()
  // 墙顶线
  ctx.strokeStyle = day ? '#383a58' : '#282a48'; ctx.lineWidth = 1.5
  ctx.beginPath(); ctx.moveTo(lwTL.x, lwTL.y - wallH); ctx.lineTo(lwBL.x, lwBL.y - wallH); ctx.stroke()
  // 踢脚线
  ctx.strokeStyle = day ? '#202238' : '#101228'; ctx.lineWidth = 2
  ctx.beginPath(); ctx.moveTo(lwTL.x, lwTL.y); ctx.lineTo(lwBL.x, lwBL.y); ctx.stroke()

  // 左墙窗户（等距透视）
  for (const wy of [5, 14, 22]) {
    const y1 = wy * T, y2 = (wy + 3) * T
    leftWallRect(ctx, y1 - 0.3 * T, y2 + 0.3 * T, 14, 16, day ? '#303250' : '#202240')
    leftWallRect(ctx, y1 - 0.2 * T, y2 + 0.2 * T, 15, wallH - 7, day ? '#404260' : '#303250')
    leftWallRect(ctx, y1, y2, 16, wallH - 8, day ? '#3a78b8' : '#050c1a')
    leftWallRect(ctx, y1, (y1 + y2) / 2, 16, wallH - 8, day ? '#6aa8d8' : '#0a1828')
    // 窗格
    leftWallRect(ctx, (y1 + y2) / 2 - 1, (y1 + y2) / 2 + 1, 16, wallH - 8, day ? '#4a6888' : '#152838')
    const midH = (16 + wallH - 8) / 2
    leftWallRect(ctx, y1, y2, midH - 0.5, midH + 0.5, day ? '#4a6888' : '#152838')
    if (day) leftWallRect(ctx, y1 + 0.2 * T, y1 + 0.8 * T, wallH - 20, wallH - 10, 'rgba(255,255,255,0.08)')
  }

  // 墙角连接
  const corner = toIso(0, 0)
  ctx.fillStyle = day ? '#2a2c4e' : '#1a1c3e'
  ctx.fillRect(corner.x - 2, corner.y - wallH, 4, wallH)

  // 区域底色
  ctx.globalAlpha = day ? 0.08 : 0.04
  ctx.fillStyle = '#3b82f6'
  isoRect(ctx, WORK_ZONE.x, WORK_ZONE.y, WORK_ZONE.w, WORK_ZONE.h); ctx.fill()
  ctx.fillStyle = '#22c55e'
  isoRect(ctx, REST_ZONE.x, REST_ZONE.y, REST_ZONE.w, REST_ZONE.h); ctx.fill()
  ctx.globalAlpha = 1

  // 分隔线
  const dl = toIso(18 * T, 1.5 * T), db = toIso(18 * T, MAP_H * T)
  ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.setLineDash([4, 4]); ctx.lineWidth = 1
  ctx.beginPath(); ctx.moveTo(dl.x, dl.y); ctx.lineTo(db.x, db.y); ctx.stroke()
  ctx.setLineDash([])

  // ===== 服务器机柜（靠后墙，动态数量，完全2.5D）=====
  for (const d of deskPositions) {
    const rw = 1.2 * T, rd = 1.5 * T, rh = 32
    // 机柜主体
    isoBox(ctx, d.x, d.y, rw, rd, rh, '#2a2a45', '#1e1e35', '#18182e')

    // 右面（正面朝观察者）上的面板和指示灯
    // 右面的四角：bl → br 方向，高度从 0 到 rh
    const bl = toIso(d.x, d.y + rd)
    const br = toIso(d.x + rw, d.y + rd)
    // 面板方向向量
    const fdx = br.x - bl.x, fdy = br.y - bl.y

    for (let r = 0; r < 4; r++) {
      const panelBot = 4 + r * 7
      const panelTop = panelBot + 5
      // 面板（等距四边形贴在右面上）
      const m1 = 0.15, m2 = 0.85 // 面板左右边距比例
      ctx.fillStyle = '#121225'
      ctx.beginPath()
      ctx.moveTo(bl.x + fdx * m1, bl.y + fdy * m1 - panelTop)
      ctx.lineTo(bl.x + fdx * m2, bl.y + fdy * m2 - panelTop)
      ctx.lineTo(bl.x + fdx * m2, bl.y + fdy * m2 - panelBot)
      ctx.lineTo(bl.x + fdx * m1, bl.y + fdy * m1 - panelBot)
      ctx.closePath(); ctx.fill()

      // 指示灯（在面板右侧）
      const lx = bl.x + fdx * 0.9, ly = bl.y + fdy * 0.9 - (panelBot + panelTop) / 2
      const colors = ['#22c55e', '#3b82f6', '#f59e0b', '#ef4444']
      ctx.fillStyle = colors[r]
      ctx.beginPath(); ctx.arc(lx, ly, 1.5, 0, Math.PI * 2); ctx.fill()
      // 灯光辉光
      ctx.fillStyle = colors[r] + '40'
      ctx.beginPath(); ctx.arc(lx, ly, 3, 0, Math.PI * 2); ctx.fill()
    }
  }

  // 白板和公告板已移除，与窗户冲突

  // ===== 休息区 =====
  // 沙发（靠后墙放，沿窗户下方）
  for (let i = 0; i < 2; i++) {
    const cx = REST_ZONE.x + 1.5 * T + i * 8 * T
    const cy = REST_ZONE.y + 0.5 * T

    const sFrame = day ? '#3a2848' : '#2a1838'
    const sFrameL = day ? '#2a1838' : '#1a0828'
    const sFrameR = day ? '#221030' : '#120020'
    const sCush = day ? '#6a4a80' : '#5a3a70'
    const sCushL = day ? '#5a3a70' : '#4a2a60'
    const sCushR = day ? '#503060' : '#402050'
    const sBack = day ? '#4a2a60' : '#3a1a50'
    const sBackL = day ? '#3a1a50' : '#2a0a40'
    const sBackR = day ? '#351545' : '#250535'

    // 1. 实心基座（整个沙发底部）
    isoBox(ctx, cx, cy, 6 * T, 2.2 * T, 4, sFrame, sFrameL, sFrameR)

    // 2. 靠背（紧贴后墙，从左扶手到右扶手）
    isoBox(ctx, cx, cy, 6 * T, 0.6 * T, 16, sBack, sBackL, sBackR)

    // 3. 左扶手
    isoBox(ctx, cx, cy + 0.6 * T, 0.5 * T, 1.4 * T, 9, sCush, sCushL, sCushR)

    // 4. 座垫（两块）
    isoBox(ctx, cx + 0.5 * T, cy + 0.6 * T, 2.5 * T, 1.4 * T, 6, sCush, sCushL, sCushR)
    isoBox(ctx, cx + 3.0 * T, cy + 0.6 * T, 2.5 * T, 1.4 * T, 6, sCush, sCushL, sCushR)

    // 5. 靠枕（座垫之上，右扶手之前）
    const pillows = [
      { x: cx + 0.9 * T, color: '#e74c3c' },
      { x: cx + 2.3 * T, color: '#3498db' },
      { x: cx + 3.7 * T, color: '#f1c40f' },
    ]
    for (const pl of pillows) {
      isoBox(ctx, pl.x, cy + 0.3 * T, 0.9 * T, 0.35 * T, 6, pl.color, pl.color + 'bb', pl.color + '99')
    }

    // 6. 右扶手（最后画，遮挡靠枕）
    isoBox(ctx, cx + 5.5 * T, cy + 0.6 * T, 0.5 * T, 1.4 * T, 9, sCush, sCushL, sCushR)
  }

  // 茶几（沙发前方）
  const tTop = day ? '#5a5070' : '#4a4060'
  const tLeft = day ? '#4a4060' : '#3a3050'
  const tRight = day ? '#453b55' : '#352b45'
  isoBox(ctx, REST_ZONE.x + 6.3 * T, REST_ZONE.y + 3.8 * T, 0.4 * T, 0.4 * T, 6, tRight, tLeft, tRight)
  isoBox(ctx, REST_ZONE.x + 8.3 * T, REST_ZONE.y + 3.8 * T, 0.4 * T, 0.4 * T, 6, tRight, tLeft, tRight)
  isoBox(ctx, REST_ZONE.x + 6.3 * T, REST_ZONE.y + 4.6 * T, 0.4 * T, 0.4 * T, 6, tRight, tLeft, tRight)
  isoBox(ctx, REST_ZONE.x + 8.3 * T, REST_ZONE.y + 4.6 * T, 0.4 * T, 0.4 * T, 6, tRight, tLeft, tRight)
  isoBox(ctx, REST_ZONE.x + 6 * T, REST_ZONE.y + 3.5 * T, 3 * T, 1.5 * T, 8, tTop, tLeft, tRight)
  // 杯子
  const cup1 = toIso(REST_ZONE.x + 6.8 * T, REST_ZONE.y + 4 * T)
  ctx.fillStyle = '#ddd'; ctx.beginPath(); ctx.arc(cup1.x, cup1.y - 10, 3, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.arc(cup1.x, cup1.y - 10, 2, 0, Math.PI * 2); ctx.fill()
  isoBox(ctx, REST_ZONE.x + 7.5 * T, REST_ZONE.y + 3.9 * T, 1 * T, 0.7 * T, 9, '#2980b9', '#2070a9', '#1a6090')

  // 挂钟（左墙，等距透视）— 已移除，与窗户冲突

  // 区域标签（房间内，agent 活动区域下方，等距地面色块+普通文字）
  const labelY = WORK_ZONE.y + WORK_ZONE.h + 0.5 * T

  // 工作区
  ctx.fillStyle = day ? 'rgba(59,130,246,0.12)' : 'rgba(59,130,246,0.06)'
  isoRect(ctx, WORK_ZONE.x + 2 * T, labelY, 10 * T, 3 * T); ctx.fill()
  const wtp = toIso(WORK_ZONE.x + 7 * T, labelY + 1.5 * T)
  ctx.fillStyle = 'rgba(59,130,246,0.5)'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center'
  ctx.fillText('🖥 工作区', wtp.x, wtp.y + 3)

  // 休息区
  ctx.fillStyle = day ? 'rgba(34,197,94,0.12)' : 'rgba(34,197,94,0.06)'
  isoRect(ctx, REST_ZONE.x + 2 * T, labelY, 10 * T, 3 * T); ctx.fill()
  const rtp = toIso(REST_ZONE.x + 7 * T, labelY + 1.5 * T)
  ctx.fillStyle = 'rgba(34,197,94,0.5)'; ctx.font = 'bold 10px sans-serif'
  ctx.fillText('☕ 休息区', rtp.x, rtp.y + 3)

  ctx.textAlign = 'left'
}
