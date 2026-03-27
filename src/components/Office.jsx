import AgentCard from './AgentCard'

const POSITIONS = {
  supervisor: { col: 'col-start-2', row: 'row-start-1' },
  frontend:   { col: 'col-start-1', row: 'row-start-2' },
  backend:    { col: 'col-start-3', row: 'row-start-2' },
  devops:     { col: 'col-start-1', row: 'row-start-3' },
  tester:     { col: 'col-start-3', row: 'row-start-3' },
}

export default function Office({ agents, onSelect, selected }) {
  return (
    <div className="h-full relative p-6 overflow-auto">
      {/* 背景网格 */}
      <div className="absolute inset-0 opacity-[0.03]" style={{
        backgroundImage: 'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)',
        backgroundSize: '40px 40px'
      }} />

      {/* 区域标签 */}
      <div className="relative z-10 mb-4 flex items-center gap-3">
        <div className="px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400 text-xs">🖥️ 工作区</div>
        <div className="h-px flex-1 bg-white/5" />
      </div>

      {/* Agent 网格 */}
      <div className="relative z-10 grid grid-cols-3 grid-rows-3 gap-6 max-w-5xl mx-auto">
        {Object.entries(agents).map(([id, info]) => {
          const pos = POSITIONS[id]
          return (
            <div key={id} className={`${pos.col} ${pos.row}`}>
              <AgentCard id={id} info={info} isSelected={selected === id} onClick={() => onSelect(selected === id ? null : id)} />
            </div>
          )
        })}

        {/* 中间装饰 - 连接线 */}
        <div className="col-start-2 row-start-2 flex items-center justify-center">
          <div className="w-20 h-20 rounded-full border border-white/5 flex items-center justify-center">
            <div className="w-10 h-10 rounded-full border border-white/5 flex items-center justify-center text-zinc-600 text-xs">
              HUB
            </div>
          </div>
        </div>

        {/* 底部中间 - 休息区 */}
        <div className="col-start-2 row-start-3 flex items-center justify-center">
          <div className="px-4 py-2 rounded-lg bg-white/[0.02] border border-white/5 text-zinc-600 text-xs flex items-center gap-2">
            ☕ 休息区 · 🪴 · 📊
          </div>
        </div>
      </div>
    </div>
  )
}
