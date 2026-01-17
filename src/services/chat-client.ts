/**
 * 统一聊天客户端
 * 仿照OpenAI SDK设计，支持多种AI模型的统一接口
 */

import { HttpClient } from './http-client'
import { getGlobalSSEManager } from './sse-manager'
import { getClientId } from '@/utils/client-id-generator'
import { getOrCreateConversationId } from '@/utils/conversation-manager'
import { API_ENDPOINTS } from '@/utils/constants'
import type {
  ChatParams,
  ChatResponse,
  ChatChunk,
  ChatClientConfig,
  StreamResponse,
} from '@/types/chat'
import { ChatError, ChatErrorCode } from '@/types/chat'

/**
 * API端点配置
 */
const CHAT_API_ENDPOINTS = {
  bookApp: {
    stream: API_ENDPOINTS.BOOK_APP.STREAM_CHAT_EMITTER,
    sync: API_ENDPOINTS.BOOK_APP.SYNC_CHAT,
  },
  ronManus: {
    chat: API_ENDPOINTS.RON_MANUS.CHAT,
  },
}

/**
 * 请求去重管理器
 */
class DeduplicationManager {
  private recentRequests: Map<string, number> = new Map()
  private windowMs: number

  constructor(windowMs: number = 30000) {
    this.windowMs = windowMs
    this.cleanup()
  }

  /**
   * 检查是否重复请求
   */
  isDuplicate(key: string): boolean {
    const now = Date.now()
    const lastRequestTime = this.recentRequests.get(key)

    if (lastRequestTime && now - lastRequestTime < this.windowMs) {
      return true
    }

    this.recentRequests.set(key, now)
    return false
  }

  /**
   * 生成请求键
   */
  generateKey(params: ChatParams): string {
    return `${params.model}:${params.conversationId || 'no-conv'}:${params.message.substring(0, 100)}`
  }

  /**
   * 定期清理过期记录
   */
  private cleanup(): void {
    setInterval(() => {
      const now = Date.now()
      this.recentRequests.forEach((timestamp, key) => {
        if (now - timestamp > this.windowMs) {
          this.recentRequests.delete(key)
        }
      })
    }, 60000) // 每分钟清理一次
  }

  /**
   * 清除所有记录
   */
  clear(): void {
    this.recentRequests.clear()
  }
}

/**
 * ChatClient类
 */
export class ChatClient {
  private httpClient: HttpClient
  private sseManager = getGlobalSSEManager()
  private deduplicationManager: DeduplicationManager
  private abortControllers: Map<string, AbortController> = new Map()
  private config: ChatClientConfig

  constructor(config: ChatClientConfig) {
    this.config = {
      timeout: 30000,
      maxRetries: 3,
      retryDelay: 1000,
      enableDeduplication: true,
      deduplicationWindow: 30000,
      ...config,
    }

    this.httpClient = new HttpClient({
      baseURL: config.baseURL,
      timeout: this.config.timeout!,
      maxRetries: this.config.maxRetries,
      retryDelay: this.config.retryDelay,
      headers: config.headers,
    })

    this.deduplicationManager = new DeduplicationManager(this.config.deduplicationWindow!)
  }

  /**
   * 同步聊天
   */
  async chat(params: ChatParams): Promise<ChatResponse> {
    const enrichedParams = this.enrichParams(params)

    // 请求去重检查
    if (this.config.enableDeduplication) {
      const dedupKey = this.deduplicationManager.generateKey(enrichedParams)
      if (this.deduplicationManager.isDuplicate(dedupKey)) {
        throw new ChatError(
          '请求过于频繁，请稍后再试',
          ChatErrorCode.RATE_LIMITED,
          429
        )
      }
    }

    // 根据模型选择端点
    const endpoint = this.getSyncEndpoint(enrichedParams.model)

    try {
      const response = await this.httpClient.get<string>(endpoint, {
        params: this.buildQueryParams(enrichedParams),
        headers: this.buildHeaders(enrichedParams),
      })

      return this.buildResponse(response.data, enrichedParams)
    } catch (error) {
      throw this.handleError(error)
    }
  }

  /**
   * 流式聊天
   * 返回AsyncIterable<ChatChunk>
   */
  stream(params: ChatParams): StreamResponse {
    const enrichedParams = this.enrichParams(params)
    const requestId = this.generateRequestId()
    const abortController = new AbortController()

    // 存储abort控制器
    this.abortControllers.set(requestId, abortController)

    // 创建AsyncIterable迭代器
    const asyncIterable = this.createStreamIterator(enrichedParams, requestId, abortController)

    // 返回带有abort方法的StreamResponse
    const streamResponse: StreamResponse = {
      [Symbol.asyncIterator]: () => asyncIterable,
      abort: () => {
        abortController.abort()
        this.sseManager.abort(requestId)
        this.abortControllers.delete(requestId)
      },
      aborted: false,
      requestId,
    }

    return streamResponse
  }

  /**
   * 创建流式迭代器（改进版 - 使用事件驱动替代轮询）
   */
  private createStreamIterator(
    params: ChatParams,
    requestId: string,
    abortController: AbortController
  ): AsyncIterator<ChatChunk> {
    const endpoint = this.getStreamEndpoint(params.model)

    // 使用消息队列和 Promise 实现事件驱动
    const messageQueue: ChatChunk[] = []
    let isDone = false
    let error: Error | null = null
    let resolvePromise: ((value: void) => void) | null = null

    // 等待新消息的 Promise
    const waitForMessage = () => new Promise<void>((resolve) => {
      resolvePromise = resolve
    })

    // 解析当前的等待 Promise
    const signalNewMessage = () => {
      if (resolvePromise) {
        resolvePromise()
        resolvePromise = null
      }
    }

    const connection = this.sseManager.connect(requestId, {
      url: `${this.config.baseURL}${endpoint}`,
      params: this.buildQueryParams(params),
      headers: this.buildHeaders(params),
      handlers: {
        onMessage: (chunk) => {
          messageQueue.push(chunk)
          signalNewMessage() // 通知有新消息
        },
        onDone: () => {
          isDone = true
          signalNewMessage() // 通知完成
        },
        onError: (err) => {
          error = err
          signalNewMessage() // 通知错误
        },
      },
    })

    const iterator: AsyncIterator<ChatChunk> = {
      next: async () => {
        try {
          // 如果已经中止，返回done
          if (abortController.signal.aborted) {
            connection.close()
            this.abortControllers.delete(requestId)
            return { done: true, value: undefined }
          }

          // 如果有消息，立即返回
          if (messageQueue.length > 0) {
            const chunk = messageQueue.shift()!
            return { done: false, value: chunk }
          }

          // 如果完成或出错，清理并返回
          if (isDone) {
            connection.close()
            this.abortControllers.delete(requestId)
            return { done: true, value: undefined }
          }

          if (error) {
            connection.close()
            this.abortControllers.delete(requestId)
            throw error
          }

          // 等待新消息（事件驱动，不使用轮询）
          await waitForMessage()

          // 递归调用以获取下一个消息
          return iterator.next()
        } catch (err) {
          // 确保资源被清理
          connection.close()
          this.abortControllers.delete(requestId)
          throw err
        }
      },
    }

    return iterator
  }

  /**
   * 取消请求
   */
  abort(requestId: string): void {
    const controller = this.abortControllers.get(requestId)
    if (controller) {
      controller.abort()
      this.sseManager.abort(requestId)
      this.abortControllers.delete(requestId)
    }
  }

  /**
   * 取消所有请求
   */
  abortAll(): void {
    this.abortControllers.forEach((controller) => {
      controller.abort()
    })
    this.sseManager.abortAll()
    this.abortControllers.clear()
  }

  /**
   * 丰富参数（添加默认值）
   */
  private enrichParams(params: ChatParams): ChatParams {
    const clientId = params.clientId || getClientId()
    let conversationId = params.conversationId

    // 对于RonManus，自动创建conversationId
    if (!conversationId && params.model === 'ronManus') {
      conversationId = getOrCreateConversationId(params.model)
    }

    return {
      ...params,
      conversationId,
      clientId,
    }
  }

  /**
   * 构建查询参数
   */
  private buildQueryParams(params: ChatParams): Record<string, string> {
    const queryParams: Record<string, string> = {
      message: params.message,
    }

    if (params.conversationId) {
      queryParams.conversationId = params.conversationId
    }

    return queryParams
  }

  /**
   * 构建请求头
   */
  private buildHeaders(params: ChatParams): Record<string, string> {
    const headers: Record<string, string> = {
      ...this.config.headers!,
    }

    if (params.clientId) {
      headers['X-Client-ID'] = params.clientId
    }

    return headers
  }

  /**
   * 获取同步端点
   */
  private getSyncEndpoint(model: string): string {
    if (model === 'bookApp') {
      return CHAT_API_ENDPOINTS.bookApp.sync
    }
    throw new Error(`${model}模型不支持同步聊天`)
  }

  /**
   * 获取流式端点
   */
  private getStreamEndpoint(model: string): string {
    if (model === 'bookApp') {
      return CHAT_API_ENDPOINTS.bookApp.stream
    } else if (model === 'ronManus') {
      return CHAT_API_ENDPOINTS.ronManus.chat
    }
    throw new Error(`未知的模型: ${model}`)
  }

  /**
   * 构建响应对象
   */
  private buildResponse(content: string, params: ChatParams): ChatResponse {
    return {
      id: this.generateResponseId(),
      content,
      model: params.model,
      conversationId: params.conversationId || '',
      timestamp: Date.now(),
      metadata: params.metadata,
    }
  }

  /**
   * 处理错误
   */
  private handleError(error: any): ChatError {
    if (error instanceof ChatError) {
      return error
    }

    if (error.code === 'NETWORK_ERROR') {
      return new ChatError(error.message, ChatErrorCode.NETWORK_ERROR)
    }

    if (error.code === 'TIMEOUT') {
      return new ChatError(error.message, ChatErrorCode.TIMEOUT)
    }

    return new ChatError(
      error.message || '未知错误',
      ChatErrorCode.UNKNOWN_ERROR,
      error.statusCode
    )
  }

  /**
   * 生成请求ID
   */
  private generateRequestId(): string {
    return `req_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`
  }

  /**
   * 生成响应ID
   */
  private generateResponseId(): string {
    return `resp_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`
  }

  /**
   * 清理资源
   */
  destroy(): void {
    this.abortAll()
    this.deduplicationManager.clear()
  }
}

/**
 * 创建ChatClient实例
 */
export function createChatClient(config: ChatClientConfig): ChatClient {
  return new ChatClient(config)
}

/**
 * 默认ChatClient实例
 */
let defaultClient: ChatClient | null = null

/**
 * 获取默认ChatClient实例
 */
export function getDefaultChatClient(): ChatClient {
  if (!defaultClient) {
    defaultClient = createChatClient({
      baseURL: API_ENDPOINTS.BASE_URL || 'http://localhost:8081/api',
    })
  }
  return defaultClient
}
