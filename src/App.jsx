import { useState, useEffect, useMemo } from 'react'
import GameCanvas from './components/GameCanvas'
import Sidebar from './components/Sidebar'
import TopBar from './components/TopBar'
import AgentList from './components/AgentList'
import CommandInput from './components/CommandInput'
import ActionDetail from './components/ActionDetail'
import SettingsModal from './components/SettingsModal'
import { getAgentStatus, setTiming } from './agentStatus.js'
import { setPalettes } from './sprites.js'

export default function App() {
  const [agents, setAgents] = useState(null)
  const [selected, setSelected] = useState(null)
  const [leftOpen, setLeftOpen] = useState(true)
  const [rightOpen, setRightOpen] = useState(true)
  const [detailAction, setDetailAction] = useState(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [studioConfig, setStudioConfig] = useState({ timing: { idleMs: 60000, doneMs: 30000, sseReconnectMs: 10000 }, agents: {} })
  const [reconnectMs, setReconnectMs] = useState(10000)
  const [configReady, setConfigReady] = useState(false)

  // 启动时加载配置 — 必须在 SSE 之前完成
  useEffect(() => {
    fetch('/api/config').then(r => r.json()).then(cfg => {
      if (cfg.timing || cfg.agents) setStudioConfig(cfg)
      if (cfg.timing) setTiming(cfg.timing)
      if (cfg.timing?.sseReconnectMs) setReconnectMs(cfg.timing.sseReconnectMs)
      if (cfg.agents) setPalettes(cfg.agents)
    }).catch(() => {}).finally(() => setConfigReady(true))
  }, [])

  useEffect(() => {
    if (!configReady) return
    let es, pollId, closed = false

    function connect() {
      if (closed) return
      es = new EventSource('/api/stream')
      es.onmessage = (e) => {
        const data = JSON.parse(e.data)
        setAgents(data)
        // 如果 config API 没返回 agents，从 SSE 数据补充
        setStudioConfig(prev => {
          if (Object.keys(prev.agents).length) return prev
          const a = {}
          for (const [id, info] of Object.entries(data)) a[id] = { name: info.name, emoji: info.emoji, role: info.role, color: info.color, palette: {} }
          return { ...prev, agents: a }
        })
      }
      es.onerror = () => {
        es.close()
        // 降级轮询，同时定期尝试重连 SSE
        const poll = async () => {
          try { setAgents(await (await fetch('/api/agents')).json()) } catch {}
        }
        poll()
        pollId = setInterval(poll, 5000)
        // 配置的时间后尝试重连 SSE
        setTimeout(() => {
          if (closed) return
          clearInterval(pollId)
          connect()
        }, reconnectMs)
      }
    }

    connect()
    return () => { closed = true; es?.close(); clearInterval(pollId) }
  }, [configReady])

  const stats = useMemo(() => agents ? Object.values(agents).reduce((acc, a) => {
    acc.total += a.actions.length
    if (getAgentStatus(a) !== 'idle') acc.active++
    acc.errors += a.actions.filter(x => x.type === 'error').length
    return acc
  }, { active: 0, total: 0, errors: 0 }) : null, [agents])

  const handleSelect = (id) => {
    setSelected(id)
    if (id) setRightOpen(true)
  }

  return (
    <div className="h-screen w-screen bg-[#0a0b10] text-white flex flex-col overflow-hidden">
      <TopBar stats={stats} agents={agents} onShowDetail={setDetailAction} onOpenSettings={() => setSettingsOpen(true)} />

      <div className="flex-1 overflow-hidden flex">
        {/* 左侧面板 — flex item，用 margin 负值 + transform 实现无 reflow 滑动 */}
        <div
          className="shrink-0 w-60 h-full transition-[margin] duration-300 ease-[cubic-bezier(0.4,0,0.2,1)]"
          style={{ marginLeft: leftOpen ? 0 : -240 }}
        >
          <AgentList agents={agents} selectedId={selected} onSelect={handleSelect} />
        </div>

        {/* 中间主区域 */}
        <div className="flex-1 min-w-0 overflow-hidden relative">
          <div className="w-full h-full overflow-hidden">
            {agents ? (
              <GameCanvas agents={agents} onSelect={handleSelect} selectedId={selected} />
            ) : (
              <div className="flex items-center justify-center h-full text-zinc-600">
                <div className="animate-pulse text-lg">连接中...</div>
              </div>
            )}
          </div>

          <CommandInput agents={agents} />

          {/* 左侧收展按钮 */}
          <button
            onClick={() => setLeftOpen(v => !v)}
            className="absolute left-0 top-1/2 -translate-y-1/2 z-20 w-4 h-16 bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] rounded-r-lg flex items-center justify-center text-zinc-500 hover:text-zinc-300 transition-all duration-200 backdrop-blur-sm"
          >
            <span className="text-[10px]">{leftOpen ? '‹' : '›'}</span>
          </button>

          {/* 右侧收展按钮 */}
          {selected && (
            <button
              onClick={() => setRightOpen(v => !v)}
              className="absolute right-0 top-1/2 -translate-y-1/2 z-20 w-4 h-16 bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] rounded-l-lg flex items-center justify-center text-zinc-500 hover:text-zinc-300 transition-all duration-200 backdrop-blur-sm"
            >
              <span className="text-[10px]">{rightOpen ? '›' : '‹'}</span>
            </button>
          )}
        </div>

        {/* 右侧面板 — 同样用负 margin 滑动 */}
        {selected && (
          <div
            className="shrink-0 w-[360px] h-full transition-[margin] duration-300 ease-[cubic-bezier(0.4,0,0.2,1)]"
            style={{ marginRight: rightOpen ? 0 : -360 }}
          >
            <Sidebar
              agent={{ id: selected, ...agents?.[selected] }}
              onClose={() => { setSelected(null); setRightOpen(false) }}
              onShowDetail={setDetailAction}
            />
          </div>
        )}
      </div>

      {detailAction && <ActionDetail action={detailAction} onClose={() => setDetailAction(null)} />}
      {settingsOpen && (
        <SettingsModal
          config={studioConfig}
          onClose={() => setSettingsOpen(false)}
          onSaved={(cfg) => {
            setStudioConfig(cfg)
            if (cfg.timing) setTiming(cfg.timing)
            if (cfg.agents) setPalettes(cfg.agents)
            setSettingsOpen(false)
          }}
        />
      )}
    </div>
  )
}
