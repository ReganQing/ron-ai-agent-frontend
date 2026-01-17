/**
 * 智能缓存机制
 *
 * @description
 * 基于 TTL (Time To Live) 的智能缓存系统
 * 减少重复请求，提升响应速度
 * 自动过期清理，支持手动清除
 *
 * @features
 * - TTL: 5 分钟（可配置）
 * - 缓存 key 基于请求参数生成
 * - 自动过期清理
 * - 支持手动清除
 * - 缓存命中率统计
 *
 * @example
 * ```typescript
 * import { smartCache } from '@/utils'
 *
 * // 设置缓存
 * smartCache.set('user:123', { name: 'Alice' }, { ttl: 300 })
 *
 * // 获取缓存
 * const data = smartCache.get('user:123')
 *
 * // 检查缓存
 * const exists = smartCache.has('user:123')
 *
 * // 手动清除
 * smartCache.delete('user:123')
 *
 * // 获取缓存统计
 * const stats = smartCache.getStats()
 * ```
 */

/**
 * 缓存项接口
 */
interface CacheItem<T> {
  data: T
  timestamp: number
  ttl: number // 存活时间（毫秒）
  hits: number // 命中次数
  size: number // 字节数
}

/**
 * 缓存统计接口
 */
interface CacheStats {
  size: number // 当前缓存项数量
  totalSize: number // 总字节数
  hits: number // 总命中次数
  misses: number // 总未命中次数
  hitRate: number // 命中率 (0-100)
}

/**
 * TTL 默认配置
 */
const DEFAULT_TTL = 5 * 60 * 1000 // 5分钟（300秒）

/**
 * 智能缓存类
 */
class SmartCache {
  private cache: Map<string, CacheItem<any>> = new Map()
  private stats = {
    hits: 0,
    misses: 0,
  }

  /**
   * 生成缓存 key
   */
  private generateKey(...parts: (string | number | boolean)[]): string {
    return parts.map(String).join(':')
  }

  /**
   * 设置缓存
   */
  set<T>(key: string, data: T, ttl: number = DEFAULT_TTL): boolean {
    try {
      const serialized = JSON.stringify(data)
      const size = serialized.length * 2 // Unicode 字符占 2 bytes

      const cacheItem: CacheItem<T> = {
        data,
        timestamp: Date.now(),
        ttl,
        hits: 0,
        size,
      }

      this.cache.set(key, cacheItem)

      return true
    } catch (error) {
      console.error('缓存写入失败:', error)
      return false
    }
  }

  /**
   * 获取缓存
   */
  get<T>(key: string): T | null {
    const item = this.cache.get(key)

    if (!item) {
      this.stats.misses++
      return null
    }

    // 检查是否过期
    const now = Date.now()
    const isExpired = now - item.timestamp > item.ttl

    if (isExpired) {
      this.cache.delete(key)
      this.stats.misses++
      return null
    }

    // 更新命中信息
    item.hits++
    this.stats.hits++

    return item.data as T
  }

  /**
   * 检查缓存是否存在且未过期
   */
  has(key: string): boolean {
    const item = this.cache.get(key)

    if (!item) {
      return false
    }

    const now = Date.now()
    const isExpired = now - item.timestamp > item.ttl

    if (isExpired) {
      this.cache.delete(key)
      return false
    }

    return true
  }

  /**
   * 删除缓存
   */
  delete(key: string): boolean {
    const deleted = this.cache.delete(key)

    if (deleted) {
      const item = this.cache.get(key)
      if (item) {
        // 如果是手动删除，减少 hits 计数
        this.stats.hits -= item.hits
      }
    }

    return deleted
  }

  /**
   * 清理过期缓存
   */
  cleanup(): { cleaned: number } {
    let cleaned = 0
    const now = Date.now()

    for (const [key, item] of this.cache.entries()) {
      const isExpired = now - item.timestamp > item.ttl

      if (isExpired) {
        this.cache.delete(key)
        cleaned++
      }
    }

    return { cleaned }
  }

  /**
   * 清空所有缓存
   */
  clear(): void {
    this.cache.clear()
    this.stats = {
      hits: 0,
      misses: 0,
    }
  }

  /**
   * 获取缓存统计
   */
  getStats(): CacheStats {
    let totalSize = 0

    for (const item of this.cache.values()) {
      totalSize += item.size
    }

    const total = this.stats.hits + this.stats.misses
    const hitRate = total > 0 ? (this.stats.hits / total) * 100 : 0

    return {
      size: this.cache.size,
      totalSize,
      hits: this.stats.hits,
      misses: this.stats.misses,
      hitRate: Math.round(hitRate),
    }
  }

  /**
   * 获取所有缓存项（用于调试）
   */
  getAll(): Array<{ key: string; item: CacheItem<any> }> {
    return Array.from(this.cache.entries()).map(([key, item]) => ({ key, item }))
  }

  /**
   * 生成缓存报告
   */
  generateReport(): string {
    const stats = this.getStats()

    return `
缓存状态报告
==============

总缓存项: ${stats.size}
总大小: ${(stats.totalSize / 1024).toFixed(2)} KB
总命中: ${stats.hits}
总未命中: ${stats.misses}
命中率: ${stats.hitRate}%

当前缓存项:
${this.getAll().map(({ key, item }) => {
  const age = Math.round((Date.now() - item.timestamp) / 1000)
  return `  - ${key} (${age}秒前, ${item.size} 字节, ${item.hits} 次命中)`
}).join('\n')}
`
  }
}

/**
 * 全局智能缓存实例
 */
let smartCacheInstance: SmartCache | null = null

/**
 * 获取智能缓存实例
 */
export const getSmartCache = (): SmartCache => {
  if (!smartCacheInstance) {
    smartCacheInstance = new SmartCache()

    // 定期清理过期缓存
    setInterval(() => {
      smartCacheInstance?.cleanup()
    }, 60000) // 每分钟清理一次
  }

  return smartCacheInstance
}

/**
 * 导出类以便测试
 */
export { SmartCache }

/**
 * 默认导出实例
 */
export default getSmartCache

/**
 * 使用示例:
 * ```typescript
 * import { getSmartCache } from '@/utils'
 *
 * const cache = getSmartCache()
 *
 * // 设置缓存 (5分钟 TTL)
 * cache.set('api:user:123', { name: 'Alice' })
 *
 * // 获取缓存
 * const user = cache.get('api:user:123')
 *
 * // 检查缓存
 * if (cache.has('api:user:123')) {
 *   console.log('缓存命中')
 * }
 *
 * // 获取统计
 * const stats = cache.getStats()
 * console.log(`命中率: ${stats.hitRate}%`)
 *
 * // 清理过期缓存
 * cache.cleanup()
 *
 * // 清空所有缓存
 * cache.clear()
 *
 * // 生成报告
 * console.log(cache.generateReport())
 * ```
 */
