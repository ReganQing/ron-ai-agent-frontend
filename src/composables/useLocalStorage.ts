/**
 * LocalStorage 管理的 Composable
 *
 * @description
 * 提供响应式的 LocalStorage 访问和管理功能
 * 自动检测配额使用情况，提供警告和清理功能
 *
 * @features
 * - 响应式的配额监控
 * - 自动清理警告
 * - 一键清理功能
 * - 存储状态摘要
 *
 * @example
 * ```typescript
 * import { useLocalStorage } from '@/composables'
 *
 * const {
 *   usagePercentage,
 *   needsWarning,
 *   storageSummary,
 *   cleanupOldData,
 *   clearAll,
 *   addItem,
 *   getItem,
 *   removeItem,
 * } = useLocalStorage()
 * ```
 */

import { computed, onMounted, onUnmounted } from 'vue'
import { getStorageManager } from '@/utils'

export const useLocalStorage = () => {
  const storageManager = getStorageManager()

  // 响应式配额使用率
  const usagePercentage = computed(() => storageManager.getUsagePercentage())

  // 是否需要警告
  const needsWarning = computed(() => storageManager.shouldWarnUser())

  // 存储状态摘要
  const storageSummary = computed(() => storageManager.getStorageSummary())

  /**
   * 添加数据
   */
  const addItem = <T>(key: string, data: T): boolean => {
    return storageManager.setItem(key, data)
  }

  /**
   * 获取数据
   */
  const getItem = <T>(key: string): T | null => {
    return storageManager.getItem<T>(key)
  }

  /**
   * 删除数据
   */
  const removeItem = (key: string): boolean => {
    return storageManager.removeItem(key)
  }

  /**
   * 清理旧数据
   */
  const cleanupOldData = (minItems = 5): { cleanedItems: number } => {
    return storageManager.cleanupOldData(minItems)
  }

  /**
   * 清理所有数据
   */
  const clearAll = (): void => {
    storageManager.clearAll()
  }

  /**
   * 生成存储报告
   */
  const generateReport = (): string => {
    return storageManager.generateReport()
  }

  // 在组件挂载时检查存储状态
  onMounted(() => {
    if (needsWarning.value) {
      console.warn('LocalStorage 使用率超过 90%，建议清理旧数据')
    }
  })

  return {
    usagePercentage,
    needsWarning,
    storageSummary,
    addItem,
    getItem,
    removeItem,
    cleanupOldData,
    clearAll,
    generateReport,
  }
}

/**
 * 默认导出
 */
export default useLocalStorage
