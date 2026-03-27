import { useState, useRef, useEffect } from 'react'
import { Send, Sparkles, Terminal, Loader2, ChevronDown, ChevronUp, Check } from 'lucide-react'

export default function CommandInput({ agents }) {
  const [text, setText] = useState('')
  const [focused, setFocused] = useState(false)
  const [sending, setSending] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)
  const [messages, setMessages] = useState([])
  const [targetAgent, setTargetAgent] = useState('supervisor')
  const [pickerOpen, setPickerOpen] = useState(false)
  const inputRef = useRef(null)
  const scrollRef = useRef(null)

  const agentList = agents ? Object.entries(agents) : []
  const current = agents?.[targetAgent]

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight
  }, [messages, chatOpen])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!text.trim() || sending) return
    const msg = text.trim()
    setText('')
    const entry = { text: msg, agent: targetAgent, emoji: current?.emoji, ts: new Date().toISOString(), status: 'sending' }
    setMessages(prev => [...prev, entry])
    setChatOpen(true)
    setSending(true)
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: msg, agent: targetAgent }),
      })
      entry.status = res.ok ? 'sent' : 'error'
    } catch {
      entry.status = 'error'
    } finally {
      setSending(false)
      setMessages(prev => [...prev])
    }
  }

  return (
    <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 w-full max-w-2xl px-6 pointer-events-none">
      {messages.length > 0 && (
        <div className="pointer-events-auto mb-2 rounded-2xl bg-[#12131a]/85 backdrop-blur-xl border border-white/[0.06] shadow-[0_2px_16px_rgba(0,0,0,0.3)] overflow-hidden">
          <button
            onClick={() => setChatOpen(v => !v)}
            className="w-full flex items-center justify-between px-4 py-2 text-xs text-zinc-500 hover:text-zinc-300 transition-colors"
          >
            <span>已发送指令 ({messages.length})</span>
            {chatOpen ? <ChevronDown size={13} /> : <ChevronUp size={13} />}
          </button>
          {chatOpen && (
            <div ref={scrollRef} className="max-h-48 overflow-y-auto px-4 pb-3 space-y-1.5">
              {messages.map((m, i) => (
                <div key={i} className="flex items-center gap-2 justify-end">
                  <div className="max-w-[85%] rounded-xl px-3 py-2 text-xs leading-relaxed bg-purple-500/15 text-purple-200">
                    <div className="text-[10px] text-purple-300/50 mb-0.5">→ {m.emoji || '🤖'} {agents?.[m.agent]?.name || m.agent}</div>
                    <div>{m.text}</div>
                    <div className="text-[10px] text-purple-300/40 text-right mt-1 font-mono">
                      {new Date(m.ts).toLocaleTimeString('zh-CN', { hour12: false })}
                    </div>
                  </div>
                  <div className="shrink-0 w-4 h-4">
                    {m.status === 'sending'
                      ? <Loader2 size={12} className="text-purple-400 animate-spin" />
                      : m.status === 'sent'
                        ? <Check size={12} className="text-green-400" />
                        : <span className="text-red-400 text-[10px]">!</span>
                    }
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className={`
          pointer-events-auto
          flex items-center gap-3 rounded-2xl px-4 py-3
          bg-[#12131a]/80 backdrop-blur-xl
          border transition-all duration-300
          shadow-[0_2px_16px_rgba(0,0,0,0.3)]
          ${focused
            ? 'border-purple-500/40 shadow-[0_4px_32px_rgba(168,85,247,0.2)]'
            : 'border-white/[0.08] hover:border-white/[0.12] shadow-[0_2px_16px_rgba(168,85,247,0.04)]'}
        `}
      >
        {/* Agent 选择器 */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setPickerOpen(v => !v)}
            className="shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-sm hover:bg-white/5 transition-colors"
            title={current?.name || targetAgent}
          >
            {current?.emoji || '🤖'}
          </button>
          {pickerOpen && (
            <div className="absolute bottom-9 left-0 bg-[#12131a] border border-white/10 rounded-lg shadow-xl overflow-hidden z-50">
              {agentList.map(([id, a]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => { setTargetAgent(id); setPickerOpen(false) }}
                  className={`w-full flex items-center gap-2 px-3 py-1.5 text-xs whitespace-nowrap hover:bg-white/5 transition-colors ${id === targetAgent ? 'bg-white/5 text-white' : 'text-zinc-400'}`}
                >
                  <span>{a.emoji}</span>
                  <span>{a.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        <input
          ref={inputRef}
          value={text}
          onChange={e => setText(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={`给${current?.name || 'Agent'}下达指令...`}
          className="flex-1 bg-transparent text-sm text-zinc-200 placeholder-zinc-500 outline-none"
        />
        {text.trim() && (
          <span className="text-[10px] text-zinc-600 font-mono shrink-0 mr-1">⏎</span>
        )}
        <button
          type="submit"
          disabled={!text.trim() || sending}
          className={`shrink-0 w-7 h-7 rounded-lg flex items-center justify-center transition-all duration-200 ${
            sending
              ? 'text-purple-400 animate-spin'
              : text.trim()
                ? 'bg-purple-500/20 text-purple-400 hover:bg-purple-500/30 hover:scale-105'
                : 'text-zinc-700'
          }`}
        >
          {sending ? <Loader2 size={13} /> : <Send size={13} />}
        </button>
      </form>
    </div>
  )
}
