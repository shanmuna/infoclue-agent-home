# OpenClaw Studio — AI Agent 虚拟办公室

## 项目愿景

将多个 AI Agent 的协作过程可视化为一个 **2D 像素风虚拟办公室**。每个 Agent 是办公室里的一个"员工"，拥有独立的外观、工位和行为。所有行为 **完全由真实的 JSONL 会话日志驱动**，而非随机模拟。

用户打开浏览器就像透过窗户看到一间真实的办公室：有人在工位上敲代码，有人起身走到同事旁边交代任务，有人完成工作后去休息区喝咖啡，有人遇到 bug 焦虑地站起来……

---

## 数据源

### JSONL 会话日志

路径：`/home/ubuntu/.openclaw/agents/{agentId}/sessions/*.jsonl`

每行是一个 JSON 对象，关键结构：

```jsonc
{
  "type": "message",
  "timestamp": "2026-03-26T10:30:00.000Z",
  "message": {
    "role": "assistant" | "toolResult",
    "stopReason": "stop" | "tool_use",
    "content": [
      { "type": "toolCall", "name": "exec", "arguments": { "command": "npm run build" } },
      { "type": "toolCall", "name": "write", "arguments": { "path": "/home/ubuntu/projects/app/src/index.ts" } },
      { "type": "toolCall", "name": "sessions_spawn", "arguments": { "agentId": "frontend", "task": "实现登录页面" } },
      { "type": "text", "text": "我来分析一下这个问题..." }
    ],
    "details": { "exitCode": 0 }  // toolResult 时存在
  }
}
```

### 动作类型提取规则

| toolCall.name | 动作类型 | 含义 |
|---|---|---|
| `exec` | `cmd` | 执行终端命令 |
| `write` | `file` | 写入文件 |
| `read` | `file` | 读取文件 |
| `edit` | `file` | 编辑文件 |
| `sessions_spawn` | `dispatch` | 派发任务给其他 Agent（含 `target` 字段） |
| `browser` / `web_fetch` | `web` | 网络请求 |
| `process` | `tool` | 进程操作 |
| 其他 toolCall | `tool` | 通用工具调用 |
| `text`（>10字符） | `think` | Agent 在思考/输出文字 |
| `stopReason=stop` 且无 toolCall | `done` | 任务完成 |
| `toolResult` + `exitCode≠0` | `error` | 命令执行失败 |
| `toolResult` + 匹配 build success | `build_ok` | 构建成功 |

---

## Agent 角色定义

| ID | 名称 | 角色 | 外观特征 | 主题色 |
|---|---|---|---|---|
| `supervisor` | 小龙 🐉 | 项目经理 | 深蓝西装、红领带、眼镜 | 紫色 `#a855f7` |
| `frontend` | 前端 🎨 | 前端开发 | 红色贝雷帽、蓝色上衣、围巾 | 蓝色 `#3b82f6` |
| `backend` | 后端 🔧 | 后端开发 | 绿色格子衫、耳机 | 绿色 `#22c55e` |
| `devops` | 运维 🚀 | DevOps | 橙色工装、黄色安全帽、反光条 | 橙色 `#f97316` |
| `tester` | 测试 🧪 | QA 测试 | 白大褂、绿色护目镜、胸牌 | 黄色 `#eab308` |

---

## 办公室地图

```
┌──────────────────────────────────────────────────┐
│                    墙壁 + 窗户（星空）                │
├────────────────────────────┬──────────────────────┤
│                            │                      │
│   🖥️ 工作区                │   ☕ 休息区            │
│                            │                      │
│  [前端工位]  [小龙工位]  [后端工位] │  [咖啡机]            │
│     🎨          🐉          🔧   │                      │
│                            │  [沙发]               │
│                            │                      │
├──────────────────┬─────────┼──────────────────────┤
│                  │         │                      │
│  🔧 运维测试区    │ 📋 会议室 │   🚪 入口             │
│                  │         │                      │
│ [服务器] [运维工位] [测试工位] │ [白板]  │                      │
│          🚀       🧪   │ [会议桌] │                      │
│                  │         │                      │
└──────────────────┴─────────┴──────────────────────┘
```

### 区域说明

| 区域 | 位置 | 包含家具 | 用途 |
|---|---|---|---|
| 工作区 | 左上 | 3 个工位（桌+显示器+键盘+椅子） | supervisor/frontend/backend 的主要工作场所 |
| 运维测试区 | 左下 | 2 个工位 + 服务器机架（带 LED） | devops/tester 的工作场所 |
| 休息区 | 右上 | 沙发、咖啡机 | Agent 完成任务或空闲时去的地方 |
| 会议室 | 中下 | 白板、会议桌 | 任务派发时的交流场所 |
| 入口 | 右下 | 无 | 装饰用 |

### 家具清单

- 工位：L 型桌面 + 显示器（屏幕上有代码行动画）+ 键盘 + 支架
- 服务器机架：带 LED 指示灯（绿/黄/红闪烁）
- 沙发：紫色双人沙发，带靠垫
- 咖啡机：灰色机器 + 咖啡杯
- 白板：白色面板，上面有横线（模拟文字）
- 会议桌：圆角深色桌子
- 绿植：花盆 + 叶子，分布在各区域角落
- 墙壁窗户：窗框 + 夜空渐变 + 星星点缀 + 光斑投射到地板

---

## 核心机制：日志驱动行为

**这是本项目最关键的设计。Agent 的一切行为都由真实日志数据决定，不存在随机行为。**

### 行为状态机

```
                    ┌─────────────┐
                    │   sitting   │ ← 在工位坐着（工作/打字动画）
                    │  (at desk)  │
                    └──────┬──────┘
                           │
              ┌────────────┼────────────┐
              ▼            ▼            ▼
    ┌─────────────┐ ┌───────────┐ ┌──────────┐
    │   walking   │ │ standing  │ │ drinking │
    │ (移动中)     │ │ (站立)    │ │ (喝咖啡)  │
    └──────┬──────┘ └─────┬─────┘ └────┬─────┘
           │              │            │
           └──────────────┴────────────┘
                          │
                    回到 sitting
```

### 日志动作 → 行为映射

| 日志动作类型 | Agent 行为 | 位置 | 动画 |
|---|---|---|---|
| `cmd` (exec) | 坐在工位打字 | 自己工位 | 打字动画（手臂快速移动） |
| `file` (read/write/edit) | 坐在工位打字 | 自己工位 | 打字动画 |
| `tool` (其他工具) | 坐在工位操作 | 自己工位 | 打字动画 |
| `web` (browser/fetch) | 坐在工位浏览 | 自己工位 | 打字动画 |
| `think` (文字输出) | 坐在工位思考 | 自己工位 | 思考动画（缓慢摇头）+ 头顶 `...` |
| `dispatch` (sessions_spawn) | **走到目标 Agent 工位旁** | 目标工位旁 | 走路动画 → 站立 |
| `done` (任务完成) | **走到休息区** | 沙发/咖啡机旁 | 走路动画 → 站立/庆祝 |
| `error` (命令失败) | 站起来 | 原地 | 错误动画（身体闪红） |
| 长时间无新动作 (>10s) | **走到咖啡机** | 休息区 | 走路 → 喝咖啡动画 |
| 喝完咖啡 (5s后) | **走回工位** | 自己工位 | 走路 → 坐下 |
| 在别人工位旁站够 (3s) | **走回工位** | 自己工位 | 走路 → 坐下 |
| 在沙发休息够 (8s) | **走回工位** | 自己工位 | 走路 → 坐下 |

### 关键规则

1. **工作类动作到达时**：如果 Agent 不在工位，立即开始走回工位；如果已在工位，切换到坐姿打字
2. **dispatch 动作**：supervisor 派发任务时，supervisor 会走到目标 Agent 的工位旁边站着，模拟"面对面交代任务"
3. **done 动作**：任务完成后 Agent 走到休息区，表示"下班休息"
4. **error 动作**：Agent 在原地站起来，播放错误动画，表示"遇到问题了"
5. **空闲行为**：只有在持续没有新日志时才触发，且行为确定（去咖啡机→回工位），不是随机游走

---

## 消息气泡系统

每当有新的日志动作到达，Agent 头顶弹出对应的消息气泡。

### 气泡样式

| 动作类型 | 气泡样式 | 示例 |
|---|---|---|
| `cmd` | 黑底蓝字，终端风格，前缀 `$` | `$ npm run build` |
| `file` | 深绿底绿字 | `写入 app/src/index.ts` |
| `web` | 深蓝底青字 | `抓取 https://api.example.com` |
| `error` | 深红底红字 + 抖动动画 | `命令失败 (exit 1)` |
| `done` | 深绿底绿字 | `任务完成: 登录页面已实现` |
| `dispatch` | 深紫底紫字 | `派发任务 → frontend` |
| `think` | 深灰底灰字 | `我来分析一下这个问题...` |

### 气泡行为

- 新气泡弹出时有 `scale(0.7) → scale(1)` 的弹性动画
- 气泡持续 3 秒后淡出消失
- 淡入 0.3s，淡出 0.5s
- 同时最多显示 1 个气泡（新的替换旧的）
- 气泡跟随 Agent 移动

---

## 角色动画

### 像素风格

- 每个角色 16×24 像素，渲染时 2x 缩放
- 使用 Canvas `fillRect` 逐像素绘制，`shape-rendering: crispEdges`
- 每个角色有独立的调色板（皮肤、头发、衣服、裤子、鞋子、配饰）

### 动画帧

| 状态 | 帧数 | 描述 |
|---|---|---|
| `idle` | 1帧 | 静止站立，轻微上下浮动 (CSS ease-in-out 3s) |
| `walking` | 3帧 | 腿部交替、手臂摆动，10tick/帧 |
| `sitting` | 2帧 | 坐姿，手臂前伸做打字动作 |
| `thinking` | 1帧 | 站立/坐姿，缓慢左右摇头 |
| `error` | 1帧 | 站立，身体闪红 (brightness + hue-rotate) |
| `done` | 1帧 | 站立，跳跃动画 (translateY -14px) |

### 朝向

- 4 方向：下(0)、左(1)、右(2)、上(3)
- 走路时根据移动方向自动切换
- 影响眼睛位置和身体细节的绘制

---

## 技术架构

```
┌─────────────────────────────────────────────┐
│                  浏览器                       │
│                                             │
│  ┌─────────┐  ┌──────────┐  ┌───────────┐  │
│  │ TopBar  │  │GameCanvas│  │  Sidebar  │  │
│  │ (React) │  │ (Canvas) │  │  (React)  │  │
│  └─────────┘  └────┬─────┘  └───────────┘  │
│                    │                        │
│              ┌─────┴──────┐                 │
│              │  游戏循环    │                 │
│              │  60fps     │                 │
│              ├────────────┤                 │
│              │ office.js  │ 地图+家具渲染     │
│              │ sprites.js │ 角色像素画        │
│              │ agent-ai.js│ 行为状态机        │
│              └─────┬──────┘                 │
│                    │ SSE / fetch            │
└────────────────────┼────────────────────────┘
                     │
┌────────────────────┼────────────────────────┐
│              API Server (Node.js)           │
│                    │                        │
│  ┌─────────────────┴──────────────────┐     │
│  │  GET /api/agents                   │     │
│  │  GET /api/stream (SSE)             │     │
│  │                                    │     │
│  │  读取 JSONL → extractAction → JSON │     │
│  └─────────────────┬──────────────────┘     │
│                    │                        │
└────────────────────┼────────────────────────┘
                     │ fs.readFile
                     ▼
    /home/ubuntu/.openclaw/agents/
    ├── supervisor/sessions/*.jsonl
    ├── frontend/sessions/*.jsonl
    ├── backend/sessions/*.jsonl
    ├── devops/sessions/*.jsonl
    └── tester/sessions/*.jsonl
```

### 技术栈

| 层 | 技术 | 用途 |
|---|---|---|
| 前端框架 | React 19 + Vite 8 | 组件化 UI |
| 样式 | Tailwind CSS 4 | 顶栏、侧边栏等 UI 元素 |
| 渲染引擎 | HTML Canvas 2D | 办公室场景、角色、动画 |
| 动画 | framer-motion | 侧边栏弹出等 UI 动画 |
| 图标 | lucide-react | 操作类型图标 |
| 实时通信 | Server-Sent Events (SSE) | 服务端推送日志更新 |
| 后端 | Node.js (原生 http) | API + SSE 服务 |

### 数据流

1. API Server 每 5 秒读取各 Agent 最近 3 个 session 的 JSONL 文件
2. 解析每行 JSON，通过 `extractAction()` 提取动作（类型、文字、时间戳、目标）
3. 通过 SSE 推送给前端
4. 前端 `GameCanvas` 组件在游戏循环中调用 `updateAgent()` 更新每个 Agent 的行为状态
5. `updateAgent()` 对比新旧 action 数量，检测到新动作时触发对应行为
6. Canvas 每帧绘制：地图 → 家具 → 角色（按 Y 排序）→ 气泡 → 名字

---

## 交互功能

| 操作 | 效果 |
|---|---|
| 鼠标拖拽画布 | 平移视角 |
| 点击角色 | 右侧弹出详情面板（操作时间线 + 统计） |
| 详情面板 | 显示该 Agent 全部操作历史，按时间倒序，每条带图标+颜色 |
| 顶栏 | 实时显示：活跃 Agent 数、总操作数、错误数、当前时间 |

---

## 文件结构

```
agent-ui-new/
├── index.html              # 入口 HTML
├── vite.config.js          # Vite 配置（含 API 代理）
├── package.json
├── server/
│   └── api.mjs             # API 服务（读取 JSONL + SSE 推送）
└── src/
    ├── main.jsx            # React 入口
    ├── index.css            # Tailwind 导入
    ├── App.jsx             # 主组件（SSE 连接 + 布局）
    ├── office.js           # 地图定义 + 家具绘制（Canvas）
    ├── sprites.js          # 角色像素画绘制（Canvas）
    ├── agent-ai.js         # 行为状态机（日志驱动）
    └── components/
        ├── GameCanvas.jsx  # Canvas 游戏循环组件
        ├── TopBar.jsx      # 顶部状态栏
        └── Sidebar.jsx     # 右侧详情面板
```

---

## 启动方式

```bash
cd /home/ubuntu/projects/agent-ui-new

# 安装依赖
npm install

# 开发模式（同时启动 API + Vite）
npm run dev

# 分别启动
node server/api.mjs    # API: http://localhost:3089
npx vite               # 前端: http://localhost:5173
```

---

## 后续迭代方向

| 优先级 | 功能 | 描述 |
|---|---|---|
| P1 | A* 寻路 | Agent 走路时绕开家具，不穿墙 |
| P1 | Agent 间连线 | dispatch 时画一条从 A 到 B 的虚线箭头动画 |
| P2 | 日夜切换 | 根据真实时间切换窗外风景（白天蓝天/晚上星空）和室内光照 |
| P2 | 音效 | 键盘敲击声、脚步声、咖啡机声（可关闭） |
| P2 | 缩放 | 鼠标滚轮缩放视角 |
| P3 | 更多动画 | 喝咖啡举杯、白板上写字、开会围坐 |
| P3 | 生产部署 | `vite build` + 静态文件服务，单端口部署 |
| P3 | 自定义角色 | 配置文件定义新 Agent 的外观和工位位置 |
