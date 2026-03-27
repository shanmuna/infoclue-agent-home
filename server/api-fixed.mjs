import { createServer } from 'http'
import { readFileSync, readdirSync, statSync, existsSync, writeFileSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import { exec } from 'child_process'
import { homedir } from 'os'

// ===== 加载配置 =====
const __dirname = dirname(fileURLToPath(import.meta.url))
const configPath = join(__dirname, '..', 'studio.config.json')
const CONFIG = JSON.parse(readFileSync(configPath, 'utf-8'))

const { port: PORT, host: HOST, agentsDir: _agentsDir, openclawBin: OPENCLAW_BIN, sseInterval: SSE_INTERVAL } = CONFIG.server
const AGENTS_DIR = _agentsDir.startsWith('~') ? join(homedir(), _agentsDir.slice(1)) : _agentsDir
const STATIC_DIR = join(__dirname, '..', 'dist')

// 从配置中提取 agent 元信息（不含 palette，palette 只给前端用）
const AGENTS = Object.fromEntries(
  Object.entries(CONFIG.agents).map(([id, a]) => [id, { name: a.name, emoji: a.emoji, role: a.role, color: a.color }])
)

function shortPath(p) { return (p||'').replace(homedir(), '~').replace(/\/projects\//g, '/') }

function extractAction(entry) {
  if (entry.type !== 'message') return null
  const msg = entry.message
  if (!msg) return null
  const ts = entry.timestamp || ''
  if (msg.role === 'assistant' && Array.isArray(msg.content)) {
    const out = []
    for (const part of msg.content) {
      if (part.type === 'toolCall') {
        const name = part.name, args = part.arguments || {}
        if (name === 'sessions_spawn') out.push({ ts, type:'dispatch', text:`派发任务 → ${args.agentId||'?'}`, target:args.agentId })
        else if (name === 'exec') out.push({ ts, type:'cmd', text:(args.command||'').split('\n')[0].slice(0,80) })
        else if (name === 'write') out.push({ ts, type:'file', text:`写入 ${shortPath(args.path)}` })
        else if (name === 'read') out.push({ ts, type:'file', text:`读取 ${shortPath(args.path)}` })
        else if (name === 'edit') out.push({ ts, type:'file', text:`编辑 ${shortPath(args.path||args.file)}` })
        else if (name === 'browser' || name === 'web_fetch') out.push({ ts, type:'web', text:`抓取 ${(args.url||'').slice(0,50)}` })
        else out.push({ ts, type:'tool', text:name })
      } else if (part.type === 'text' && part.text?.trim().length > 10) {
        out.push({ ts, type:'think', text:part.text.trim().replace(/\n+/g,' ').slice(0,120) })
      }
    }
    if (msg.stopReason === 'stop' && !msg.content.some(p => p.type === 'toolCall')) {
      const txt = msg.content.filter(p => p.type === 'text' && p.text?.trim()).map(p => p.text.trim()).join(' ').slice(0,120)
      if (txt.length > 10) out.push({ ts, type:'done', text:txt })
    }
    return out.length ? out : null
  }
  if (msg.role === 'toolResult') {
    const d = msg.details || {}
    if (d.exitCode !== undefined && d.exitCode !== 0)
      return [{ ts, type:'error', text:`命令失败 (exit ${d.exitCode})` }]
  }
  return null
}

function getAgentActions(agentId, limit = 200) {
  const dir = join(AGENTS_DIR, agentId, 'sessions')
  let files
  try { files = readdirSync(dir).filter(f => f.endsWith('.jsonl') && !f.includes('.deleted') && !f.includes('.reset')) } catch { return [] }
  files.sort((a,b) => { try { return statSync(join(dir,b)).mtimeMs - statSync(join(dir,a)).mtimeMs } catch { return 0 } })
  const actions = []
  for (const f of files.slice(0,3)) {
    try {
      for (const line of readFileSync(join(dir,f),'utf-8').split('\n').filter(Boolean)) {
        try { const a = extractAction(JSON.parse(line)); if (a) actions.push(...a) } catch {}
      }
    } catch {}
  }
  return actions.sort((a, b) => new Date(a.ts) - new Date(b.ts)).slice(-limit)
}

const sseClients = new Set()

const MIME_TYPES = {
  '.html': 'text/html', '.css': 'text/css', '.js': 'application/javascript',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
}
function getMimeType(fp) { return MIME_TYPES[fp.slice(fp.lastIndexOf('.'))] || 'application/octet-stream' }

function buildAgentsPayload() {
  const result = {}
  for (const [id, info] of Object.entries(AGENTS))
    result[id] = { ...info, actions: getAgentActions(id) }
  return result
}

createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return }

  if (req.url === '/api/config' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type':'application/json' })
    res.end(JSON.stringify({ timing: CONFIG.timing, agents: CONFIG.agents }))
  } else if (req.url === '/api/config' && req.method === 'POST') {
    let body = ''
    req.on('data', c => body += c)
    req.on('end', () => {
      try {
        const patch = JSON.parse(body)
        if (patch.timing) Object.assign(CONFIG.timing, patch.timing)
        if (patch.agents) {
          CONFIG.agents = patch.agents
          // 同步更新 AGENTS 元信息
          for (const [id, a] of Object.entries(CONFIG.agents)) {
            AGENTS[id] = { name: a.name, emoji: a.emoji, role: a.role, color: a.color }
          }
          for (const id of Object.keys(AGENTS)) {
            if (!CONFIG.agents[id]) delete AGENTS[id]
          }
        }
        writeFileSync(configPath, JSON.stringify(CONFIG, null, 2))
        res.writeHead(200, { 'Content-Type':'application/json' })
        res.end('{"ok":true}')
      } catch(e) { res.writeHead(400); res.end(`{"error":"${e.message}"}`) }
    })
  } else if (req.url === '/api/agents') {
    res.writeHead(200, { 'Content-Type':'application/json' })
    res.end(JSON.stringify(buildAgentsPayload()))
  } else if (req.url === '/api/stream') {
    res.writeHead(200, { 'Content-Type':'text/event-stream', 'Cache-Control':'no-cache', Connection:'keep-alive' })
    sseClients.add(res)
    req.on('close', () => sseClients.delete(res))
    res.write(`data: ${JSON.stringify(buildAgentsPayload())}\n\n`)
  } else if (req.url === '/api/chat' && req.method === 'POST') {
    let body = ''
    req.on('data', c => body += c)
    req.on('end', () => {
      try {
        const { message, agent } = JSON.parse(body)
        if (!message?.trim()) { res.writeHead(400); res.end('{"error":"empty message"}'); return }
        const agentId = AGENTS[agent] ? agent : 'supervisor'
        const escaped = message.replace(/'/g, "'\\''")
        const child = exec(`${OPENCLAW_BIN} agent --agent ${agentId} -m '${escaped}'`, { timeout: 120000 })
        child.on('error', e => console.error('[chat] error:', e.message))
        child.on('exit', code => console.log('[chat] exit:', code))
        res.writeHead(200, { 'Content-Type': 'application/json' })
        res.end('{"ok":true}')
      } catch(e) { res.writeHead(400); res.end('{"error":"invalid json"}') }
    })
  } else {
    const filepath = join(STATIC_DIR, req.url === '/' ? 'index.html' : req.url)
    if (existsSync(filepath)) {
      res.writeHead(200, { 'Content-Type': getMimeType(filepath) })
      res.end(readFileSync(filepath))
    } else {
      const indexPath = join(STATIC_DIR, 'index.html')
      if (existsSync(indexPath)) {
        res.writeHead(200, { 'Content-Type': 'text/html' })
        res.end(readFileSync(indexPath))
      } else { res.writeHead(404); res.end('Not Found') }
    }
  }
}).listen(PORT, HOST, () => console.log(`OpenClaw Studio API: http://${HOST}:${PORT}`))

setInterval(() => {
  if (!sseClients.size) return
  const data = `data: ${JSON.stringify(buildAgentsPayload())}\n\n`
  for (const client of sseClients) {
    try { client.write(data) } catch { sseClients.delete(client) }
  }
}, SSE_INTERVAL)
