import { useState } from 'react'
import { X, Plus, Trash2, Save } from 'lucide-react'

export default function SettingsModal({ config, onClose, onSaved }) {
  const [timing, setTiming] = useState({ ...config?.timing })
  const [agents, setAgents] = useState(JSON.parse(JSON.stringify(config?.agents || {})))
  const [saving, setSaving] = useState(false)
  const [newId, setNewId] = useState('')

  const updateAgent = (id, field, value) => {
    setAgents(prev => ({ ...prev, [id]: { ...prev[id], [field]: value } }))
  }
  const updatePalette = (id, field, value) => {
    setAgents(prev => ({ ...prev, [id]: { ...prev[id], palette: { ...prev[id].palette, [field]: value } } }))
  }
  const removeAgent = (id) => {
    setAgents(prev => { const n = { ...prev }; delete n[id]; return n })
  }
  const addAgent = () => {
    const id = newId.trim().toLowerCase()
    if (!id || agents[id]) return
    setAgents(prev => ({ ...prev, [id]: { name: id, emoji: '🤖', role: 'Agent', color: '#888888', palette: { skin: '#fdd0b5', hair: '#888', shirt: '#555', tie: '#777', pants: '#444', shoes: '#333', acc: '#666' } } }))
    setNewId('')
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const res = await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ timing, agents }),
      })
      if (res.ok) onSaved?.({ timing, agents })
    } catch {}
    setSaving(false)
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" />
      <div className="relative w-[560px] max-h-[80vh] bg-[#12131a] border border-white/10 rounded-2xl shadow-2xl flex flex-col overflow-hidden" onClick={e => e.stopPropagation()}>
        {/* 头部 */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/5 shrink-0">
          <span className="text-sm font-semibold">⚙️ 设置</span>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/5 text-zinc-500 hover:text-zinc-300"><X size={16} /></button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* 时间配置 */}
          <section>
            <h3 className="text-xs font-semibold text-zinc-400 mb-3">时间配置</h3>
            <div className="grid grid-cols-3 gap-3">
              {[
                { key: 'idleMs', label: '空闲阈值(ms)' },
                { key: 'doneMs', label: '完成保持(ms)' },
                { key: 'sseReconnectMs', label: '重连间隔(ms)' },
              ].map(({ key, label }) => (
                <div key={key}>
                  <label className="text-[10px] text-zinc-500 block mb-1">{label}</label>
                  <input type="number" value={timing[key] || ''} onChange={e => setTiming(t => ({ ...t, [key]: +e.target.value }))}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-zinc-200 outline-none focus:border-purple-500/40" />
                </div>
              ))}
            </div>
          </section>

          {/* Agent 列表 */}
          <section>
            <h3 className="text-xs font-semibold text-zinc-400 mb-3">Agent 配置</h3>
            <div className="space-y-3">
              {Object.entries(agents).map(([id, a]) => (
                <div key={id} className="bg-white/[0.02] border border-white/5 rounded-xl p-3">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-lg">{a.emoji}</span>
                    <span className="text-xs font-semibold text-zinc-300">{a.name || id}</span>
                    <span className="text-[10px] text-zinc-600 font-mono flex-1">{id}</span>
                    <button onClick={() => removeAgent(id)} className="p-1 rounded hover:bg-red-500/10 text-zinc-600 hover:text-red-400"><Trash2 size={12} /></button>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { f: 'name', l: '名称' }, { f: 'emoji', l: 'Emoji' }, { f: 'role', l: '角色' }, { f: 'color', l: '主题色' },
                    ].map(({ f, l }) => (
                      <div key={f}>
                        <label className="text-[10px] text-zinc-600 block mb-0.5">{l}</label>
                        {f === 'color' ? (
                          <div className="flex items-center gap-1">
                            <input type="color" value={a[f] || '#888888'} onChange={e => updateAgent(id, f, e.target.value)} className="w-6 h-6 rounded cursor-pointer bg-transparent border-0" />
                            <span className="text-[10px] text-zinc-500 font-mono">{a[f]}</span>
                          </div>
                        ) : (
                          <input value={a[f] || ''} onChange={e => updateAgent(id, f, e.target.value)}
                            className="w-full bg-white/5 border border-white/10 rounded px-1.5 py-1 text-[11px] text-zinc-200 outline-none focus:border-purple-500/40" />
                        )}
                      </div>
                    ))}
                  </div>
                  {/* Palette */}
                  <div className="mt-2 flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] text-zinc-600">外观:</span>
                    {['skin','hair','shirt','tie','pants','shoes','acc'].map(k => {
                      const defaults = { skin:'#fdd0b5', hair:'#888888', shirt:'#555555', tie:'#777777', pants:'#444444', shoes:'#333333', acc:'#666666' }
                      const val = a.palette?.[k] || defaults[k]
                      return (
                        <div key={k} className="flex flex-col items-center gap-0.5">
                          <input type="color" value={val} onChange={e => updatePalette(id, k, e.target.value)}
                            title={k} className="w-5 h-5 rounded cursor-pointer bg-transparent border border-white/10" />
                          <span className="text-[8px] text-zinc-600">{k}</span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
            {/* 添加 */}
            <div className="flex items-center gap-2 mt-3">
              <input value={newId} onChange={e => setNewId(e.target.value)} placeholder="新 Agent ID"
                className="flex-1 bg-white/5 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-zinc-200 outline-none focus:border-purple-500/40"
                onKeyDown={e => e.key === 'Enter' && addAgent()} />
              <button onClick={addAgent} className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-purple-500/10 text-purple-400 text-xs hover:bg-purple-500/20 transition-colors">
                <Plus size={12} /> 添加
              </button>
            </div>
          </section>
        </div>

        {/* 底部 */}
        <div className="px-5 py-3 border-t border-white/5 flex justify-end shrink-0">
          <button onClick={handleSave} disabled={saving}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-purple-500/20 text-purple-300 text-xs font-medium hover:bg-purple-500/30 transition-colors disabled:opacity-50">
            <Save size={13} /> {saving ? '保存中...' : '保存配置'}
          </button>
        </div>
      </div>
    </div>
  )
}
