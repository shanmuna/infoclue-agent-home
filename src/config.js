// 配置文件 - 集中管理所有配置

/**
 * 自定义 Agent 配置（P3）
 * 用户可以通过修改此数组添加自定义角色
 */
export const CUSTOM_AGENTS = [
  // 示例：添加设计师角色
  // {
  //   id: 'designer',
  //   name: '设计师',
  //   emoji: '🎨',
  //   role: 'UI/UX 设计师',
  //   color: '#ff6b6b',
  //   skin: '#fdd0b5',
  //   hair: '#9b59b6',
  //   shirt: '#e74c3c',
  //   tie:与其他配置
  //   pants: '#34495e',
  //   shoes: '#2c3e50',
  //   acc: '#ff6b6b'
  // }
]

/**
 * 颜色配置
 */
export const COLORS = {
  // 气泡颜色
  bubbles: {
    cmd: { bg: '#0a0a1a', border: '#335' },
    file: { bg: '#0a1a0a', border: '#253' },
    error: { bg: '#2a0a0a', border: '#633' },
    done: { bg: '#0a2a0a', border: '#363' },
    dispatch: { bg: '#1a0a2a', border: '#436' },
    think: { bg: '#1a1a2a', border: '#334' },
    web: { bg: '#0a1a2a', border: '#245' },
    tool: { bg: '#1a1a0a', border: '#443' },
    // 动作气泡
    coffee: { bg: '#4a2a2a', border: '#853' },  // 咖啡色
    meeting: { bg: '#2a3a4a', border: '#358' }, // 会议蓝
    writing: { bg: '#3a3a2a', border: '#774' }, // 写字黄
  },

  // 家具颜色
  furniture: {
    desk: '#4a4570',
    deskDark: '#3a3555',
    server: '#1a1a2e',
    sofa: '#6a4a80',
    sofaBack: '#5a3a70',
    sofaArm: '#4a2a60',
    plant: ['#27ae60', '#2ecc71', '#1e8449'],
    whiteboard: '#f5f5f5',
    whiteboardDark: '#ddd',
    meetingTable: '#4a4060',
    meetingTableDark: '#3a3050',
  },

  // 区域颜色
  zones: {
    work: 'rgba(59,130,246,0.04)',
    devops: 'rgba(249,115,22,0.04)',
    rest: 'rgba(168,85,247,0.04)',
    meeting: 'rgba(234,179,8,0.04)',
    entrance: 'rgba(255,255,255,0.02)',
  },
}

/**
 * 时间配置
 */
export const TIMING = {
  // 气泡动画
  bubbleFadeIn: 20,      // 淡入帧数
  bubbleFadeOut: 30,     // 淡出帧数
  bubbleDuration: 200,    // 气泡持续时间（帧）

  // Agent 动作
  walkSpeed: 1.5,        // 步行速度（像素/帧）
  frameRate: 10,         // 动画帧率（帧/秒）
  walkFrameCycle: 4,      // 步行动画周期

  // 交互时间
  idleToCoffee: 600,     // 空闲多久去喝咖啡（帧）
  drinkDuration: 300,     // 喝咖啡持续时间（帧）
  sofaDuration: 480,      // 在沙发休息时间（帧）
  standDuration: 180,     // 站立持续时间（帧）

  // 脚步声
  footstepInterval: 15,   // 脚步声间隔（帧）

  // Dispatch 连线
  dispatchDuration: 180,  // Dispatch 连线持续时间（帧）
}

/**
 * 地图配置
 */
export const MAP_CONFIG = {
  TILE: 24,               // 每格像素
  MAP_W: 40,              // 地图宽度（格子数）
  MAP_H: 28,              // 地图高度（格子数）
}

/**
 * 动画配置
 */
export const ANIMATION = {
  // 缩放
  minScale: 0.5,          // 最小缩放
  maxScale: 2.0,          // 最大缩放
  zoomIntensity: 0.001,   // 滚轮缩放灵敏度

  // 日夜循环
  dayStartHour: 6,        // 白天开始时间
  dayEndHour: 18,         // 白天结束时间
  dayNightTransition: 5000, // 日夜过渡时间（毫秒）

  // 动画帧
  drinkAnimationFrames: 60, // 喝咖啡动画帧数
  writeAnimationFrames: 90,  // 白板写字动画帧数
  meetingAnimationFrames: 120, // 开会动画帧数

  // 点击波纹
  rippleDuration: 30,     // 波纹持续时间（帧）
  rippleMaxRadius: 40,    // 波纹最大半径

  // 加载动画
  loadingDuration: 1000,  // 加载动画持续时间（毫秒）
}

/**
 * 音效配置
 */
export const AUDIO = {
  enabled: true,          // 是否启用音效
  volume: 0.5,            // 默认音量（0-1）

  // 音效文件路径（相对路径）
  sounds: {
    keyboard: '/sounds/keyboard.mp3',
    footstep: '/sounds/footstep.mp3',
    coffee: '/sounds/coffee.mp3',
    success: '/sounds/success.mp3',
    error: '/sounds/error.mp3',
  },
}

/**
 * 性能配置
 */
export const PERFORMANCE = {
  // 渲染
  targetFPS: 60,          // 目标帧率
  enableOptimizations: true, // 启用性能优化

  // 寻路
  maxSearchNodes: 2000,   // A* 最大搜索节点数
  pathfindingTimeout: 100, // 寻路超时（毫秒）

  // 缓存
  enableCaching: true,    // 启用缓存
  cacheSize: 100,         // 缓存大小

  // 代码分割
  lazyLoadSprites: true,  // 懒加载 sprites
  lazyLoadSound: true,    // 懒加载 sound
}

/**
 * 开发配置
 */
export const DEV = {
  debug: false,           // 调试模式
  showFPS: false,         // 显示 FPS
  showGrid: false,        // 显示网格
  logPathfinding: false,  // 记录寻路日志
}

/**
 * 工具函数：合并自定义 Agent 配置
 */
export function mergeCustomAgents(defaultAgents, customAgents) {
  const merged = { ...defaultAgents }
  for (const custom of customAgents) {
    merged[custom.id] = custom
  }
  return merged
}

/**
 * 工具函数：获取当前是否为白天
 */
export function isDaytime(config = TIMING) {
  const date = new Date()
  const hour = date.getHours()
  return hour >= config.dayStartHour && hour < config.dayEndHour
}

/**
 * 工具函数：颜色插值（用于日夜过渡）
 */
export function lerpColor(color1, color2, t) {
  // 将 hex 转换为 rgb
  const hex2rgb = (hex) => {
    if (hex.startsWith('rgba')) return hex // 如果已经是 rgba，直接返回
    const r = parseInt(hex.slice(1, 3), 16)
    const g = parseInt(hex.slice(3, 5), 16)
    const b = parseInt(hex.slice(5, 7), 16)
    return [r, g, b]
  }

  const rgb2hex = (r, g, b) => {
    return `#${Math.round(r).toString(16).padStart(2, '0')}${Math.round(g).toString(16).padStart(2, '0')}${Math.round(b).toString(16).padStart(2, '0')}`
  }

  const [r1, g1, b1] = hex2rgb(color1)
  const [r2, g2, b2] = hex2rgb(color2)

  const r = r1 + (r2 - r1) * t
  const g = g1 + (g2 - g1) * t
  const b = b1 + (b2 - b1) * t

  return rgb2hex(r, g, b)
}
