// 音效系统
export class SoundManager {
  constructor() {
    this.enabled = true
    this.sounds = {}
    this.audioCtx = null
    this.initialized = false
    this.init()
  }

  init() {
    // 使用 Web Audio API 生成音效，避免外部文件依赖
    this.audioCtx = null
  }

  // 尝试初始化 AudioContext（由用户交互触发）
  async initializeAudioContext() {
    if (this.initialized) return true
    try {
      if (!this.audioCtx) {
        this.audioCtx = new (window.AudioContext || window.webkitAudioContext)()
      }
      if (this.audioCtx.state === 'suspended') {
        await this.audioCtx.resume()
      }
      this.initialized = true
      return true
    } catch (e) {
      console.warn('AudioContext 初始化失败:', e)
      return false
    }
  }

  ensure() {
    if(!this.initialized) {
      this.initializeAudioContext()
    }
    if (!this.audioCtx) {
      this.audioCtx = new (window.AudioContext || window.webkitAudioContext)()
    }
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume()
    }
  }

  isReady() {
    return this.initialized
  }

  toggle() {
    this.enabled = !this.enabled
    return this.enabled
  }

  // 键盘声
  playKeyboard() {
    if (!this.enabled) return
    try {
      this.ensure()
      const ctx = this.audioCtx
      const oscillator = ctx.createOscillator()
      const gainNode = ctx.createGain()

      oscillator.type = 'square'
      oscillator.frequency.value = 800 + Math.random() * 200
      gainNode.gain.setValueAtTime(0.05, ctx.currentTime)
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05)

      oscillator.connect(gainNode)
      gainNode.connect(ctx.destination)

      oscillator.start(ctx.currentTime)
      oscillator.stop(ctx.currentTime + 0.05)
    } catch (e) {
      // 静默失败
    }
  }

  // 脚步声
  playFootstep() {
    if (!this.enabled) return
    try {
      this.ensure()
      const ctx = this.audioCtx
      const oscillator = ctx.createOscillator()
      const gainNode = ctx.createGain()

      oscillator.type = 'triangle'
      oscillator.frequency.value = 100 + Math.random() * 50
      gainNode.gain.setValueAtTime(0.1, ctx.currentTime)
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1)

      oscillator.connect(gainNode)
      gainNode.connect(ctx.destination)

      oscillator.start(ctx.currentTime)
      oscillator.stop(ctx.currentTime + 0.1)
    } catch (e) {
      // 静默失败
    }
  }

  // 咖啡机声
  playCoffee() {
    if (!this.enabled) return
    try {
      this.ensure()
      const ctx = this.audioCtx

      // 模拟咕嘟声
      const oscillator = ctx.createOscillator()
      const gainNode = ctx.createGain()

      oscillator.type = 'sine'
      oscillator.frequency.setValueAtTime(200, ctx.currentTime)
      oscillator.frequency.linearRampToValueAtTime(150, ctx.currentTime + 0.5)
      gainNode.gain.setValueAtTime(0.1, ctx.currentTime)
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5)

      oscillator.connect(gainNode)
      gainNode.connect(ctx.destination)

      oscillator.start(ctx.currentTime)
      oscillator.stop(ctx.currentTime + 0.5)
    } catch (e) {
      // 静默失败
    }
  }

  // 成功音效
  playSuccess() {
    if (!this.enabled) return
    try {
      this.ensure()
      const ctx = this.audioCtx
      const oscillator = ctx.createOscillator()
      const gainNode = ctx.createGain()

      oscillator.type = 'sine'
      oscillator.frequency.setValueAtTime(523.25, ctx.currentTime) // C5
      oscillator.frequency.setValueAtTime(659.25, ctx.currentTime + 0.1) // E5
      oscillator.frequency.setValueAtTime(783.99, ctx.currentTime + 0.2) // G5

      gainNode.gain.setValueAtTime(0.15, ctx.currentTime)
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4)

      oscillator.connect(gainNode)
      gainNode.connect(ctx.destination)

      oscillator.start(ctx.currentTime)
      oscillator.stop(ctx.currentTime + 0.4)
    } catch (e) {
      // 静默失败
    }
  }

  // 错误音效
  playError() {
    if (!this.enabled) return
    try {
      this.ensure()
      const ctx = this.audioCtx
      const oscillator = ctx.createOscillator()
      const gainNode = ctx.createGain()

      oscillator.type = 'sawtooth'
      oscillator.frequency.setValueAtTime(200, ctx.currentTime)
      oscillator.frequency.linearRampToValueAtTime(100, ctx.currentTime + 0.3)

      gainNode.gain.setValueAtTime(0.1, ctx.currentTime)
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3)

      oscillator.connect(gainNode)
      gainNode.connect(ctx.destination)

      oscillator.start(ctx.currentTime)
      oscillator.stop(ctx.currentTime + 0.3)
    } catch (e) {
      // 静默失败
    }
  }
}

// 单例
export const soundManager = new SoundManager()
