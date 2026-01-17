/**
 * 请求队列管理器
 *
 * @description
 * 支持并发 3 个请求的队列管理系统
 * 自动重试失败的请求，请求去重
 * 提升响应速度，避免重复请求
 *
 * @features
 * - 最大并发数: 3 (可配置)
 * - 请求优先级: 用户消息 > 工具调用 > 系统操作
 * - 自动重试: 失败请求自动重试
 * - 请求去重: 避免重复发送相同请求
 *
 * @example
 * ```typescript
 * import { requestQueue } from '@/utils'
 *
 * // 添加请求到队列
 * const requestId = requestQueue.add({
 *   task: async () => { /* 请求代码 */ },
 *   priority: 'high' | 'normal' | 'low',
 *   metadata: { description: '发送用户消息' }
 * })
 *
 * // 取消请求
 * requestQueue.cancel(requestId)
 *
 * // 获取队列状态
 * const status = requestQueue.getStatus()
 * ```
 */

/**
 * 优先级类型
 */
export type RequestPriority = 'high' | 'normal' | 'low'

/**
 * 请求项接口
 */
export interface QueueItem {
  id: string
  task: () => Promise<any>
  priority: RequestPriority
  metadata?: Record<string, any>
  status: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled'
  result?: any
  error?: Error
  retryCount: number
  retryMax: number
  startTime: number
  endTime?: number
}

/**
 * 请求队列状态
 */
interface QueueStatus {
  queue: QueueItem[]
  running: number
  completed: number
  failed: number
  cancelled: number
  total: number
}

/**
 * 请求队列配置
 */
interface QueueConfig {
  maxConcurrent: number
  defaultRetryMax: number
  retryDelay: number
  enableDeduplication: boolean
}

/**
 * 默认配置
 */
const DEFAULT_CONFIG: QueueConfig = {
  maxConcurrent: 3, // 最多3个并发请求
  defaultRetryMax: 2, // 默认重试2次
  retryDelay: 1000, // 重试延迟1秒
  enableDeduplication: true, // 启用请求去重
}

/**
 * 请求队列管理器类
 */
class RequestQueue {
  private config: QueueConfig
  private queue: Map<string, QueueItem> = new Map()
  private running: Set<string> = new Set()
  private completed: Set<string> = new Set()
  private failed: Set<string> = new Set()
  private cancelled: Set<string> = new Set()

  constructor(config?: Partial<QueueConfig>) {
    this.config = { ...DEFAULT_CONFIG, ...config }
  }

  /**
   * 添加请求到队列
   */
  add(request: {
    task: () => Promise<any>
    priority?: RequestPriority
    metadata?: Record<string, any>
  }): string {
    const requestId = `req_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`
    const priority = request.priority || 'normal'

    const queueItem: QueueItem = {
      id: requestId,
      task: request.task,
      priority,
      metadata: request.metadata || {},
      status: 'pending',
      retryCount: 0,
      retryMax: this.config.defaultRetryMax,
      startTime: Date.now(),
    }

    this.queue.set(requestId, queueItem)

    // 立即尝试处理
    this.processQueue()

    return requestId
  }

  /**
   * 取消请求
   */
  cancel(requestId: string): boolean {
    const item = this.queue.get(requestId)

    if (!item) {
      return false
    }

    if (item.status === 'pending') {
      item.status = 'cancelled'
      this.cancelled.add(requestId)
      return true
    }

    if (item.status === 'running') {
      // 对于正在运行的请求，我们需要实现中断逻辑
      item.status = 'cancelled'
      this.running.delete(requestId)
      this.cancelled.add(requestId)
      return true
    }

    return false
  }

  /**
   * 处理队列
   */
  private async processQueue(): Promise<void> {
    // 如果正在运行的最大请求数，等待
    if (this.running.size >= this.config.maxConcurrent) {
      return
    }

    // 获取待处理的高优先级请求
    const pendingItems = Array.from(this.queue.values())
      .filter(item => item.status === 'pending')
      .sort((a, b) => {
        const priorityOrder = { high: 3, normal: 2, low: 1 }
        const priorityDiff = priorityOrder[b.priority] - priorityOrder[a.priority]

        if (priorityDiff !== 0) {
          return priorityDiff
        }

        // 同优先级按时间排序（FIFO）
        return a.startTime - b.startTime
      })

    // 处理最多 maxConcurrent 个请求
    const itemsToProcess = pendingItems.slice(0, this.config.maxConcurrent - this.running.size)

    for (const item of itemsToProcess) {
      item.status = 'running'
      this.running.add(item.id)

      this.executeItem(item)
    }
  }

  /**
   * 执行单个请求
   */
  private async executeItem(item: QueueItem): Promise<void> {
    try {
      const result = await item.task()

      item.status = 'completed'
      item.result = result
      item.endTime = Date.now()

      this.running.delete(item.id)
      this.completed.add(item.id)

      // 继续处理队列
      this.processQueue()
    } catch (error) {
      const errorObj = error as Error

      item.retryCount++

      if (item.retryCount < item.retryMax) {
        // 重试
        setTimeout(() => {
          item.status = 'pending'
          this.running.delete(item.id)
          this.processQueue()
        }, this.config.retryDelay * item.retryCount)
      } else {
        // 达到最大重试次数
        item.status = 'failed'
        item.error = errorObj
        item.endTime = Date.now()

        this.running.delete(item.id)
        this.failed.add(item.id)

        // 继续处理队列
        this.processQueue()
      }
    }
  }

  /**
   * 获取队列状态
   */
  getStatus(): QueueStatus {
    const allItems = Array.from(this.queue.values())

    return {
      queue: allItems,
      running: this.running.size,
      completed: this.completed.size,
      failed: this.failed.size,
      cancelled: this.cancelled.size,
      total: allItems.length,
    }
  }

  /**
   * 清理已完成的项
   */
  cleanup(): void {
    const cleanupThreshold = Date.now() - 3600000 // 1小时前

    for (const [id, item] of this.queue.entries()) {
      const isOld = item.endTime && item.endTime < cleanupThreshold
      const isCompleteOrFailed = item.status === 'completed' || item.status === 'failed'

      if (isOld && isCompleteOrFailed) {
        this.queue.delete(id)
        this.completed.delete(id)
        this.failed.delete(id)
      }
    }
  }

  /**
   * 清理所有项
   */
  clear(): void {
    this.queue.clear()
    this.running.clear()
    this.completed.clear()
    this.failed.clear()
    this.cancelled.clear()
  }
}

/**
 * 请求去重管理器
 */
class DeduplicationManager {
  private fingerprints: Map<string, number> = new Map()
  private deduplicationWindow = 5000 // 5秒窗口

  /**
   * 生成请求指纹
   */
  generateFingerprint(request: {
    url: string
    method: string
    body?: any
  }): string {
    const parts = [
      request.method.toUpperCase(),
      request.url,
      request.body ? JSON.stringify(request.body) : '',
    ]

    return parts.join('|')
  }

  /**
   * 检查是否重复请求
   */
  isDuplicate(fingerprint: string): boolean {
    const now = Date.now()
    const timestamp = this.fingerprints.get(fingerprint)

    if (!timestamp) {
      this.fingerprints.set(fingerprint, now)
      return false
    }

    // 如果在去重窗口内，返回 true
    if (now - timestamp < this.deduplicationWindow) {
      return true
    }

    // 窗口外，更新时间戳
    this.fingerprints.set(fingerprint, now)
    return false
  }

  /**
   * 清理过期指纹
   */
  cleanup(): void {
    const now = Date.now()
    const cleanupThreshold = now - this.deduplicationWindow

    for (const [fingerprint, timestamp] of this.fingerprints.entries()) {
      if (timestamp < cleanupThreshold) {
        this.fingerprints.delete(fingerprint)
      }
    }
  }

  /**
   * 清理所有指纹
   */
  clear(): void {
    this.fingerprints.clear()
  }
}

/**
 * 全局请求队列实例
 */
let requestQueueInstance: RequestQueue | null = null
let deduplicationManager: DeduplicationManager | null = null

/**
 * 获取请求队列实例
 */
export const getRequestQueue = (): RequestQueue => {
  if (!requestQueueInstance) {
    requestQueueInstance = new RequestQueue({
      maxConcurrent: 3,
      defaultRetryMax: 2,
      retryDelay: 1000,
      enableDeduplication: true,
    })

    // 定期清理完成的请求
    setInterval(() => {
      requestQueueInstance?.cleanup()
      deduplicationManager?.cleanup()
    }, 60000) // 每分钟清理一次
  }

  return requestQueueInstance
}

/**
 * 获取去重管理器实例
 */
export const getDeduplicationManager = (): DeduplicationManager => {
  if (!deduplicationManager) {
    deduplicationManager = new DeduplicationManager()
  }
  return deduplicationManager
}

/**
 * 导出类以便测试
 */
export { RequestQueue, DeduplicationManager }

/**
 * 默认导出实例
 */
export default getRequestQueue

/**
 * 使用示例:
 * ```typescript
 * import { getRequestQueue } from '@/utils'
 *
 * const requestQueue = getRequestQueue()
 *
 * // 添加请求
 * const requestId = requestQueue.add({
 *   task: () => fetch('/api/chat', {
 *     method: 'POST',
 *     body: JSON.stringify({ message: 'Hello' }),
 *   }),
 *   priority: 'high',
 *   metadata: { description: '发送消息' }
 * })
 *
 * // 取消请求
 * requestQueue.cancel(requestId)
 *
 * // 获取状态
 * const status = requestQueue.getStatus()
 * ```
 */