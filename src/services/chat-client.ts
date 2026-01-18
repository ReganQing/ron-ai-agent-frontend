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
  SystemStats,
  StreamImplementation,
} from '@/types/chat'
import { ChatError, ChatErrorCode } from '@/types/chat'

/**
 * API端点配置
 */
const CHAT_API_ENDPOINTS = {
  bookApp: {
    stream: API_ENDPOINTS.BOOK_APP.STREAM_CHAT_EMITTER, // 增强流式接口（默认）
    streamBasic: API_ENDPOINTS.BOOK_APP.STREAM_CHAT,    // 基础流式接口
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
  private cleanupInterval: ReturnType<typeof setInterval> | null = null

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

    // 存储清理间隔ID以便后续清理
    this.cleanupInterval = (this.deduplicationManager as any).cleanupInterval || null
  }

  /**
   * 销毁客户端实例，清理所有资源
   */
  destroy(): void {
    // 取消所有进行中的请求
    this.abortAll()

    // 清理去重管理器的定时器
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval)
      this.cleanupInterval = null
    }

    // 清理去重管理器
    this.deduplicationManager.clear()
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
   *
   * 支持自动降级机制：
   * - 当 enableFallback 为 true（默认）时，如果首选流式接口失败，
   *   会自动尝试备用接口（仅对 bookApp 模型生效）
   * - 例如：`emitter` 接口失败时会自动降级到 `basic` 接口
   *
   * @param params - 聊天参数
   * @returns 流式响应对象，支持 AsyncIterable 迭代和取消操作
   */
  stream(params: ChatParams): StreamResponse {
    const enrichedParams = this.enrichParams(params)
    const requestId = this.generateRequestId()
    const abortController = new AbortController()

    // 存储abort控制器
    this.abortControllers.set(requestId, abortController)

    // 确定首选实现
    const preferredImpl = enrichedParams.streamImplementation || 'emitter'
    // 默认启用自动降级
    const enableFallback = enrichedParams.enableFallback !== false

    // 创建AsyncIterable迭代器（传入降级参数）
    const asyncIterable = this.createStreamIterator(
      enrichedParams,
      requestId,
      abortController,
      preferredImpl,
      enableFallback
    )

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
   * 创建流式迭代器（改进版 - 使用事件驱动替代轮询，支持自动降级）
   *
   * @param params - 聊天参数
   * @param requestId - 请求ID
   * @param abortController - 中止控制器
   * @param preferredImpl - 首选流式实现
   * @param enableFallback - 是否启用自动降级
   * @returns 异步迭代器
   */
  private createStreamIterator(
    params: ChatParams,
    requestId: string,
    abortController: AbortController,
    preferredImpl: string,
    enableFallback: boolean
  ): AsyncIterator<ChatChunk> {
    const endpoint = this.getStreamEndpoint(params.model, params)

    // 使用消息队列和 Promise 实现事件驱动
    const messageQueue: ChatChunk[] = []
    let isDone = false
    let error: Error | null = null
    let resolvePromise: ((value: void) => void) | null = null
    let hasFallenBack = false // 是否已经尝试过降级
    let connectionRef: ReturnType<typeof this.sseManager.connect> | null = null // 连接引用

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

    // 尝试降级到基础接口
    const tryFallback = async () => {
      if (!enableFallback || hasFallenBack || preferredImpl !== 'emitter' || params.model !== 'bookApp') {
        return false
      }

      console.warn('⚠️ Emitter 接口失败，尝试降级到基础流式接口...')

      // 标记已尝试降级，避免重复降级
      hasFallenBack = true

      // 清理旧连接
      if (connectionRef) {
        connectionRef.close()
      }

      // 创建新的连接，使用基础接口
      const basicEndpoint = CHAT_API_ENDPOINTS.bookApp.streamBasic
      const fallbackConnection = this.sseManager.connect(`${requestId}_fallback`, {
        url: `${this.config.baseURL}${basicEndpoint}`,
        params: this.buildQueryParams(params),
        headers: this.buildHeaders(params),
        handlers: {
          onMessage: (chunk) => {
            messageQueue.push(chunk)
            signalNewMessage()
          },
          onDone: () => {
            isDone = true
            signalNewMessage()
          },
          onError: (err) => {
            error = err
            signalNewMessage()
          },
        },
      })

      // 更新连接引用
      connectionRef = fallbackConnection

      console.log('✅ 已成功降级到基础流式接口')
      return true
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
        onError: async (err) => {
          // 尝试降级
          const fallbackSuccess = await tryFallback()
          if (!fallbackSuccess) {
            error = err
            signalNewMessage() // 通知错误
          }
        },
      },
    })

    // 保存连接引用
    connectionRef = connection

    const iterator: AsyncIterator<ChatChunk> = {
      next: async () => {
        try {
          // 如果已经中止，返回done
          if (abortController.signal.aborted) {
            connectionRef?.close()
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
            connectionRef?.close()
            this.abortControllers.delete(requestId)
            return { done: true, value: undefined }
          }

          if (error) {
            connectionRef?.close()
            this.abortControllers.delete(requestId)
            throw error
          }

          // 等待新消息（事件驱动，不使用轮询）
          await waitForMessage()

          // 递归调用以获取下一个消息
          return iterator.next()
        } catch (err) {
          // 确保资源被清理
          connectionRef?.close()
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
   *
   * @param model - AI模型
   * @param params - 聊天参数（用于确定流式实现选项）
   * @returns 流式端点路径
   */
  private getStreamEndpoint(model: string, params?: ChatParams): string {
    if (model === 'bookApp') {
      const implementation = params?.streamImplementation || 'emitter'

      // 如果明确指定使用基础接口
      if (implementation === 'basic') {
        return CHAT_API_ENDPOINTS.bookApp.streamBasic
      }

      // 默认使用增强接口（emitter 或 auto）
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
   * 清理系统缓存
   *
   * 调用后端API清理系统中的所有缓存数据
   *
   * @returns 返回操作结果，包含成功状态和消息
   * @throws {ChatError} 当网络错误、超时或服务器错误时抛出
   *
   * @example
   * ```typescript
   * const result = await client.clearCache()
   * if (result.success) {
   *   console.log('缓存已清理:', result.message)
   * }
   * ```
   */
  async clearCache(): Promise<{ success: boolean; message: string }> {
    try {
      const response = await this.httpClient.post<{ success: boolean; message: string }>(
        API_ENDPOINTS.MANAGEMENT.CLEAR_CACHE,
        undefined,
        {
          headers: this.buildHeaders({}),
        }
      )
      return response.data
    } catch (error) {
      throw this.handleError(error)
    }
  }

  /**
   * 重置指定客户端的限流计数器
   *
   * 调用后端API重置特定客户端的请求限流计数
   *
   * @param clientId - 客户端ID（路径参数）
   * @throws {ChatError} 当网络错误、超时或服务器错误时抛出
   * @throws {ChatError} 当参数无效时抛出 INVALID_PARAMS 错误
   *
   * @example
   * ```typescript
   * await client.resetRateLimit('client_1234567890_abc')
   * console.log('限流计数已重置')
   * ```
   */
  async resetRateLimit(clientId: string): Promise<void> {
    if (!clientId || typeof clientId !== 'string') {
      throw new ChatError(
        '客户端ID不能为空',
        ChatErrorCode.INVALID_PARAMS
      )
    }

    // 可选：验证 clientId 格式
    if (!clientId.startsWith('client_')) {
      throw new ChatError(
        '客户端ID格式无效，应以 "client_" 开头',
        ChatErrorCode.INVALID_PARAMS
      )
    }

    try {
      const endpoint = `${API_ENDPOINTS.MANAGEMENT.RESET_RATE_LIMIT}/${encodeURIComponent(clientId)}`
      await this.httpClient.post(endpoint, undefined, {
        headers: this.buildHeaders({}),
      })
    } catch (error) {
      throw this.handleError(error)
    }
  }

  /**
   * 获取系统统计信息
   *
   * 调用后端API获取请求去重、限流和缓存的统计信息
   *
   * @returns 系统统计信息对象，包含请求数量、去重命中次数、缓存命中次数等
   * @throws {ChatError} 当网络错误、超时或服务器错误时抛出
   *
   * @example
   * ```typescript
   * const stats = await client.getStats()
   * console.log('请求数量:', stats.requestCount)
   * console.log('去重命中:', stats.deduplicationHits)
   * console.log('缓存命中:', stats.cacheHits)
   * console.log('限流触发:', stats.rateLimitHits)
   * console.log('平均响应时间:', stats.averageResponseTime)
   * ```
   */
  async getStats(): Promise<SystemStats> {
    try {
      const response = await this.httpClient.get<Partial<SystemStats>>(
        API_ENDPOINTS.MANAGEMENT.STATS,
        {
          headers: this.buildHeaders({}),
        }
      )

      // 提供默认值以确保数据完整性
      return {
        requestCount: response.data.requestCount ?? 0,
        deduplicationHits: response.data.deduplicationHits ?? 0,
        cacheHits: response.data.cacheHits ?? 0,
        rateLimitHits: response.data.rateLimitHits ?? 0,
        averageResponseTime: response.data.averageResponseTime ?? 0,
      }
    } catch (error) {
      throw this.handleError(error)
    }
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
