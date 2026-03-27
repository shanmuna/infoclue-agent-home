// 像素小人 sprite 数据 - 每个角色 16x24 像素，用颜色数组表示
// 默认 palette，可被 /api/config 覆盖
let PALETTES = {
  supervisor: { skin:'#fdd0b5', hair:'#222', shirt:'#2c2c54', tie:'#c0392b', pants:'#1a1a3e', shoes:'#111', acc:'#666' },
  frontend:   { skin:'#fdd0b5', hair:'#e74c3c', shirt:'#2980b9', tie:'#e74c3c', pants:'#2c3e50', shoes:'#c0392b', acc:'#e74c3c' },
  backend:    { skin:'#fdd0b5', hair:'#543', shirt:'#27ae60', tie:'#27ae60', pants:'#34495e', shoes:'#222', acc:'#555' },
  devops:     { skin:'#fdd0b5', hair:'#654', shirt:'#e67e22', tie:'#f1c40f', pants:'#7f8c8d', shoes:'#5d4e37', acc:'#f39c12' },
  tester:     { skin:'#fdd0b5', hair:'#654', shirt:'#ecf0f1', tie:'#3498db', pants:'#2c3e50', shoes:'#fff', acc:'#2ecc71' },
}

export function setPalettes(agents) {
  for (const [id, a] of Object.entries(agents)) {
    if (a.palette && Object.keys(a.palette).length) PALETTES[id] = { ...PALETTES[id], ...a.palette }
  }
}

export function drawCharacter(ctx, x, y, agentId, frame, direction, scale = 2) {
  const p = PALETTES[agentId] || PALETTES.supervisor
  const s = scale
  const side = direction === 1 || direction === 2
  const flip = direction === 2 // right-facing

  ctx.save()
  ctx.translate(Math.round(x), Math.round(y))

  // 阴影
  ctx.fillStyle = 'rgba(0,0,0,0.15)'
  ctx.beginPath()
  ctx.ellipse(8*s, 23*s, 5*s, 2*s, 0, 0, Math.PI*2)
  ctx.fill()

  if (side) {
    // ===== 侧面视图 =====
    // 用 flip 镜像：左右只画一次，右朝向时翻转
    if (flip) { ctx.translate(16*s, 0); ctx.scale(-1, 1) }

    // 头发
    if (agentId === 'devops') {
      ctx.fillStyle = p.acc
      fillRect(ctx, 4,0,8,2, s)
      fillRect(ctx, 3,1,9,2, s)
    } else if (agentId === 'frontend') {
      ctx.fillStyle = p.hair
      fillRect(ctx, 4,0,9,2, s)
    } else {
      ctx.fillStyle = p.hair
      fillRect(ctx, 5,0,7,2, s)
      fillRect(ctx, 4,1,8,1, s)
    }

    // 头（侧面窄一点）
    ctx.fillStyle = p.skin
    fillRect(ctx, 5,2,7,7, s)

    // 眼睛（一只）
    ctx.fillStyle = '#333'
    fillRect(ctx, 6,5,2,2, s)

    // 眼镜
    if (agentId === 'supervisor') {
      ctx.strokeStyle = p.acc; ctx.lineWidth = 1
      ctx.strokeRect(5.5*s, 4.5*s, 3*s, 3*s)
    }
    // 护目镜
    if (agentId === 'tester') {
      ctx.fillStyle = p.acc + '44'
      fillRect(ctx, 5,4,4,3, s)
    }

    // 嘴
    ctx.fillStyle = '#c97'
    fillRect(ctx, 6,7,3,1, s)

    // 耳机 (backend)
    if (agentId === 'backend') {
      ctx.fillStyle = p.acc
      fillRect(ctx, 11,3,2,4, s)
      fillRect(ctx, 5,1,7,1, s)
    }

    // 身体（窄）
    ctx.fillStyle = p.shirt
    fillRect(ctx, 5,9,7,7, s)

    // 领带
    if (agentId === 'supervisor') { ctx.fillStyle = p.tie; fillRect(ctx, 6,9,2,5, s) }
    // 反光条
    if (agentId === 'devops') { ctx.fillStyle = p.tie; fillRect(ctx, 5,12,7,1, s) }

    // 手臂 — 前后摆动
    ctx.fillStyle = p.skin
    const armSwing = frame === 1 ? 2 : frame === 2 ? -2 : 0
    // 后臂（先画，被身体遮挡一部分）
    fillRect(ctx, 6, 10-armSwing, 2, 5, s)
    // 前臂
    fillRect(ctx, 4, 10+armSwing, 2, 5, s)

    // 腿 — 前后交替
    ctx.fillStyle = p.pants
    const legSwing = frame === 1 ? 2 : frame === 2 ? -2 : 0
    fillRect(ctx, 7, 16-legSwing, 3, 5, s) // 后腿
    fillRect(ctx, 5, 16+legSwing, 3, 5, s) // 前腿

    // 鞋
    ctx.fillStyle = p.shoes
    fillRect(ctx, 7, 21-legSwing, 3, 2, s)
    fillRect(ctx, 4, 21+legSwing, 3, 2, s)

  } else {
    // ===== 正面 / 背面视图 =====

    // 头发/帽子
    if (agentId === 'devops') {
      ctx.fillStyle = p.acc
      fillRect(ctx, 3,0,10,2, s)
      fillRect(ctx, 2,1,12,2, s)
    } else if (agentId === 'frontend') {
      ctx.fillStyle = p.hair
      fillRect(ctx, 3,0,11,2, s)
      fillRect(ctx, 4,0,8,1, s)
    } else {
      ctx.fillStyle = p.hair
      fillRect(ctx, 4,0,8,2, s)
      fillRect(ctx, 3,1,10,1, s)
    }

    // 头
    ctx.fillStyle = p.skin
    fillRect(ctx, 4,2,8,7, s)

    // 眼睛
    if (direction !== 3) {
      ctx.fillStyle = '#333'
      fillRect(ctx, 5,5,2,2, s)
      fillRect(ctx, 9,5,2,2, s)
    }

    // 眼镜
    if (agentId === 'supervisor' && direction === 0) {
      ctx.strokeStyle = p.acc; ctx.lineWidth = 1
      ctx.strokeRect(4.5*s, 4.5*s, 3*s, 3*s)
      ctx.strokeRect(8.5*s, 4.5*s, 3*s, 3*s)
    }
    // 护目镜
    if (agentId === 'tester' && direction !== 3) {
      ctx.fillStyle = p.acc + '44'
      fillRect(ctx, 4,4,4,3, s)
      fillRect(ctx, 8,4,4,3, s)
    }

    // 嘴
    if (direction !== 3) { ctx.fillStyle = '#c97'; fillRect(ctx, 6,7,4,1, s) }

    // 耳机 (backend)
    if (agentId === 'backend') {
      ctx.fillStyle = p.acc
      fillRect(ctx, 2,3,2,4, s)
      fillRect(ctx, 12,3,2,4, s)
      fillRect(ctx, 3,1,10,1, s)
    }

    // 身体
    ctx.fillStyle = p.shirt
    fillRect(ctx, 3,9,10,7, s)

    // 领带
    if (agentId === 'supervisor') { ctx.fillStyle = p.tie; fillRect(ctx, 7,9,2,5, s) }
    // 反光条
    if (agentId === 'devops') { ctx.fillStyle = p.tie; fillRect(ctx, 3,12,10,1, s) }

    // 手臂
    ctx.fillStyle = p.skin
    const armOffset = frame === 1 ? -1 : frame === 2 ? 1 : 0
    fillRect(ctx, 1, 10+armOffset, 3, 4, s)
    fillRect(ctx, 12, 10-armOffset, 3, 4, s)

    // 腿
    ctx.fillStyle = p.pants
    const legOffset = frame === 1 ? 1 : frame === 2 ? -1 : 0
    fillRect(ctx, 4, 16, 3, 5+legOffset, s)
    fillRect(ctx, 9, 16, 3, 5-legOffset, s)

    // 鞋
    ctx.fillStyle = p.shoes
    fillRect(ctx, 3, 21+legOffset, 4, 2, s)
    fillRect(ctx, 9, 21-legOffset, 4, 2, s)
  }

  ctx.restore()
}

function fillRect(ctx, x, y, w, h, s) {
  ctx.fillRect(x*s, y*s, w*s, h*s)
}

// 坐姿
export function drawSitting(ctx, x, y, agentId, frame, scale = 2) {
  const p = PALETTES[agentId] || PALETTES.supervisor
  const s = scale

  ctx.save()
  ctx.translate(Math.round(x), Math.round(y))

  // 阴影
  ctx.fillStyle = 'rgba(0,0,0,0.1)'
  ctx.beginPath()
  ctx.ellipse(8*s, 20*s, 5*s, 2*s, 0, 0, Math.PI*2)
  ctx.fill()

  // 头发/帽子 (同上，简化)
  ctx.fillStyle = agentId === 'devops' ? p.acc : p.hair
  fillRect(ctx, 4,0,8,2, s)
  fillRect(ctx, 3,1,10,1, s)

  // 头
  ctx.fillStyle = p.skin
  fillRect(ctx, 4,2,8,7, s)

  // 眼睛
  ctx.fillStyle = '#333'
  fillRect(ctx, 5,5,2,2, s)
  fillRect(ctx, 9,5,2,2, s)

  // 身体
  ctx.fillStyle = p.shirt
  fillRect(ctx, 3,9,10,6, s)

  if (agentId === 'supervisor') {
    ctx.fillStyle = p.tie
    fillRect(ctx, 7,9,2,4, s)
  }

  // 打字动画 - 手臂前伸
  ctx.fillStyle = p.skin
  const typing = frame % 4 < 2 ? 0 : 1
  fillRect(ctx, 1, 10, 3, 3, s)
  fillRect(ctx, 12, 10, 3, 3, s)
  // 手指
  fillRect(ctx, 0+typing, 13, 2, 1, s)
  fillRect(ctx, 13-typing, 13, 2, 1, s)

  // 坐着的腿 - 弯曲
  ctx.fillStyle = p.pants
  fillRect(ctx, 3,15,4,3, s)
  fillRect(ctx, 9,15,4,3, s)

  // 鞋
  ctx.fillStyle = p.shoes
  fillRect(ctx, 3,18,4,2, s)
  fillRect(ctx, 9,18,4,2, s)

  ctx.restore()
}
