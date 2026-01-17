/**
 * SSE（Server-Sent Events）管理器
 * 专门用于处理流式聊天响应
 */

import type { SSEHandlers, ChatChunk, SSEEventType } from '@/types/chat'
import { ChatError } from '@/types/chat'

/**
 * SSE连接状态
 */
type SSEConnectionState = 'connecting' | 'open' | 'closed' | 'error'

/**
 * SSE连接配置
 */
export interface SSEConnectionConfig {
  /** 请求URL */
  url: string

  /** 请求参数 */
  params: Record<string, any>

  /** 请求头 */
  headers?: Record<string, string>

  /** 事件处理器 */
  handlers: SSEHandlers

  /** 是否启用自动重连 */
  enableReconnect?: boolean

  /** 最大重连次数 */
  maxRetries?: number

  /** 重连延迟（毫秒） */
  retryDelay?: number

  /** 连接超时（毫秒） */
  connectionTimeout?: number
}

/**
 * SSE连接类
 */
class SSEConnection {
  private eventSource: EventSource | null = null
  private config: SSEConnectionConfig
  private state: SSEConnectionState = 'connecting'
  private retryCount = 0
  private abortController = new AbortController()
  private isDone = false
  private messageBuffer = ''
  private connectionTimer: ReturnType<typeof setTimeout> | null = null

  constructor(config: SSEConnectionConfig) {
    this.config = {
      enableReconnect: true,
      maxRetries: 3,
      retryDelay: 1000,
      connectionTimeout: 10000,
      ...config,
    }
    this.connect()
  }

  /**
   * 建立SSE连接
   */
  private connect(): void {
    try {
      const fullUrl = this.buildUrl()
      this.eventSource = new EventSource(fullUrl)
      this.setupEventHandlers()

      // 设置连接超时
      this.connectionTimer = setTimeout(() => {
        if (this.state === 'connecting') {
          this.handleError(new Error('连接超时'), 'CONNECTION_FAILED')
        }
      }, this.config.connectionTimeout)

      this.state = 'connecting'
    } catch (error) {
      this.handleError(error as Error, 'CONNECTION_FAILED')
    }
  }

  /**
   * 构建完整的请求URL
   */
  private buildUrl(): string {
    const { url, params } = this.config
    const queryString = new URLSearchParams()

    // 添加所有参数
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        queryString.append(key, String(value))
      }
    })

    const queryStringStr = queryString.toString()
    return queryStringStr ? `${url}?${queryStringStr}` : url
  }

  /**
   * 设置EventSource事件处理器
   */
  private setupEventHandlers(): void {
    if (!this.eventSource) return

    // 连接打开
    this.eventSource.onopen = () => {
      if (this.connectionTimer) {
        clearTimeout(this.connectionTimer)
        this.connectionTimer = null
      }

      if (this.state !== 'open') {
        this.state = 'open'
        this.retryCount = 0
        this.config.handlers.onOpen?.()
      }
    }

    // 接收消息
    this.eventSource.onmessage = (event) => {
      this.handleMessage(event)
    }

    // 发生错误
    this.eventSource.onerror = (error) => {
      this.handleConnectionError()
    }
  }

  /**
   * 处理SSE消息
   */
  private handleMessage(event: MessageEvent): void {
    if (this.isDone) return

    const data = event.data

    // 检查是否完成
    if (data === '[DONE]') {
      this.handleDone()
      return
    }

    // 解析消息内容
    try {
      const chunk = this.parseChunk(data)
      this.config.handlers.onMessage?.(chunk)
    } catch (error) {
      console.error('解析SSE消息失败:', error)
    }
  }

  /**
   * 解析数据块
   */
  private parseChunk(data: string): ChatChunk {
    let parsedData: any

    // 尝试解析JSON
    try {
      parsedData = JSON.parse(data)
    } catch {
      // 如果不是JSON，直接使用原始字符串
      parsedData = { content: data }
    }

    // 构造标准化的ChatChunk
    return {
      id: parsedData.id || this.generateChunkId(),
      delta: parsedData.content || parsedData.delta || data,
      content: parsedData.content || this.messageBuffer + (parsedData.content || parsedData.delta || data),
      model: parsedData.model || 'unknown',
      done: parsedData.done || false,
      finishReason: parsedData.finishReason || null,
      conversationId: parsedData.conversationId,
      metadata: parsedData.metadata,
    }
  }

  /**
   * 生成数据块ID
   */
  private generateChunkId(): string {
    return `chunk_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`
  }

  /**
   * 处理连接完成
   */
  private handleDone(): void {
    this.isDone = true
    this.close()
    this.config.handlers.onDone?.()
  }

  /**
   * 处理连接错误
   */
  private handleConnectionError(): void {
    const shouldReconnect =
      this.config.enableReconnect &&
      this.retryCount < (this.config.maxRetries || 3) &&
      !this.isDone

    if (shouldReconnect) {
      this.retryCount++
      this.scheduleReconnect()
    } else {
      const error = new ChatError(
        'SSE连接失败',
        'CONNECTION_FAILED',
        undefined,
        { retryCount: this.retryCount }
      )
      this.handleError(error, 'CONNECTION_FAILED')
    }
  }

  /**
   * 计划重连
   */
  private scheduleReconnect(): void {
    const delay = (this.config.retryDelay || 1000) * Math.pow(2, this.retryCount - 1)

    setTimeout(() => {
      if (!this.abortController.signal.aborted) {
        this.reconnect()
      }
    }, delay)
  }

  /**
   * 重连
   */
  private reconnect(): void {
    this.close()
    this.connect()
  }

  /**
   * 处理错误
   */
  private handleError(error: Error | ChatError, code: any): void {
    this.state = 'error'

    if (this.config.handlers.onError) {
      if (error instanceof ChatError) {
        this.config.handlers.onError(error)
      } else {
        const chatError = new ChatError(
          error.message,
          code,
          undefined,
          { originalError: error }
        )
        this.config.handlers.onError(chatError)
      }
    }
  }

  /**
   * 关闭连接
   */
  close(): void {
    if (this.eventSource) {
      this.eventSource.close()
      this.eventSource = null
    }

    if (this.connectionTimer) {
      clearTimeout(this.connectionTimer)
      this.connectionTimer = null
    }

    this.state = 'closed'
    this.config.handlers.onClose?.()
  }

  /**
   * 取消连接
   */
  abort(): void {
    this.abortController.abort()
    this.close()
  }

  /**
   * 获取连接状态
   */
  getState(): SSEConnectionState {
    return this.state
  }

  /**
   * 是否已取消
   */
  isAborted(): boolean {
    return this.abortController.signal.aborted
  }
}

/**
 * SSE管理器类
 */
export class SSEManager {
  private connections: Map<string, SSEConnection> = new Map()

  /**
   * 创建SSE连接
   */
  connect(id: string, config: SSEConnectionConfig): SSEConnection {
    // 如果已存在相同ID的连接，先关闭
    const existing = this.connections.get(id)
    if (existing) {
      existing.abort()
    }

    // 创建新连接
    const connection = new SSEConnection(config)
    this.connections.set(id, connection)

    return connection
  }

  /**
   * 关闭指定连接
   */
  disconnect(id: string): void {
    const connection = this.connections.get(id)
    if (connection) {
      connection.close()
      this.connections.delete(id)
    }
  }

  /**
   * 取消指定连接
   */
  abort(id: string): void {
    const connection = this.connections.get(id)
    if (connection) {
      connection.abort()
      this.connections.delete(id)
    }
  }

  /**
   * 关闭所有连接
   */
  disconnectAll(): void {
    this.connections.forEach((connection) => {
      connection.close()
    })
    this.connections.clear()
  }

  /**
   * 取消所有连接
   */
  abortAll(): void {
    this.connections.forEach((connection) => {
      connection.abort()
    })
    this.connections.clear()
  }

  /**
   * 获取连接状态
   */
  getConnectionState(id: string): SSEConnectionState | undefined {
    return this.connections.get(id)?.getState()
  }

  /**
   * 获取活动连接数
   */
  getActiveConnectionsCount(): number {
    return this.connections.size
  }
}

/**
 * 创建SSE管理器实例
 */
export function createSSEManager(): SSEManager {
  return new SSEManager()
}

/**
 * 全局SSE管理器单例
 */
let globalSSEManager: SSEManager | null = null

export function getGlobalSSEManager(): SSEManager {
  if (!globalSSEManager) {
    globalSSEManager = createSSEManager()
  }
  return globalSSEManager
}
