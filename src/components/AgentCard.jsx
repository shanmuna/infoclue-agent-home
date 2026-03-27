import { motion, AnimatePresence } from 'framer-motion'
import { Terminal, FileText, Globe, AlertCircle, CheckCircle, Send, MessageSquare, Wrench } from 'lucide-react'
import { getAgentStatus } from '../agentStatus.js'

const TYPE_CONFIG = {
  cmd:      { icon: Terminal,      bg: 'bg-blue-500/10',   border: 'border-blue-500/20',   text: 'text-blue-300',   label: '命令' },
  file:     { icon: FileText,      bg: 'bg-emerald-500/10',border: 'border-emerald-500/20',text: 'text-emerald-300',label: '文件' },
  web:      { icon: Globe,         bg: 'bg-cyan-500/10',   border: 'border-cyan-500/20',   text: 'text-cyan-300',   label: '网络' },
  error:    { icon: AlertCircle,   bg: 'bg-red-500/10',    border: 'border-red-500/20',    text: 'text-red-300',    label: '错误' },
  done:     { icon: CheckCircle,   bg: 'bg-green-500/10',  border: 'border-green-500/20',  text: 'text-green-300',  label: '完成' },
  dispatch: { icon: Send,          bg: 'bg-purple-500/10', border: 'border-purple-500/20', text: 'text-purple-300', label: '派发' },
  think:    { icon: MessageSquare, bg: 'bg-zinc-500/10',   border: 'border-zinc-500/20',   text: 'text-zinc-400',   label: '思考' },
  tool:     { icon: Wrench,        bg: 'bg-orange-500/10', border: 'border-orange-500/20', text: 'text-orange-300', label: '工具' },
}

const STATUS_MAP = {
  working: { label: '工作中', color: 'blue' },
  done:    { label: '已完成', color: 'green' },
  idle:    { label: '空闲',   color: 'zinc' },
  error:   { label: '出错',   color: 'red' },
}

const STATUS_COLORS = {
  blue:   { dot: 'bg-blue-400',   ring: 'ring-blue-400/20',   badge: 'bg-blue-500/10 text-blue-300 border-blue-500/20' },
  green:  { dot: 'bg-emerald-400',ring: 'ring-emerald-400/20',badge: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20' },
  red:    { dot: 'bg-red-400',    ring: 'ring-red-400/20',    badge: 'bg-red-500/10 text-red-300 border-red-500/20' },
  yellow: { dot: 'bg-yellow-400', ring: 'ring-yellow-400/20', badge: 'bg-yellow-500/10 text-yellow-300 border-yellow-500/20' },
  zinc:   { dot: 'bg-zinc-600',   ring: 'ring-zinc-600/20',   badge: 'bg-zinc-500/10 text-zinc-500 border-zinc-500/20' },
}

export default function AgentCard({ id, info, isSelected, onClick }) {
  const { actions } = info
  const state = getAgentStatus(info)
  const status = STATUS_MAP[state] || STATUS_MAP.idle
  const sc = STATUS_COLORS[status.color]
  const latest = actions.slice(-3).reverse()
  const isActive = state === 'working' || state === 'error'

  return (
    <motion.div
      layout
      onClick={onClick}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className={`relative rounded-2xl border backdrop-blur-sm cursor-pointer transition-colors duration-300 ${
        isSelected ? 'border-white/20 bg-white/[0.06]' : 'border-white/[0.06] bg-white/[0.02] hover:bg-white/[0.04] hover:border-white/10'
      }`}
    >
      {/* 顶部光效 */}
      {isActive && (
        <div className="absolute inset-x-0 top-0 h-px" style={{ background: `linear-gradient(90deg, transparent, ${info.color}40, transparent)` }} />
      )}

      <div className="p-5">
        {/* 头部 */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            {/* 头像 */}
            <div className="relative">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl ${isActive ? '' : 'grayscale opacity-50'}`}
                   style={{ background: `${info.color}15`, border: `1px solid ${info.color}30` }}>
                {info.emoji}
              </div>
              {/* 状态点 */}
              <div className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full ${sc.dot} ring-2 ring-[#0a0b10] ${isActive ? 'animate-pulse' : ''}`} />
            </div>
            <div>
              <div className="font-semibold text-sm text-zinc-200">{info.name}</div>
              <div className="text-xs text-zinc-600">{info.role}</div>
            </div>
          </div>
          <span className={`text-[10px] px-2 py-0.5 rounded-full border ${sc.badge}`}>{status.label}</span>
        </div>

        {/* 最近操作 */}
        <div className="space-y-2 min-h-[80px]">
          <AnimatePresence mode="popLayout">
            {latest.length === 0 ? (
              <div className="text-xs text-zinc-700 text-center py-4">暂无活动</div>
            ) : latest.map((action, i) => {
              const cfg = TYPE_CONFIG[action.type] || TYPE_CONFIG.tool
              const Icon = cfg.icon
              return (
                <motion.div
                  key={action.ts + i}
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: i === 0 ? 1 : 0.5, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  className={`flex items-start gap-2 px-2.5 py-1.5 rounded-lg ${cfg.bg} border ${cfg.border}`}
                >
                  <Icon size={12} className={`${cfg.text} mt-0.5 shrink-0`} />
                  <span className={`text-[11px] ${cfg.text} leading-tight line-clamp-2`}>{action.text}</span>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>

        {/* 底部统计 */}
        <div className="mt-3 pt-3 border-t border-white/5 flex items-center justify-between text-[10px] text-zinc-600">
          <span>{actions.length} 条记录</span>
          {actions.length > 0 && (
            <span>{new Date(actions[actions.length-1].ts).toLocaleTimeString('zh-CN',{hour12:false,hour:'2-digit',minute:'2-digit'})}</span>
          )}
        </div>
      </div>
    </motion.div>
  )
}
