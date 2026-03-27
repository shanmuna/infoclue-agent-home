import { CheckCircle, Clock, AlertCircle } from 'lucide-react'
import { stripMd } from '../stripMd.js'
import { getAgentStatus } from '../agentStatus.js'

const STATUS_CONFIG = {
  working: { label: '工作中', color: 'text-blue-400', icon: CheckCircle },
  done:    { label: '已完成', color: 'text-green-400', icon: CheckCircle },
  idle:    { label: '空闲',   color: 'text-zinc-400', icon: Clock },
  error:   { label: '错误',   color: 'text-red-400',  icon: AlertCircle },
}

export default function AgentListItem({ id, agent, isSelected, onClick }) {
  const status = getAgentStatus(agent)
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.idle
  const StatusIcon = config.icon

  // 获取最近操作（最多2条）
  const recentActions = (agent?.actions || []).slice(-2).reverse()

  return (
    <div
      onClick={onClick}
      className={`
        relative p-3 rounded-xl cursor-pointer transition-all duration-200
        ${isSelected ? 'bg-white/5 border border-white/10' : 'bg-white/[0.02] border border-transparent hover:bg-white/[0.04] hover:border-white/5'}
      `}
    >
      {/* 头部：头像和基本信息 */}
      <div className="flex items-start gap-3">
        {/* 头像 */}
        <div
          className="w-9 h-9 rounded-lg flex items-center justify-center text-lg shrink-0"
          style={{
            background: `${agent?.color}15`,
            border: `1px solid ${agent?.color}30`
          }}
        >
          {agent?.emoji || '🤖'}
        </div>

        {/* 信息 */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-sm font-medium truncate">
              {agent?.name || 'Unknown'}
            </span>
            <StatusIcon size={10} className={config.color + ' shrink-0'} />
          </div>
          <div className="flex items-center gap-1.5">
            <span className={`text-[10px] ${config.color} font-medium`}>
              {config.label}
            </span>
            <span className="text-[10px] text-zinc-600">
              {agent?.role || 'Agent'}
            </span>
          </div>
        </div>
      </div>

      {/* 最近操作 */}
      {recentActions.length > 0 && (
        <div className="mt-2 space-y-1">
          {recentActions.slice(0, 2).map((action, idx) => (
            <div key={idx} className="text-[10px] text-zinc-500 truncate pl-0.5">
              {stripMd(action.text)?.slice(0, 24) || '...'}
            </div>
          ))}
        </div>
      )}

      {/* 选中指示器 */}
      {isSelected && (
        <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-blue-500 rounded-l-xl" />
      )}
    </div>
  )
}
