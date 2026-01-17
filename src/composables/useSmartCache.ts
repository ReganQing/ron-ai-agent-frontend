/**
 * 智能缓存的 Composable
 *
 * @description
 * 提供响应式的缓存访问和管理功能
 * 自动处理 TTL 过期，支持一键清理
 *
 * @features
 * - 响应式缓存命中率监控
 * - 自动过期清理（每分钟）
 * - 一键清理所有缓存
 * - 缓存状态摘要
 *
 * @example
 * ```typescript
 * import { useSmartCache } from '@/composables'
 *
 * const {
 *   cacheStats,
 *   hasCache,
 *   getCachedData,
 *   setCachedData,
 *   clearCache,
 *   clearOldCache,
 *   generateReport,
 * } = useSmartCache()
 *
 * // 设置缓存
 * setCachedData('api:user:123', { name: 'Alice' })
 *
 * // 获取缓存
 * const user = getCachedData<{ name: string }>('api:user:123')
 *
 * // 检查缓存
 * if (hasCache('api:user:123')) {
 *   console.log('缓存命中！')
 * }
 * ```
 */

import { ref, computed, onUnmounted } from 'vue'
import { getSmartCache } from '@/utils'

export const useSmartCache = (ttl: number = 5 * 60 * 1000) => {
  const smartCache = getSmartCache()

  // 响应式缓存统计
  const cacheStats = computed(() => smartCache.getStats())

  // 命中率
  const hitRate = computed(() => cacheStats.hitRate)

  // 是否有缓存
  const hasCache = computed(() => cacheStats.size > 0)

  // 缓存大小（KB）
  const cacheSize = computed(() => (cacheStats.totalSize / 1024).toFixed(2))

  /**
   * 设置缓存
   */
  const setCachedData = <T>(key: string, data: T, ttl?: number): boolean => {
    return smartCache.set(key, data, ttl)
  }

  /**
   * 获取缓存
   */
  const getCachedData = <T>(key: string): T | null => {
    return smartCache.get<T>(key)
  }

  /**
   * 检查缓存是否存在
   */
  const hasCache = (key: string): boolean => {
    return smartCache.has(key)
  }

  /**
   * 删除缓存
   */
  const removeCache = (key: string): boolean => {
    return smartCache.delete(key)
  }

  /**
   * 清理过期缓存
   */
  const clearOldCache = (): { cleaned: number } => {
    return smartCache.cleanup()
  }

  /**
   * 清空所有缓存
   */
  const clearCache = (): void => {
    smartCache.clear()
  }

  /**
   * 生成缓存报告
   */
  const generateReport = (): string => {
    return smartCache.generateReport()
  }

  // 定期清理过期缓存（每分钟）
  let cleanupInterval: ReturnType<typeof setInterval> | null = null

  onMounted(() => {
    // 每分钟清理过期缓存
    cleanupInterval = setInterval(() => {
      clearOldCache()
    }, 60000)
  })

  onUnmounted(() => {
    if (cleanupInterval) {
      clearInterval(cleanupInterval)
    }
  })

  return {
    cacheStats,
    hitRate,
    hasCache,
    setCachedData,
    getCachedData,
    hasCache,
    removeCache,
    clearOldCache,
    clearCache,
    generateReport,
  }
}

/**
 * 默认导出
 */
export default useSmartCache
