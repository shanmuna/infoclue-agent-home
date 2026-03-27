import { Clock, Zap, AlertTriangle, Activity, Volume2, VolumeX, Bell, X, Settings } from 'lucide-react'
import { useState, useEffect, useRef } from 'react'
import { soundManager } from '../sound.js'
import { stripMd } from '../stripMd.js'

export default function TopBar({ stats, agents, onShowDetail, onOpenSettings }) {
  const [time, setTime] = useState(new Date())
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [audioReady, setAudioReady] = useState(false)
  const [msgOpen, setMsgOpen] = useState(false)
  const [readTs, setReadTs] = useState(() => localStorage.getItem('doneReadTs') || '')
  const panelRef = useRef(null)

  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    const checkAudio = setInterval(() => setAudioReady(soundManager.isReady()), 500)
    return () => clearInterval(checkAudio)
  }, [])

  // 点击外部关闭
  useEffect(() => {
    if (!msgOpen) return
    const handler = (e) => { if (panelRef.current && !panelRef.current.contains(e.target)) setMsgOpen(false) }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [msgOpen])

  const toggleSound = () => setSoundEnabled(soundManager.toggle())

  const handleOpenMsg = () => {
    setMsgOpen(v => {
      if (!v && doneMessages.length) {
        const ts = doneMessages[0].ts // doneMessages 按时间倒序，[0] 是最新
        setReadTs(ts)
        localStorage.setItem('doneReadTs', ts)
      }
      return !v
    })
  }

  // 提取所有 done 消息
  const doneMessages = []
  if (agents) {
    for (const [id, agent] of Object.entries(agents)) {
      for (const a of agent.actions || []) {
        if (a.type === 'done') doneMessages.push({ id, name: agent.name, emoji: agent.emoji, text: a.text, ts: a.ts })
      }
    }
    doneMessages.sort((a, b) => new Date(b.ts) - new Date(a.ts))
  }

  return (
    <div className="h-12 bg-[#0d0e14]/90 backdrop-blur-md border-b border-white/5 flex items-center px-6 gap-6 shrink-0 z-50">
      <div className="flex items-center gap-2">
        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
        <span className="font-semibold text-sm tracking-wide">🏢 Agent Home</span>
      </div>
      <div className="flex-1" />
      {!audioReady && (
        <span className="text-xs text-amber-400/80 flex items-center gap-1.5">
          <Volume2 size={13} />
          点击页面启用音效
        </span>
      )}
      {stats && (
        <div className="flex items-center gap-5 text-xs text-zinc-500">
          <span className="flex items-center gap-1.5"><Activity size={13} className="text-emerald-400" /><span className="text-zinc-300">{stats.active}</span> 活跃</span>
          <span className="flex items-center gap-1.5"><Zap size={13} className="text-blue-400" /><span className="text-zinc-300">{stats.total}</span> 操作</span>
          {stats.errors > 0 && <span className="flex items-center gap-1.5"><AlertTriangle size={13} className="text-red-400" /><span className="text-red-300">{stats.errors}</span> 错误</span>}
        </div>
      )}
      {/* 消息按钮 */}
      <div className="relative" ref={panelRef}>
        <button
          onClick={handleOpenMsg}
          className="p-1.5 hover:bg-white/5 rounded-md transition-colors relative"
          title="已完成任务"
        >
          <Bell size={15} className={msgOpen ? 'text-white' : 'text-zinc-400'} />
          {doneMessages.filter(m => m.ts > readTs).length > 0 && (
            <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 bg-green-500 rounded-full text-[8px] flex items-center justify-center text-white font-bold">
              {(() => { const n = doneMessages.filter(m => m.ts > readTs).length; return n > 9 ? '9+' : n })()}
            </span>
          )}
        </button>
        {msgOpen && (
          <div className="absolute right-0 top-10 w-80 max-h-96 bg-[#0d0e14] border border-white/10 rounded-lg shadow-2xl overflow-hidden z-50">
            <div className="flex items-center justify-between px-3 py-2 border-b border-white/5">
              <span className="text-xs font-semibold text-zinc-300">已完成任务</span>
              <button onClick={() => setMsgOpen(false)} className="text-zinc-600 hover:text-white"><X size={13} /></button>
            </div>
            <div className="overflow-y-auto max-h-80">
              {doneMessages.length === 0 ? (
                <div className="p-4 text-xs text-zinc-600 text-center">暂无完成的任务</div>
              ) : doneMessages.map((m, i) => (
                <div key={i} className="px-3 py-2 border-b border-white/5 hover:bg-white/[0.03] cursor-pointer" onClick={() => onShowDetail?.(m)}>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm">{m.emoji}</span>
                    <span className="text-xs font-medium text-zinc-300">{m.name}</span>
                    <span className="text-[10px] text-zinc-600 ml-auto font-mono">
                      {m.ts ? new Date(m.ts).toLocaleTimeString('zh-CN', { hour12: false }) : ''}
                    </span>
                  </div>
                  <div className="text-[11px] text-zinc-500 leading-tight break-all">{stripMd(m.text)?.slice(0, 80) || '任务完成'}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      <button
        onClick={toggleSound}
        className="p-1.5 hover:bg-white/5 rounded-md transition-colors"
        title={soundEnabled ? '关闭音效' : '开启音效'}
      >
        {soundEnabled ? <Volume2 size={15} className="text-zinc-400" /> : <VolumeX size={15} className="text-zinc-600" />}
      </button>
      <button onClick={onOpenSettings} className="p-1.5 hover:bg-white/5 rounded-md transition-colors" title="设置">
        <Settings size={15} className="text-zinc-400" />
      </button>
      <div className="flex items-center gap-1.5 text-xs text-zinc-500">
        <Clock size={13} />
        <span className="font-mono text-zinc-400">{time.toLocaleTimeString('zh-CN', { hour12: false })}</span>
      </div>
    </div>
  )
}
