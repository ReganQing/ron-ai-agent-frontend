/**
 * LocalStorage 配额智能管理器
 *
 * @description
 * 防止 LocalStorage 配额耗尽导致数据丢失
 * 使用 LRU (Least Recently Used) 缓存策略自动清理旧数据
 *
 * @features
 * - 自动检测配额使用情况
 * - 达到 90% 配额时自动清理
 * - 保留最近活跃的对话
 * - 警告用户即将达到配额限制
 * - 支持手动清理
 *
 * @example
 * import { storageManager } from '@/utils'
 *
 * // 检查配额使用情况
 * const usage = storageManager.getUsagePercentage() // 0-100
 *
 * // 手动清理旧数据
 * storageManager.cleanupOldData()
 *
 * // 添加数据
 * storageManager.setItem('key', { data: 'value' })
 */

/**
 * StorageItem 接口
 */
interface StorageItem<T = any> {
  id: string
  data: T
  timestamp: number
  lastAccessed: number
  size: number // 字节数
}

/**
 * StorageManager 类
 */
class StorageManager {
  private readonly STORAGE_KEY = 'app_storage'
  private readonly WARNING_THRESHOLD = 90 // 90% 配额使用率警告
  private readonly CLEANUP_THRESHOLD = 85 // 85% 配额使用率触发清理
  private readonly MAX_STORAGE_SIZE = 5 * 1024 * 1024 // 假设 5MB LocalStorage 配额

  /**
   * 获取当前配额使用百分比
   */
  getUsagePercentage(): number {
    try {
      const usage = this.getApproximateUsage()
      return Math.round((usage / this.MAX_STORAGE_SIZE) * 100)
    } catch (error) {
      console.error('计算配额使用率失败:', error)
      return 0
    }
  }

  /**
   * 估算当前存储使用量
   */
  private getApproximateUsage(): number {
    let totalSize = 0

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      const value = localStorage.getItem(key)

      if (key && value) {
        // 估算: key 字节 + value 字节 + 元数据
        const keySize = key.length * 2 // Unicode 字符占 2 bytes
        const valueSize = value.length * 2
        const metadata = 10 // 每项的元数据开销

        totalSize += keySize + valueSize + metadata
      }
    }

    return totalSize
  }

  /**
   * 添加数据到存储
   */
  setItem<T>(key: string, data: T): boolean {
    try {
      const value = JSON.stringify(data)
      const storageItem: StorageItem<T> = {
        id: key,
        data,
        timestamp: Date.now(),
        lastAccessed: Date.now(),
        size: value.length * 2 // Unicode 字符占 2 bytes
      }

      localStorage.setItem(this.getStorageKey(key), JSON.stringify(storageItem))

      // 检查是否需要清理
      const usage = this.getUsagePercentage()

      if (usage >= this.CLEANUP_THRESHOLD) {
        this.cleanupOldData()
      }

      return true
    } catch (error) {
      console.error('LocalStorage 写入失败:', error)
      return false
    }
  }

  /**
   * 从存储获取数据
   */
  getItem<T>(key: string): T | null {
    try {
      const storageKey = this.getStorageKey(key)
      const storageItemStr = localStorage.getItem(storageKey)

      if (!storageItemStr) {
        return null
      }

      const storageItem: StorageItem<T> = JSON.parse(storageItemStr)

      // 更新访问时间
      storageItem.lastAccessed = Date.now()
      localStorage.setItem(storageKey, JSON.stringify(storageItem))

      return storageItem.data as T
    } catch (error) {
      console.error('LocalStorage 读取失败:', error)
      return null
    }
  }

  /**
   * 删除数据
   */
  removeItem(key: string): boolean {
    try {
      localStorage.removeItem(this.getStorageKey(key))
      return true
    } catch (error) {
      console.error('LocalStorage 删除失败:', error)
      return false
    }
  }

  /**
   * 清理旧数据 (LRU 策略)
   */
  cleanupOldData(minItems = 5): { cleanedItems: number } {
    try {
      const items: StorageItem[] = []

      // 收集所有存储项
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i)
        if (key.startsWith(this.STORAGE_KEY)) {
          const storageItemStr = localStorage.getItem(key)
          if (storageItemStr !== null) {
            items.push(JSON.parse(storageItemStr))
          }
        }
      }

      // 按 lastAccessed 时间排序（最旧的在前）
      items.sort((a, b) => a.lastAccessed - b.lastAccessed)

      // 删除最旧的 minItems 项
      const itemsToDelete = items.slice(0, minItems)
      itemsToDelete.forEach(item => {
        localStorage.removeItem(this.getStorageKey(item.id))
      })

      console.log(`已清理 ${itemsToDelete.length} 个旧存储项，释放 ${itemsToDelete.reduce((sum, item) => sum + item.size, 0)} 字节`)

      return { cleanedItems: itemsToDelete.length }
    } catch (error) {
      console.error('清理旧数据失败:', error)
      return { cleanedItems: 0 }
    }
  }

  /**
   * 清理所有应用数据
   */
  clearAll(): void {
    try {
      const keysToRemove: string[] = []

      // 收集所有应用相关的 key
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i)
        if (key.startsWith(this.STORAGE_KEY)) {
          keysToRemove.push(key)
        }
      }

      // 删除所有 key
      keysToRemove.forEach(key => localStorage.removeItem(key))

      console.log(`已清理所有 ${keysToRemove.length} 个存储项`)
    } catch (error) {
      console.error('清理所有数据失败:', error)
    }
  }

  /**
   * 获取所有存储的数据
   */
  getAllData(): Map<string, StorageItem> {
    const data = new Map<string, StorageItem>()

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key.startsWith(this.STORAGE_KEY)) {
        const storageItemStr = localStorage.getItem(key)
        if (storageItemStr !== null) {
          const item: StorageItem = JSON.parse(storageItemStr)
          data.set(item.id, item)
        }
      }
    }

    return data
  }

  /**
   * 检查是否需要警告用户
   */
  shouldWarnUser(): boolean {
    const usage = this.getUsagePercentage()
    return usage >= this.WARNING_THRESHOLD
  }

  /**
   * 获取存储状态摘要
   */
  getStorageSummary(): {
    totalItems: number
    totalSize: number
    oldestItem: StorageItem | null
    newestItem: StorageItem | null
    usagePercentage: number
    needsWarning: boolean
  } {
    const data = this.getAllData()
    const items = Array.from(data.values())

    return {
      totalItems: items.length,
      totalSize: items.reduce((sum, item) => sum + item.size, 0),
      oldestItem: items.length > 0 ? items[0] : null,
      newestItem: items.length > 0 ? items[items.length - 1] : null,
      usagePercentage: this.getUsagePercentage(),
      needsWarning: this.shouldWarnUser(),
    }
  }

  /**
   * 生成存储报告
   */
  generateReport(): string {
    const summary = this.getStorageSummary()

    return `
存储状态报告
==============

总数据项: ${summary.totalItems}
总大小: ${(summary.totalSize / 1024).toFixed(2)} KB
使用率: ${summary.usagePercentage}%

最旧项: ${summary.oldestItem ? `${summary.oldestItem.id} (${new Date(summary.oldestItem.timestamp).toLocaleDateString()})` : '无'}
最新项: ${summary.newestItem ? `${summary.newestItem.id} (${new Date(summary.newestItem.timestamp).toLocaleDateString()})` : '无'}

${summary.needsWarning ? '⚠️ 警告: 存储空间即将用尽！' : '✅ 存储状态良好'}
`
  }

  /**
   * 获取存储的 key
   */
  private getStorageKey(key: string): string {
    return `${this.STORAGE_KEY}_${key}`
  }
}

/**
 * 单例实例
 */
let storageManagerInstance: StorageManager | null = null

/**
 * 获取 StorageManager 实例
 */
export const getStorageManager = (): StorageManager => {
  if (!storageManagerInstance) {
    storageManagerInstance = new StorageManager()
  }
  return storageManagerInstance
}

/**
 * 导出类以便测试
 */
export { StorageManager }

/**
 * 默认导出实例
 */
export default getStorageManager

/**
 * 使用示例:
 *
 * import { getStorageManager } from '@/utils'
 *
 * const storageManager = getStorageManager()
 *
 * // 添加数据
 * storageManager.setItem('user-settings', { theme: 'dark' })
 *
 * // 获取数据
 * const settings = storageManager.getItem<{ theme: string }>('user-settings')
 *
 * // 手动清理
 * storageManager.cleanupOldData(10)
 *
 * // 获取状态
 * const summary = storageManager.getStorageSummary()
 */
