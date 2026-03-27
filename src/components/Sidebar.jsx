import { useState } from 'react'
import { X, Terminal, FileText, Globe, AlertCircle, CheckCircle, Send, MessageSquare, Wrench } from 'lucide-react'
import { stripMd } from '../stripMd.js'

const ICONS = {
  cmd: Terminal, file: FileText, web: Globe, error: AlertCircle,
  done: CheckCircle, dispatch: Send, think: MessageSquare, tool: Wrench,
}
const COLORS = {
  cmd: 'text-blue-400', file: 'text-emerald-400', web: 'text-cyan-400', error: 'text-red-400',
  done: 'text-green-400', dispatch: 'text-purple-400', think: 'text-zinc-500', tool: 'text-orange-400',
}

const FILTERS = [
  { key: null, label: '总操作', color: 'text-blue-400', border: 'border-blue-500/30', count: a => a.length },
  { key: 'error', label: '错误', color: 'text-red-400', border: 'border-red-500/30', count: a => a.filter(x => x.type === 'error').length },
  { key: 'done', label: '完成', color: 'text-green-400', border: 'border-green-500/30', count: a => a.filter(x => x.type === 'done').length },
]

export default function Sidebar({ agent, onClose, onShowDetail }) {
  const [filter, setFilter] = useState(null)
  if (!agent) return null

  const filtered = filter ? agent.actions.filter(a => a.type === filter) : agent.actions

  return (
    <div className="w-[360px] h-full bg-[#0d0e14]/95 backdrop-blur-md border-l border-white/5 flex flex-col">
      <div className="p-5 border-b border-white/5 shrink-0">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl"
                 style={{ background: `${agent.color}15`, border: `1px solid ${agent.color}30` }}>
              {agent.emoji}
            </div>
            <div>
              <div className="font-semibold text-sm">{agent.name}</div>
              <div className="text-xs text-zinc-600">{agent.role} · {agent.id}</div>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/5 text-zinc-600 hover:text-zinc-400 transition-colors">
            <X size={16} />
          </button>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {FILTERS.map(f => (
            <div
              key={f.label}
              onClick={() => setFilter(filter === f.key ? null : f.key)}
              className={`rounded-lg p-2 text-center border cursor-pointer transition-all ${
                filter === f.key ? `bg-white/[0.06] ${f.border}` : 'bg-white/[0.02] border-white/5 hover:bg-white/[0.04]'
              }`}
            >
              <div className={`text-lg font-semibold ${f.color}`}>{f.count(agent.actions)}</div>
              <div className="text-[10px] text-zinc-600">{f.label}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs text-zinc-600 font-medium">
            {filter ? `${FILTERS.find(f => f.key === filter)?.label} (${filtered.length})` : '操作时间线'}
          </span>
          {filter && (
            <button onClick={() => setFilter(null)} className="text-[10px] text-zinc-500 hover:text-zinc-300">清除筛选</button>
          )}
        </div>
        <div className="space-y-1">
          {filtered.slice().reverse().map((action, i) => {
            const Icon = ICONS[action.type] || Wrench
            const color = COLORS[action.type] || 'text-zinc-500'
            const ts = action.ts ? new Date(action.ts).toLocaleTimeString('zh-CN', { hour12: false }) : ''
            return (
              <div key={i} className="flex items-start gap-2 py-1.5 px-2 rounded-lg hover:bg-white/[0.02] group cursor-pointer"
                   onClick={() => onShowDetail?.({ ...action, name: agent.name, emoji: agent.emoji })}>
                <Icon size={13} className={`${color} mt-0.5 shrink-0`} />
                <div className="flex-1 min-w-0">
                  <div className="text-[11px] text-zinc-400 leading-tight break-all">{stripMd(action.text)}</div>
                </div>
                <span className="text-[10px] text-zinc-700 shrink-0 font-mono opacity-0 group-hover:opacity-100 transition-opacity">{ts}</span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
