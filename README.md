# 🏢 Agent Home

**By [Infoclue](https://github.com/infoclue)** — AI Agent 虚拟办公室，[OpenClaw](https://github.com/infoclue/openclaw) 多 Agent 协作可视化。

将多个 AI Agent 的协作过程可视化为 2.5D 等距像素风办公室。每个 Agent 是办公室里的一个"员工"，拥有独立外观和行为。所有行为由 OpenClaw 的 JSONL 会话日志驱动，而非随机模拟。

![Tech Stack](https://img.shields.io/badge/React_19-blue) ![Tech Stack](https://img.shields.io/badge/Vite_8-purple) ![Tech Stack](https://img.shields.io/badge/Tailwind_4-cyan) ![Tech Stack](https://img.shields.io/badge/Canvas_2D_Isometric-green)

![alt text](images/60f58c04f0589df007aeac91b1330a93.png)

![alt text](images/image.png)

## 功能

- 🎮 **2.5D 等距办公室** — Canvas 等距投影渲染，L 型墙壁带窗户，服务器机柜、沙发、茶几等立体家具
- 🤖 **实时 Agent 状态** — SSE 推送（自动重连），agent 工作时站在服务器前，完成后走向休息区
- 💬 **操作气泡** — 实时显示 agent 正在做什么：执行命令、读写文件、浏览网页、思考…
- 📋 **左侧团队列表** — 所有 agent 状态一览，与 Canvas 视图实时同步
- 📊 **右侧详情面板** — 点击 agent 查看操作时间线，支持按类型过滤（总操作/错误/完成）
- 🔔 **完成通知** — 右上角未读消息提醒，已读状态 localStorage 持久化
- 💬 **指令输入** — 底部输入框可选择目标 agent 下达任务
- 🔊 **音效系统** — 键盘声、脚步声、成功/错误提示音
- 🔗 **任务派发连线** — agent 间派发任务时显示紫色连线动画
- ⚙️ **在线配置** — 右上角设置按钮，直接在页面编辑 agent、时间参数、角色外观
- 📋 **操作详情弹窗** — 点击通知或时间线条目查看完整内容

## 状态流转

```
working（工作中）──→ done（已完成，保持30秒）──→ idle（空闲，走向休息区）
    ↑                                                    │
    └────────────────── 收到新任务 ←──────────────────────┘
```

所有组件（左侧列表、Canvas、详情面板、顶栏统计）共用 `agentStatus.js` 统一判断，状态始终同步。

## 配置

所有可配置项集中在 `studio.config.json`：

```jsonc
{
  "server": {
    "port": 3089,              // API 服务端口
    "host": "0.0.0.0",        // 监听地址
    "agentsDir": "~/.openclaw/agents",  // JSONL 日志目录
    "openclawBin": "openclaw",          // CLI 路径
    "sseInterval": 5000        // SSE 推送间隔（毫秒）
  },
  "timing": {
    "idleMs": 60000,           // 无动作多久视为空闲
    "doneMs": 30000,           // 完成后保持多久再变空闲
    "sseReconnectMs": 10000    // SSE 断线重连间隔
  },
  "agents": {
    "supervisor": {
      "name": "小龙", "emoji": "🐉", "role": "Supervisor", "color": "#a855f7",
      "palette": { "skin": "#fdd0b5", "hair": "#222", "shirt": "#2c2c54", ... }
    }
    // 添加/删除/修改 agent 只需编辑此处，或通过页面设置按钮在线修改
  }
}
```

修改配置后重启 server 即可生效，前端会自动从 `/api/config` 拉取最新配置。

## 快速开始

```bash
# 安装依赖
npm install

# 开发模式（前端 + API 服务）
npm run dev

# 仅构建前端
npm run build

# 生产部署（API + 静态文件）
node server/api-fixed.mjs
```

## Docker 部署

```bash
docker compose up -d
```

服务启动在 `http://localhost:5175`。

## 项目结构

```
├── studio.config.json       # 集中配置文件（agent、时间、服务器）
├── server/
│   └── api-fixed.mjs        # API 服务：JSONL 日志解析，SSE 推送，配置读写，聊天接口
├── src/
│   ├── App.jsx               # 主布局，SSE 连接（自动重连），配置加载，全局状态
│   ├── agentStatus.js        # 统一状态判断（single source of truth）
│   ├── agent-ai.js           # Agent AI：工位分配、区域切换、气泡逻辑
│   ├── office.js             # 2.5D 等距办公室：动态布局、墙壁、家具绘制
│   ├── sprites.js            # 像素角色绘制（可配置调色板）
│   ├── sound.js              # 音效管理
│   ├── config.js             # 前端配置常量
│   └── components/
│       ├── GameCanvas.jsx    # Canvas 游戏循环（等距投影）
│       ├── AgentList.jsx     # 左侧 agent 列表
│       ├── AgentListItem.jsx # 列表项（状态图标 + 最近操作）
│       ├── Sidebar.jsx       # 右侧详情面板（时间线 + 过滤）
│       ├── TopBar.jsx        # 顶栏（统计、通知、音效、设置）
│       ├── CommandInput.jsx  # 底部指令输入（可选目标 agent）
│       ├── ActionDetail.jsx  # 操作详情弹窗
│       └── SettingsModal.jsx # 在线配置编辑器
├── Dockerfile
└── docker-compose.yml
```

## API 接口

| 接口 | 方法 | 说明 |
|------|------|------|
| `/api/config` | GET | 获取前端配置（timing + agents） |
| `/api/config` | POST | 保存配置到 studio.config.json |
| `/api/agents` | GET | 获取所有 agent 及其操作列表 |
| `/api/stream` | GET | SSE 实时推送 agent 数据 |
| `/api/chat` | POST | 向指定 agent 发送指令 |

## 数据源

读取 `{agentsDir}/{agentId}/sessions/*.jsonl`，从中提取操作：

| 动作类型 | 来源 | 显示 |
|---------|------|------|
| `cmd` | `exec` 工具调用 | 执行命令 |
| `file` | `read`/`write`/`edit` | 读取/写入/编辑文件 |
| `web` | `browser`/`web_fetch` | 浏览网页 |
| `think` | assistant 文本输出 | 思考中 |
| `dispatch` | `sessions_spawn` | 派发任务 |
| `tool` | 其他工具调用 | 使用工具 |
| `done` | assistant 最终回复 | 任务完成 |
| `error` | 非零退出码 | 错误 |

## 技术栈

- **前端**：React 19 + Vite 8 + Tailwind CSS 4 + Canvas 2D（等距投影）
- **动画**：Framer Motion（卡片）、requestAnimationFrame（Canvas）
- **图标**：Lucide React
- **后端**：Node.js HTTP server，SSE 实时推送
- **部署**：Docker + docker-compose
