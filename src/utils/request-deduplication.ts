import type {
  ApiResponse,
  RequestConfig,
  ApiError,
  StreamingOptions
} from '@/types'

/**
 * 请求去重管理器
 * 用于防止重复的API请求和EventSource连接
 */
export class RequestDeduplicationManager {
  private static instance: RequestDeduplicationManager
  private pendingRequests = new Map<string, Promise<any>>()
  private activeEventSources = new Map<string, EventSource>()
  private abortControllers = new Map<string, AbortController>()
  private requestTimestamps = new Map<string, number>()

  static getInstance(): RequestDeduplicationManager {
    if (!RequestDeduplicationManager.instance) {
      RequestDeduplicationManager.instance = new RequestDeduplicationManager()
    }
    return RequestDeduplicationManager.instance
  }

  /**
   * 生成请求的唯一键
   */
  private generateRequestKey(
    method: string,
    url: string,
    params?: Record<string, any>,
    data?: any
  ): string {
    // 过滤掉影响去重的参数
    const cleanParams = params ?
      Object.fromEntries(
        Object.entries(params)
          .filter(([key, value]) =>
            !key.startsWith('_t') &&
            !key.startsWith('_req_') &&
            key !== '_preventDeduplication' &&
            key !== '_enableAntiCache' &&
            key !== '_enableDeduplication'
          )
          .sort(([a], [b]) => a.localeCompare(b))
      ) : {}

    const paramStr = Object.keys(cleanParams).length > 0 ? JSON.stringify(cleanParams) : ''
    const dataStr = data && method !== 'get' ? JSON.stringify(data) : ''
    return `${method}:${url}:${paramStr}:${dataStr}`
  }

  /**
   * 生成EventSource的唯一键
   */
  private generateEventSourceKey(
    url: string,
    params?: Record<string, any>
  ): string {
    // 过滤掉影响去重的参数
    const cleanParams = params ?
      Object.fromEntries(
        Object.entries(params)
          .filter(([key, value]) =>
            !key.startsWith('_t') &&
            !key.startsWith('_req_') &&
            key !== '_preventDeduplication' &&
            key !== '_enableAntiCache' &&
            key !== '_enableDeduplication'
          )
          .sort(([a], [b]) => a.localeCompare(b))
      ) : {}

    const paramStr = Object.keys(cleanParams).length > 0 ? JSON.stringify(cleanParams) : ''
    return `sse:${url}:${paramStr}`
  }

  /**
   * 检查是否为重复请求（基于时间窗口）
   */
  private isDuplicateRequest(key: string, timeWindow: number = 1000): boolean {
    const lastTimestamp = this.requestTimestamps.get(key)
    const now = Date.now()

    if (lastTimestamp && (now - lastTimestamp) < timeWindow) {
      return true
    }

    this.requestTimestamps.set(key, now)
    return false
  }

  /**
   * 执行去重的API请求
   */
  async executeRequest<T>(
    method: string,
    url: string,
    requestFn: () => Promise<ApiResponse<T>>,
    options: {
      params?: Record<string, any>
      data?: any
      deduplicationTime?: number
      enableDeduplication?: boolean
    } = {}
  ): Promise<ApiResponse<T>> {
    const {
      params,
      data,
      deduplicationTime = 1000,
      enableDeduplication = true
    } = options

    const key = this.generateRequestKey(method, url, params, data)

    // 如果启用去重且是重复请求，返回现有的Promise
    if (enableDeduplication) {
      if (this.pendingRequests.has(key)) {
        console.log(`[RequestDeduplication] Found existing request for key: ${key}`)
        return this.pendingRequests.get(key)
      }

      // 检查时间窗口内的重复
      if (this.isDuplicateRequest(key, deduplicationTime)) {
        console.warn(`[RequestDeduplication] Duplicate request detected for key: ${key}`)
        // 可以返回一个错误或等待现有请求完成
        throw new Error('Duplicate request detected')
      }
    }

    // 执行请求
    const promise = requestFn()
      .finally(() => {
        // 清理
        this.pendingRequests.delete(key)
        // 延迟清理时间戳，允许短时间内的去重
        setTimeout(() => {
          this.requestTimestamps.delete(key)
        }, deduplicationTime * 2)
      })

    if (enableDeduplication) {
      this.pendingRequests.set(key, promise)
    }

    return promise
  }

  /**
   * 创建去重的EventSource
   */
  createEventSource(
    url: string,
    params?: Record<string, any>,
    options: {
      enableDeduplication?: boolean
      onDuplicate?: () => void
    } = {}
  ): { eventSource: EventSource; isDuplicate: boolean } {
    const { enableDeduplication = true, onDuplicate } = options
    const key = this.generateEventSourceKey(url, params)

    // 如果存在相同的EventSource，先关闭它
    if (this.activeEventSources.has(key)) {
      console.log(`[RequestDeduplication] Found existing EventSource for key: ${key}`)

      if (enableDeduplication) {
        const existingSource = this.activeEventSources.get(key)!
        existingSource.close()
        this.activeEventSources.delete(key)

        if (onDuplicate) {
          onDuplicate()
        }
      }
    }

    // 构建完整URL
    let fullUrl = url
    if (params) {
      const searchParams = new URLSearchParams()
      Object.entries(params).forEach(([paramKey, value]) => {
        if (value !== undefined && value !== null) {
          searchParams.append(paramKey, String(value))
        }
      })
      const paramString = searchParams.toString()
      if (paramString) {
        fullUrl += `?${paramString}`
      }
    }

    const eventSource = new EventSource(fullUrl)
    this.activeEventSources.set(key, eventSource)

    return {
      eventSource,
      isDuplicate: false
    }
  }

  /**
   * 手动取消请求
   */
  cancelRequest(key: string): boolean {
    if (this.pendingRequests.has(key)) {
      this.pendingRequests.delete(key)
      console.log(`[RequestDeduplication] Cancelled request: ${key}`)
      return true
    }
    return false
  }

  /**
   * 关闭EventSource
   */
  closeEventSource(url: string, params?: Record<string, any>): boolean {
    const key = this.generateEventSourceKey(url, params)

    if (this.activeEventSources.has(key)) {
      const eventSource = this.activeEventSources.get(key)!
      eventSource.close()
      this.activeEventSources.delete(key)
      console.log(`[RequestDeduplication] Closed EventSource: ${key}`)
      return true
    }
    return false
  }

  /**
   * 取消所有进行中的请求
   */
  cancelAllRequests(): void {
    console.log(`[RequestDeduplication] Cancelling ${this.pendingRequests.size} pending requests`)

    this.pendingRequests.clear()

    // 关闭所有EventSource
    this.activeEventSources.forEach((eventSource, key) => {
      eventSource.close()
      console.log(`[RequestDeduplication] Closed EventSource: ${key}`)
    })
    this.activeEventSources.clear()

    // 取消所有AbortController
    this.abortControllers.forEach((controller, key) => {
      controller.abort()
      console.log(`[RequestDeduplication] Aborted request: ${key}`)
    })
    this.abortControllers.clear()

    // 清理时间戳
    this.requestTimestamps.clear()
  }

  /**
   * 获取当前状态信息
   */
  getStatus(): {
    pendingRequestsCount: number
    activeEventSourcesCount: number
    activeControllersCount: number
    pendingRequests: string[]
    activeEventSources: string[]
  } {
    return {
      pendingRequestsCount: this.pendingRequests.size,
      activeEventSourcesCount: this.activeEventSources.size,
      activeControllersCount: this.abortControllers.size,
      pendingRequests: Array.from(this.pendingRequests.keys()),
      activeEventSources: Array.from(this.activeEventSources.keys())
    }
  }

  /**
   * 清理过期的请求记录
   */
  cleanup(): void {
    const now = Date.now()
    const expiredKeys: string[] = []

    this.requestTimestamps.forEach((timestamp, key) => {
      // 清理超过5秒的记录
      if (now - timestamp > 5000) {
        expiredKeys.push(key)
      }
    })

    expiredKeys.forEach(key => {
      this.requestTimestamps.delete(key)
    })

    console.log(`[RequestDeduplication] Cleaned up ${expiredKeys.length} expired request records`)
  }
}

// 导出单例实例
export const requestDeduplicationManager = RequestDeduplicationManager.getInstance()

// 定期清理过期记录
setInterval(() => {
  requestDeduplicationManager.cleanup()
}, 10000) // 每10秒清理一次