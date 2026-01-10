/**
 * 统一请求管理器
 * 彻底解决重复请求问题的核心架构
 */

import { bookAppApi, ronManusApi } from '@/services'

export interface PendingRequest {
  id: string
  type: 'bookApp' | 'ronManus'
  message: string
  conversationId?: string
  timestamp: number
  status: 'pending' | 'streaming' | 'completed' | 'error'
  eventSource?: EventSource
  controller?: AbortController
}

export interface RequestManagerConfig {
  maxConcurrentRequests: number
  requestTimeout: number
  debounceTime: number
  enableDeduplication: boolean
  deduplicationWindow: number
}

class UnifiedRequestManager {
  private static instance: UnifiedRequestManager
  private pendingRequests = new Map<string, PendingRequest>()
  private requestHistory = new Map<string, number>() // 用于去重的历史记录
  private config: RequestManagerConfig
  private isInitialized = false

  private constructor() {
    this.config = {
      maxConcurrentRequests: 1, // 严格限制并发
      requestTimeout: 300000,   // 5分钟超时
      debounceTime: 800,        // 800ms防抖
      enableDeduplication: true,
      deduplicationWindow: 5000  // 5秒去重窗口
    }

    // 定期清理过期的历史记录
    setInterval(() => {
      this.cleanupExpiredHistory()
    }, 10000)
  }

  static getInstance(): UnifiedRequestManager {
    if (!UnifiedRequestManager.instance) {
      UnifiedRequestManager.instance = new UnifiedRequestManager()
    }
    return UnifiedRequestManager.instance
  }

  /**
   * 初始化请求管理器
   */
  initialize(config?: Partial<RequestManagerConfig>): void {
    if (this.isInitialized) {
      console.warn('UnifiedRequestManager already initialized')
      return
    }

    if (config) {
      this.config = { ...this.config, ...config }
    }

    // 清理所有现有请求
    this.cancelAllRequests()
    this.isInitialized = true
    console.log('UnifiedRequestManager initialized with config:', this.config)
  }

  /**
   * 生成请求的唯一标识
   */
  private generateRequestId(type: string, message: string, conversationId?: string): string {
    const normalizedMessage = message.trim().toLowerCase()
    return `${type}:${conversationId || 'default'}:${this.hashString(normalizedMessage)}`
  }

  /**
   * 生成请求指纹用于去重
   */
  private generateRequestFingerprint(type: string, message: string, conversationId?: string): string {
    const normalizedMessage = message.trim().toLowerCase()
    return `${type}:${conversationId || 'default'}:${normalizedMessage.substring(0, 100)}`
  }

  /**
   * 简单的字符串哈希函数
   */
  private hashString(str: string): string {
    let hash = 0
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i)
      hash = ((hash << 5) - hash) + char
      hash = hash & hash // 转换为32位整数
    }
    return Math.abs(hash).toString(36)
  }

  /**
   * 检查是否为重复请求
   */
  private isDuplicateRequest(fingerprint: string): boolean {
    if (!this.config.enableDeduplication) {
      return false
    }

    const lastRequestTime = this.requestHistory.get(fingerprint)
    const now = Date.now()

    if (lastRequestTime && (now - lastRequestTime) < this.config.deduplicationWindow) {
      console.log(`Duplicate request detected: ${fingerprint} (${now - lastRequestTime}ms ago)`)
      return true
    }

    this.requestHistory.set(fingerprint, now)
    return false
  }

  /**
   * 清理过期的历史记录
   */
  private cleanupExpiredHistory(): void {
    const now = Date.now()
    const expiredKeys: string[] = []

    this.requestHistory.forEach((timestamp, key) => {
      if (now - timestamp > this.config.deduplicationWindow * 2) {
        expiredKeys.push(key)
      }
    })

    expiredKeys.forEach(key => {
      this.requestHistory.delete(key)
    })

    if (expiredKeys.length > 0) {
      console.log(`Cleaned up ${expiredKeys.length} expired request history records`)
    }
  }

  /**
   * 发送消息的统一入口
   * 这是唯一应该被调用的发送消息方法
   */
  async sendMessage(
    message: string,
    type: 'bookApp' | 'ronManus',
    conversationId?: string,
    options: {
      onMessage?: (chunk: string) => void
      onToolCall?: (toolCall: any) => void
      onError?: (error: Error) => void
      onComplete?: () => void
      onCancel?: () => void
    } = {}
  ): Promise<{ cancel: () => void; id: string }> {
    const requestId = this.generateRequestId(type, message, conversationId)
    const fingerprint = this.generateRequestFingerprint(type, message, conversationId)

    // 1. 检查重复请求
    if (this.isDuplicateRequest(fingerprint)) {
      throw new Error('Duplicate request detected')
    }

    // 2. 检查是否已有相同请求在进行中
    if (this.pendingRequests.has(requestId)) {
      console.log(`Request already in progress: ${requestId}`)
      const existingRequest = this.pendingRequests.get(requestId)!
      return { cancel: () => this.cancelRequest(requestId), id: requestId }
    }

    // 3. 检查并发限制
    if (this.pendingRequests.size >= this.config.maxConcurrentRequests) {
      console.log('Too many concurrent requests, cancelling oldest')
      const oldestRequestId = this.pendingRequests.keys().next().value
      this.cancelRequest(oldestRequestId)
    }

    // 4. 创建新的请求记录
    const request: PendingRequest = {
      id: requestId,
      type,
      message,
      conversationId,
      timestamp: Date.now(),
      status: 'pending',
      controller: new AbortController()
    }

    this.pendingRequests.set(requestId, request)

    try {
      console.log(`Starting request: ${requestId}`)

      // 根据类型调用相应的API
      if (type === 'bookApp') {
        return await this.sendBookAppMessage(request, options)
      } else {
        return await this.sendRonManusMessage(request, options)
      }

    } catch (error) {
      console.error(`Request failed: ${requestId}`, error)
      request.status = 'error'
      this.pendingRequests.delete(requestId)
      options.onError?.(error as Error)
      throw error
    }
  }

  /**
   * 发送BookApp消息
   */
  private async sendBookAppMessage(
    request: PendingRequest,
    options: any
  ): Promise<{ cancel: () => void; id: string }> {
    try {
      request.status = 'streaming'

      const { cancel, eventSource } = await bookAppApi.streamChat(
        {
          message: request.message,
          conversationId: request.conversationId || '',
        },
        {
          onMessage: (chunk: string) => {
            if (request.controller?.signal.aborted) return
            options.onMessage?.(chunk)
          },
          onError: (error: Error) => {
            if (request.status !== 'completed') {
              request.status = 'error'
              this.pendingRequests.delete(request.id)
              options.onError?.(error)
            }
          },
          onComplete: () => {
            request.status = 'completed'
            this.pendingRequests.delete(request.id)
            options.onComplete?.()
          },
          timeout: this.config.requestTimeout,
        }
      )

      request.eventSource = eventSource

      return {
        cancel: () => {
          this.cancelRequest(request.id)
          options.onCancel?.()
        },
        id: request.id
      }

    } catch (error) {
      request.status = 'error'
      this.pendingRequests.delete(request.id)
      throw error
    }
  }

  /**
   * 发送RonManus消息
   */
  private async sendRonManusMessage(
    request: PendingRequest,
    options: any
  ): Promise<{ cancel: () => void; id: string }> {
    try {
      request.status = 'streaming'

      const { cancel, eventSource } = await ronManusApi.chat(
        {
          message: request.message,
        },
        {
          onMessage: (chunk: string) => {
            if (request.controller?.signal.aborted) return
            options.onMessage?.(chunk)
          },
          onError: (error: Error) => {
            if (request.status !== 'completed') {
              request.status = 'error'
              this.pendingRequests.delete(request.id)
              options.onError?.(error)
            }
          },
          onComplete: () => {
            request.status = 'completed'
            this.pendingRequests.delete(request.id)
            options.onComplete?.()
          },
          timeout: this.config.requestTimeout,
        }
      )

      request.eventSource = eventSource

      return {
        cancel: () => {
          this.cancelRequest(request.id)
          options.onCancel?.()
        },
        id: request.id
      }

    } catch (error) {
      request.status = 'error'
      this.pendingRequests.delete(request.id)
      throw error
    }
  }

  /**
   * 取消指定请求
   */
  cancelRequest(requestId: string): boolean {
    const request = this.pendingRequests.get(requestId)
    if (!request) {
      return false
    }

    console.log(`Cancelling request: ${requestId}`)

    // 中断控制器
    if (request.controller) {
      request.controller.abort()
    }

    // 关闭EventSource
    if (request.eventSource) {
      request.eventSource.close()
    }

    // 标记为取消状态
    request.status = 'completed' // 使用completed而不是cancelled，避免重复处理
    this.pendingRequests.delete(requestId)

    return true
  }

  /**
   * 取消所有请求
   */
  cancelAllRequests(): void {
    const requestIds = Array.from(this.pendingRequests.keys())
    console.log(`Cancelling all ${requestIds.length} requests`)

    requestIds.forEach(requestId => {
      this.cancelRequest(requestId)
    })

    // 清理历史记录
    this.requestHistory.clear()
  }

  /**
   * 检查是否有活跃请求
   */
  hasActiveRequest(): boolean {
    return this.pendingRequests.size > 0
  }

  /**
   * 获取活跃请求数量
   */
  getActiveRequestCount(): number {
    return this.pendingRequests.size
  }

  /**
   * 获取请求状态
   */
  getRequestStatus(requestId: string): PendingRequest | undefined {
    return this.pendingRequests.get(requestId)
  }

  /**
   * 获取所有活跃请求
   */
  getActiveRequests(): PendingRequest[] {
    return Array.from(this.pendingRequests.values())
  }

  /**
   * 获取统计信息
   */
  getStats(): {
    activeRequests: number
    historySize: number
    config: RequestManagerConfig
    activeRequestDetails: PendingRequest[]
  } {
    return {
      activeRequests: this.pendingRequests.size,
      historySize: this.requestHistory.size,
      config: { ...this.config },
      activeRequestDetails: this.getActiveRequests()
    }
  }

  /**
   * 更新配置
   */
  updateConfig(config: Partial<RequestManagerConfig>): void {
    this.config = { ...this.config, ...config }
    console.log('RequestManager config updated:', this.config)
  }

  /**
   * 重置管理器
   */
  reset(): void {
    this.cancelAllRequests()
    this.isInitialized = false
    console.log('UnifiedRequestManager reset')
  }
}

// 导出单例实例
export const unifiedRequestManager = UnifiedRequestManager.getInstance()

// 导出类型
export type { RequestManagerConfig, PendingRequest }