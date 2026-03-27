import { useRef, useEffect, useState } from 'react'
import { drawOffice, MAP_W, MAP_H, TILE, generateLayout, toIso } from '../office.js'
import { drawCharacter } from '../sprites.js'
import { createAgent, updateAgent, drawBubble, updateDispatchLines, drawDispatchLines, setAllAgents } from '../agent-ai.js'
import { soundManager } from '../sound.js'

export default function GameCanvas({ agents, onSelect }) {
  const canvasRef = useRef(null)
  const agentObjs = useRef({})
  const agentsRef = useRef(agents)
  const onSelectRef = useRef(onSelect)
  const [ready, setReady] = useState(false)
  const readyRef = useRef(false)

  // 保持 ref 同步，不触发 effect 重建
  agentsRef.current = agents
  onSelectRef.current = onSelect

  // 同步 agent 对象
  useEffect(() => {
    if (!agents) return
    generateLayout(Object.keys(agents).length)
    const objs = agentObjs.current
    for (const id of Object.keys(agents)) {
      if (!objs[id]) objs[id] = createAgent(id, agents[id])
      else objs[id].info = agents[id]
    }
    for (const id of Object.keys(objs)) {
      if (!agents[id]) delete objs[id]
    }
    setAllAgents(objs)
    if (!readyRef.current) {
      setTimeout(() => { readyRef.current = true; setReady(true) }, 400)
    }
  }, [agents])

  // 游戏循环 — 只初始化一次，永不销毁重建
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    let animId = null

    canvas.width = canvas.clientWidth || 800
    canvas.height = canvas.clientHeight || 600

    // debounce resize
    let resizeTimer = null
    const ro = new ResizeObserver(() => {
      clearTimeout(resizeTimer)
      resizeTimer = setTimeout(() => {
        const w = canvas.clientWidth, h = canvas.clientHeight
        if (w > 0 && h > 0) { canvas.width = w; canvas.height = h }
      }, 50)
    })
    ro.observe(canvas.parentElement)

    const handleClick = (e) => {
      soundManager.initializeAudioContext()
      const rect = canvas.getBoundingClientRect()
      // 反算等距坐标下的点击位置
      const worldW = MAP_W * TILE, worldH = MAP_H * TILE
      const isoW = (worldW + worldH) * 0.5
      const isoH = (worldW + worldH) * 0.25 + 60
      const sc = Math.min(rect.width / isoW, rect.height / isoH) * 0.85
      const cx = (e.clientX - rect.left - rect.width / 2) / sc
      const cy = (e.clientY - rect.top - (rect.height - isoH * sc) / 2 - 45 * sc) / sc
      // 检查每个 agent 的等距屏幕位置
      for (const [id, a] of Object.entries(agentObjs.current)) {
        const iso = toIso(a.x, a.y)
        if (Math.abs(cx - iso.x) < 24 && Math.abs(cy - iso.y + 24) < 32) {
          onSelectRef.current(id); return
        }
      }
    }
    canvas.addEventListener('click', handleClick)

    function loop() {
      if (canvas.width <= 0 || canvas.height <= 0) { animId = requestAnimationFrame(loop); return }

      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.fillStyle = '#0a0b10'
      ctx.fillRect(0, 0, canvas.width, canvas.height)

      if (!readyRef.current) {
        ctx.fillStyle = '#4ade80'; ctx.font = '14px sans-serif'; ctx.textAlign = 'center'
        ctx.fillText('正在初始化...', canvas.width / 2, canvas.height / 2)
        ctx.textAlign = 'left'
        animId = requestAnimationFrame(loop); return
      }

      const worldW = MAP_W * TILE, worldH = MAP_H * TILE
      const isoW = (worldW + worldH) * 0.5
      const isoH = (worldW + worldH) * 0.25 + 60
      const scale = Math.min(canvas.width / isoW, canvas.height / isoH) * 0.85
      const offX = canvas.width / 2
      const offY = (canvas.height - isoH * scale) / 2 + 45 * scale

      ctx.save()
      ctx.translate(offX, offY)
      ctx.scale(scale, scale)
      drawOffice(ctx, canvas.width, canvas.height, scale)

      const curAgents = agentsRef.current
      if (curAgents) {
        const sorted = Object.values(agentObjs.current).sort((a, b) => (a.x + a.y) - (b.x + b.y))
        for (const a of sorted) {
          updateAgent(a, 1, curAgents[a.id]?.actions || [])
          const iso = toIso(a.x, a.y)
          drawCharacter(ctx, iso.x - 16, iso.y - 40, a.id, a.state === 'walking' ? a.frame % 3 : 0, a.direction, 2)
          ctx.fillStyle = 'rgba(255,255,255,0.6)'
          ctx.font = '10px sans-serif'; ctx.textAlign = 'center'
          ctx.fillText((a.info.emoji || '🤖') + ' ' + (a.info.name || a.id), iso.x, iso.y + 12)
          ctx.textAlign = 'left'
          // 气泡也用等距坐标
          const origX = a.x, origY = a.y
          a.x = iso.x; a.y = iso.y - 24
          drawBubble(ctx, a)
          a.x = origX; a.y = origY
        }
      }

      updateDispatchLines()
      // dispatch 连线也用等距
      const isoObjs = {}
      for (const [id, a] of Object.entries(agentObjs.current)) {
        const p = toIso(a.x, a.y)
        isoObjs[id] = { x: p.x - 16, y: p.y - 24 }
      }
      drawDispatchLines(ctx, isoObjs)
      ctx.restore()
      animId = requestAnimationFrame(loop)
    }

    animId = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(animId)
      clearTimeout(resizeTimer)
      ro.disconnect()
      canvas.removeEventListener('click', handleClick)
    }
  }, []) // 空依赖 — 只跑一次

  return <canvas ref={canvasRef} className="block" style={{ width: '100%', height: '100%', imageRendering: 'pixelated' }} />
}
