import { requestDeduplicationManager } from './request-deduplication'
import type { ApiResponse, RequestConfig, ApiError, StreamingOptions } from '@/types'

/**
 * 全局请求管理器
 * 统一管理所有API请求和EventSource连接
 */
export class GlobalRequestManager {
  private static instance: GlobalRequestManager
  private activeRequests = new Map<string, AbortController>()
  private requestConfig = new Map<string, RequestConfig>()
  private eventSourceHandlers = new Map<string, Set<(data: any) => void>>()

  static getInstance(): GlobalRequestManager {
    if (!GlobalRequestManager.instance) {
      GlobalRequestManager.instance = new GlobalRequestManager()
    }
    return GlobalRequestManager.instance
  }

  /**
   * 注册请求并创建AbortController
   */
  registerRequest(
    key: string,
    config?: RequestConfig
  ): AbortController {
    // 取消现有的相同请求
    if (this.activeRequests.has(key)) {
      console.warn(`[GlobalRequestManager] Cancelling existing request: ${key}`)
      this.activeRequests.get(key)!.abort()
    }

    const controller = new AbortController()
    this.activeRequests.set(key, controller)

    if (config) {
      this.requestConfig.set(key, config)
    }

    console.log(`[GlobalRequestManager] Registered request: ${key}`)
    return controller
  }

  /**
   * 取消指定请求
   */
  cancelRequest(key: string): boolean {
    if (this.activeRequests.has(key)) {
      const controller = this.activeRequests.get(key)!
      controller.abort()
      this.activeRequests.delete(key)
      this.requestConfig.delete(key)
      console.log(`[GlobalRequestManager] Cancelled request: ${key}`)
      return true
    }
    return false
  }

  /**
   * 取消相似请求（基于URL模式）
   */
  cancelSimilarRequests(pattern: string): number {
    let cancelledCount = 0
    const regex = new RegExp(pattern)

    this.activeRequests.forEach((controller, key) => {
      if (regex.test(key)) {
        controller.abort()
        this.activeRequests.delete(key)
        this.requestConfig.delete(key)
        cancelledCount++
        console.log(`[GlobalRequestManager] Cancelled similar request: ${key}`)
      }
    })

    return cancelledCount
  }

  /**
   * 取消所有请求
   */
  cancelAllRequests(): void {
    console.log(`[GlobalRequestManager] Cancelling ${this.activeRequests.size} active requests`)

    this.activeRequests.forEach((controller, key) => {
      controller.abort()
      console.log(`[GlobalRequestManager] Cancelled request: ${key}`)
    })

    this.activeRequests.clear()
    this.requestConfig.clear()
    this.eventSourceHandlers.clear()

    // 同时清理去重管理器中的请求
    requestDeduplicationManager.cancelAllRequests()
  }

  /**
   * 检查请求是否活跃
   */
  isRequestActive(key: string): boolean {
    return this.activeRequests.has(key)
  }

  /**
   * 获取请求数量
   */
  getActiveRequestCount(): number {
    return this.activeRequests.size
  }

  /**
   * 获取所有活跃请求的键
   */
  getActiveRequestKeys(): string[] {
    return Array.from(this.activeRequests.keys())
  }

  /**
   * 增强的fetch请求包装器
   */
  async enhancedFetch<T>(
    url: string,
    options: RequestInit & {
      requestKey?: string
      enableDeduplication?: boolean
      deduplicationTime?: number
    } = {}
  ): Promise<ApiResponse<T>> {
    const {
      requestKey = `${options.method || 'GET'}:${url}`,
      enableDeduplication = true,
      deduplicationTime = 1000,
      ...fetchOptions
    } = options

    // 注册请求
    const controller = this.registerRequest(requestKey)

    // 使用去重管理器
    return requestDeduplicationManager.executeRequest(
      options.method || 'GET',
      url,
      async () => {
        try {
          const response = await fetch(url, {
            ...fetchOptions,
            signal: controller.signal
          })

          if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`)
          }

          const data = await response.json()

          return {
            success: true,
            data
          }
        } catch (error) {
          if (error instanceof Error && error.name === 'AbortError') {
            console.log(`[GlobalRequestManager] Request was aborted: ${requestKey}`)
            throw new Error('Request was cancelled')
          }

          const apiError: ApiError = error as Error as ApiError
          apiError.code = 'FETCH_ERROR'

          return {
            success: false,
            error: {
              code: apiError.code || 'UNKNOWN_ERROR',
              message: apiError.message || 'Request failed',
              details: apiError.details
            }
          }
        } finally {
          // 清理请求记录
          this.activeRequests.delete(requestKey)
          this.requestConfig.delete(requestKey)
        }
      },
      {
        enableDeduplication,
        deduplicationTime,
        params: options.method === 'GET' ? this.extractUrlParams(url) : undefined,
        data: options.method !== 'GET' ? options.body : undefined
      }
    )
  }

  /**
   * 创建增强的EventSource
   */
  createEnhancedEventSource(
    url: string,
    params?: Record<string, any>,
    options: {
      eventSourceKey?: string
      enableDeduplication?: boolean
      onClose?: () => void
      onError?: (error: Event) => void
    } = {}
  ): {
    eventSource: EventSource
    close: () => void
    addHandler: (handler: (data: any) => void) => void
    removeHandler: (handler: (data: any) => void) => void
  } {
    const {
      eventSourceKey = `sse:${url}`,
      enableDeduplication = true,
      onClose,
      onError
    } = options

    // 使用去重管理器创建EventSource
    const { eventSource, isDuplicate } = requestDeduplicationManager.createEventSource(
      url,
      params,
      {
        enableDeduplication,
        onDuplicate: () => {
          console.warn(`[GlobalRequestManager] Duplicate EventSource detected for: ${eventSourceKey}`)
        }
      }
    )

    // 创建处理器集合
    const handlers = new Set<(data: any) => void>()
    this.eventSourceHandlers.set(eventSourceKey, handlers)

    // 消息处理
    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        handlers.forEach(handler => {
          try {
            handler(data)
          } catch (error) {
            console.error('[GlobalRequestManager] Handler error:', error)
          }
        })
      } catch (parseError) {
        // 如果不是JSON，直接传递原始数据
        handlers.forEach(handler => {
          try {
            handler(event.data)
          } catch (error) {
            console.error('[GlobalRequestManager] Handler error:', error)
          }
        })
      }
    }

    // 错误处理
    eventSource.onerror = (error) => {
      console.error(`[GlobalRequestManager] EventSource error for ${eventSourceKey}:`, error)
      if (onError) {
        onError(error)
      }

      // 清理处理器
      this.eventSourceHandlers.delete(eventSourceKey)
    }

    // 关闭处理
    eventSource.addEventListener('close', () => {
      console.log(`[GlobalRequestManager] EventSource closed for: ${eventSourceKey}`)
      if (onClose) {
        onClose()
      }

      // 清理处理器
      this.eventSourceHandlers.delete(eventSourceKey)
    })

    return {
      eventSource,
      close: () => {
        eventSource.close()
        this.eventSourceHandlers.delete(eventSourceKey)
        console.log(`[GlobalRequestManager] Manually closed EventSource: ${eventSourceKey}`)
      },
      addHandler: (handler: (data: any) => void) => {
        handlers.add(handler)
      },
      removeHandler: (handler: (data: any) => void) => {
        handlers.delete(handler)
      }
    }
  }

  /**
   * 从URL提取参数
   */
  private extractUrlParams(url: string): Record<string, any> | undefined {
    try {
      const urlObj = new URL(url)
      const params: Record<string, any> = {}
      urlObj.searchParams.forEach((value, key) => {
        params[key] = value
      })
      return Object.keys(params).length > 0 ? params : undefined
    } catch {
      return undefined
    }
  }

  /**
   * 获取请求统计信息
   */
  getStats(): {
    activeRequests: number
    eventSourceHandlers: number
    deduplicationStatus: any
  } {
    return {
      activeRequests: this.activeRequests.size,
      eventSourceHandlers: this.eventSourceHandlers.size,
      deduplicationStatus: requestDeduplicationManager.getStatus()
    }
  }

  /**
   * 健康检查 - 清理死连接
   */
  healthCheck(): void {
    const now = Date.now()
    const staleThreshold = 5 * 60 * 1000 // 5分钟

    // 检查长时间活跃的请求
    this.activeRequests.forEach((controller, key) => {
      const config = this.requestConfig.get(key)
      const requestAge = now - (config?.timestamp || now)

      if (requestAge > staleThreshold) {
        console.warn(`[GlobalRequestManager] Stale request detected: ${key} (${requestAge}ms)`)
        controller.abort()
        this.activeRequests.delete(key)
        this.requestConfig.delete(key)
      }
    })

    // 调用去重管理器的清理
    requestDeduplicationManager.cleanup()
  }
}

// 导出单例实例
export const globalRequestManager = GlobalRequestManager.getInstance()

// 定期健康检查
setInterval(() => {
  globalRequestManager.healthCheck()
}, 60000) // 每分钟检查一次