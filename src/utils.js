/**
 * 工具函数模块
 */

/**
 * 绘制圆角矩形
 * @param {CanvasRenderingContext2D} ctx - Canvas 上下文
 * @param {number} x - x 坐标
 * @param {number} y - y 坐标
 * @param {number} w - 宽度
 * @param {number} h - 高度
 * @param {number} r - 圆角半径
 */
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.fill()
}

/**
 * 防抖函数
 * @param {Function} func - 要防抖的函数
 * @param {number} delay - 延迟时间（毫秒）
 * @returns {Function} 防抖后的函数
 */
export function debounce(func, delay) {
  let timeoutId
  return function (...args) {
    clearTimeout(timeoutId)
    timeoutId = setTimeout(() => func.apply(this, args), delay)
  }
}

/**
 * 节流函数
 * @param {Function} func - 要节流的函数
 * @param {number} delay - 延迟时间（毫秒）
 * @returns {Function} 节流后的函数
 */
export function throttle(func, delay) {
  let lastCall = 0
  let timeoutId
  return function (...args) {
    const now = Date.now()
    if (now - last >= delay) {
      func.apply(this, args)
      lastCall = now
    } else {
      clearTimeout(timeoutId)
      timeoutId = setTimeout(() => {
        func.apply(this, args)
        lastCall = Date.now()
      }, delay - (now - lastCall))
    }
  }
}

/**
 * 线性插值
 * @param {number} a - 起始值
 * @param {number} b - 结束值
 * @param {number} t - 进度（0-1）
 * @returns {number} 插值结果
 */
export function lerp(a, b, t) {
  return a + (b - a) * t
}

/**
 * 颜色插值（用于渐变效果）
 * @param {string} color1 - 起始颜色（hex 或 rgba）
 * @param {string} color2 - 结束颜色（hex 或 rgba）
 * @param {number} t - 进度（0-1）
 * @returns {string} 插值后的颜色
 */
export function lerpColor(color1, color2, t) {
  // 如果是 rgba，直接返回（简化处理）
  if (color1.startsWith('rgba') || color2.startsWith('rgba')) {
    return t < 0.5 ? color1 : color2
  }

  // 将 hex 转换为 rgb
  const hex2rgb = (hex) => {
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

  const r = lerp(r1, r2, t)
  const g = lerp(g1, g2, t)
  const b = lerp(b1, b2, t)

  return rgb2hex(r, g, b)
}

/**
 * 限制数值范围
 * @param {number} value - 值
 * @param {number} min - 最小值
 * @param {number} max - 最大值
 * @returns {number} 限制后的值
 */
export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max)
}

/**
 * 计算两点距离
 * @param {number} x1 - 点1 x 坐标
 * @param {number} y1 - 点1 y 坐标
 * @param {number} x2 - 点2 x 坐标
 * @param {number} y2 - 点2 y 坐标
 * @returns {number} 距离
 */
export function distance(x1, y1, x2, y2) {
  const dx = x2 - x1
  const dy = y2 - y1
  return Math.sqrt(dx * dx + dy * dy)
}

/**
 * 计算两点角度
 * @param {number} x1 - 点1 x 坐标
 * @param {number} y1 - 点1 y 坐标
 * @param {number} x2 - 点2 x 坐标
 * @param {number} y2 - 点2 y 坐标
 * @returns {number} 角度（弧度）
 */
export function angle(x1, y1, x2, y2) {
  return Math.atan2(y2 - y1, x2 - x1)
}

/**
 * 缓动函数
 * @param {string} type - 缓动类型
 * @param {number} t - 进度（0-1）
 * @returns {number} 缓动后的值
 */
export function ease(type, t) {
  switch (type) {
    case 'linear': {
      const c = clamp(t, 0, 1)
      return c
    }
    case 'easeIn': {
      const c = clamp(t, 0, 1)
      return c * c
    }
    case 'easeOut': {
      const c = clamp(t, 0, 1)
      return c * (2 - c)
    }
    case 'easeInOut': {
      const c = clamp(t, 0, 1)
      return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2
    }
    case 'easeInCubic': {
      const c = clamp(t, 0, 1)
      return c * c * c
    }
    case 'easeOutCubic': {
      const c = clamp(t, 0, 1)
      return 1 - Math.pow(1 - c, 3)
    }
    case 'easeInOutCubic': {
      const c = clamp(t, 0, 1)
      return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2
    }
    case 'bounce': {
      let b = clamp(t, 0, 1)
      if (b < 1 / 2.75) {
        return 7.5625 * b * b
      } else if (b < 2 / 2.75) {
        b -= 1.5 / 2.75
        return 7.5625 * b * b + 0.75
      } else if (b < 2.5 / 2.75) {
        b -= 2.25 / 2.75
        return 7.5625 * b * b + 0.9375
      } else {
        b -= 2.625 / 2.75
        return 7.5625 * b * b + 0.984375
      }
    }
    default: {
      const c = clamp(t, 0, 1)
      return c
    }
  }
}

/**
 * 格式化时间
 * @param {number} ms - 毫秒
 * @returns {string} 格式化后的时间
 */
export function formatTime(ms) {
  const seconds = Math.floor(ms / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)

  if (hours > 0) {
    return `${hours}h ${minutes % 60}m`
  } else if (minutes > 0) {
    return `${minutes}m ${seconds % 60}s`
  } else {
    return `${seconds}s`
  }
}

/**
 * 生成随机 ID
 * @param {number} length - ID 长度
 * @returns {string} 随机 ID
 */
export function generateId(length = 8) {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
  let result = ''
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result
}

/**
 * 深度克隆对象
 * @param {any} obj - 要克隆的对象
 * @returns {any} 克隆后的对象
 */
export function deepClone(obj) {
  if (obj === null || typeof obj !== 'object') {
    return obj
  }

  if (obj instanceof Date) {
    return new Date(obj.getTime())
  }

  if (obj instanceof Array) {
    return obj.map(item => deepClone(item))
  }

  const cloned = {}
  for (const key in obj) {
    if (obj.hasOwnProperty(key)) {
      cloned[key] = deepClone(obj[key])
    }
  }
  return cloned
}
