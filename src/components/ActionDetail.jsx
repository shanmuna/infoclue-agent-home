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
const LABELS = {
  cmd: '执行命令', file: '文件操作', web: '浏览网页', error: '错误',
  done: '任务完成', dispatch: '派发任务', think: '思考', tool: '使用工具',
}

export default function ActionDetail({ action, onClose }) {
  if (!action) return null
  const Icon = ICONS[action.type] || Wrench
  const color = COLORS[action.type] || 'text-zinc-500'
  const ts = action.ts ? new Date(action.ts).toLocaleString('zh-CN', { hour12: false }) : ''

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" />
      <div
        className="relative w-[480px] max-h-[70vh] bg-[#12131a] border border-white/10 rounded-2xl shadow-2xl overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* 头部 */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/5">
          <div className="flex items-center gap-3">
            {action.emoji && <span className="text-lg">{action.emoji}</span>}
            <Icon size={18} className={color} />
            <div>
              <div className="text-sm font-semibold text-zinc-200">
                {LABELS[action.type] || action.type}
              </div>
              {action.name && <div className="text-[11px] text-zinc-500">{action.name}</div>}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[11px] text-zinc-600 font-mono">{ts}</span>
            <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/5 text-zinc-600 hover:text-zinc-300 transition-colors">
              <X size={16} />
            </button>
          </div>
        </div>

        {/* 内容 */}
        <div className="p-5 overflow-y-auto max-h-[50vh]">
          <pre className="text-[12px] text-zinc-300 leading-relaxed whitespace-pre-wrap break-all font-sans">
            {stripMd(action.text) || '无详细内容'}
          </pre>
        </div>
      </div>
    </div>
  )
}
