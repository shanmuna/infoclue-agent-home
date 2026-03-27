import { useState, useEffect } from 'react'
import AgentListItem from './AgentListItem'

export default function AgentList({ agents, selectedId, onSelect }) {
  const agentEntries = agents ? Object.entries(agents) : []

  // 每5秒 tick 一次，让时间相关的状态（done→idle）自动刷新
  const [, setTick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setTick(t => t + 1), 5000)
    return () => clearInterval(id)
  }, [])

  return (
    <div className="w-60 h-full bg-[#0d0e14]/95 backdrop-blur-md border-r border-white/5 flex flex-col">
      <div className="p-4 border-b border-white/5">
        <h2 className="text-sm font-semibold">团队成员</h2>
        <div className="text-[10px] text-zinc-600 mt-1">
          {agents ? `共 ${agentEntries.length} 位在线` : '加载中...'}
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {agentEntries.map(([id, agent]) => (
          <AgentListItem
            key={id}
            id={id}
            agent={agent}
            isSelected={selectedId === id}
            onClick={() => onSelect(id)}
          />
        ))}
      </div>
    </div>
  )
}
