import type {
  BookAppSyncRequest,
  BookAppStreamRequest,
  ApiResponse,
  StreamingOptions,
  SSEEvent,
  RequestConfig,
} from '@/types'
import { BaseApiService } from './base-api'
import { API_ENDPOINTS } from '@/utils/constants'
import { globalRequestManager } from '@/utils/request-manager'

export class BookAppApiService extends BaseApiService {
  private currentEventSourceKey: string | null = null

  // Synchronous chat endpoint
  async syncChat(request: BookAppSyncRequest): Promise<ApiResponse<string>> {
    console.log('BookApp sync chat request:', request)
    return this.get<string>(API_ENDPOINTS.BOOK_APP.SYNC_CHAT, {
      message: request.message,
      conversationId: request.conversationId,
      _enableDeduplication: true, // 启用去重，不添加时间戳
    }, {
      deduplicationTime: 2000, // 同步请求使用2秒防重复时间
      enableDeduplication: true
    })
  }

  /**
   * 统一的流式聊天接口
   * 默认使用SSE_EMITTER接口，更稳定可靠
   */
  async streamChat(
    request: BookAppStreamRequest,
    options: StreamingOptions & {
      useFlux?: boolean  // 可选择使用Flux接口（默认使用SSE_EMITTER）
    } = {},
  ): Promise<{ cancel: () => void; eventSource: EventSource }> {
    const { useFlux = false, ...streamingOptions } = options
    const endpoint = useFlux
      ? API_ENDPOINTS.BOOK_APP.STREAM_CHAT
      : API_ENDPOINTS.BOOK_APP.STREAM_CHAT_EMITTER

    // 生成稳定的EventSource键，用于去重
    const eventSourceKey = `bookapp_stream_${request.conversationId}`

    // 取消现有的连接
    if (this.currentEventSourceKey) {
      console.log('Cancelling previous BookApp EventSource')
      globalRequestManager.cancelSimilarRequests(`bookapp_stream_${request.conversationId}`)
      this.currentEventSourceKey = null
    }

    console.log(`Starting BookApp stream chat (${useFlux ? 'Flux' : 'SSE_Emitter'}):`, request)

    // 使用增强的EventSource创建方法
    const enhancedEventSource = globalRequestManager.createEnhancedEventSource(
      `${this.baseURL}${endpoint}`,
      {
        message: request.message,
        conversationId: request.conversationId,
        _enableDeduplication: true  // 启用去重，不添加时间戳
      },
      {
        eventSourceKey,
        enableDeduplication: true,
        onClose: () => {
          console.log(`BookApp stream connection closed: ${eventSourceKey}`)
          if (this.currentEventSourceKey === eventSourceKey) {
            this.currentEventSourceKey = null
          }
          streamingOptions.onComplete?.()
        },
        onError: (error) => {
          console.error(`BookApp stream connection error: ${eventSourceKey}`, error)
          streamingOptions.onError?.(error as Error)
          if (this.currentEventSourceKey === eventSourceKey) {
            this.currentEventSourceKey = null
          }
        }
      }
    )

    // 添加消息处理器
    enhancedEventSource.addHandler((data) => {
      try {
        // 处理不同格式的响应数据
        let messageContent = ''

        if (typeof data === 'string') {
          messageContent = data
        } else if (data.data) {
          // ServerSentEvent 格式
          messageContent = data.data
        } else if (typeof data === 'object') {
          messageContent = JSON.stringify(data)
        }

        // 过滤掉控制消息
        if (messageContent && messageContent !== '[DONE]' && messageContent.trim()) {
          console.log('BookApp stream data received:', messageContent.substring(0, 100))
          streamingOptions.onMessage?.(messageContent)
        } else if (messageContent === '[DONE]') {
          console.log('BookApp stream completed')
          streamingOptions.onComplete?.()
        }
      } catch (error) {
        console.error('Error processing BookApp stream data:', error)
        streamingOptions.onError?.(error as Error)
      }
    })

    // 存储当前EventSource键
    this.currentEventSourceKey = eventSourceKey

    return {
      cancel: () => {
        console.log(`Cancelling BookApp EventSource: ${eventSourceKey}`)
        enhancedEventSource.close()
        if (this.currentEventSourceKey === eventSourceKey) {
          this.currentEventSourceKey = null
        }
        console.log('BookApp EventSource cancelled successfully')
      },
      eventSource: enhancedEventSource.eventSource,
    }
  }

  /**
   * 保留旧方法以向后兼容，但内部使用统一接口
   * @deprecated 请使用 streamChat 方法，并设置 useFlux: true
   */
  async streamChatWithFlux(
    request: BookAppStreamRequest,
    options: StreamingOptions = {},
  ): Promise<{ cancel: () => void; eventSource: EventSource }> {
    return this.streamChat(request, { ...options, useFlux: true })
  }

  /**
   * 保留旧方法以向后兼容，但内部使用统一接口
   * @deprecated 请直接使用 streamChat 方法
   */
  async streamChatWithEmitter(
    request: BookAppStreamRequest,
    options: StreamingOptions = {},
  ): Promise<{ cancel: () => void; eventSource: EventSource }> {
    return this.streamChat(request, { ...options, useFlux: false })
  }

  
  // Health check specific to BookApp service
  async checkBookAppHealth(): Promise<ApiResponse<{ status: string; model: string }>> {
    return this.get<{ status: string; model: string }>('/ai/book/health', undefined, {
      enableDeduplication: false // Health check不使用去重
    })
  }

  // Get conversation history (if backend supports it)
  async getConversationHistory(conversationId: string): Promise<ApiResponse<any[]>> {
    return this.get<any[]>(`/ai/book/conversation/${conversationId}`, undefined, {
      enableDeduplication: true
    })
  }

  // Delete conversation (if backend supports it)
  async deleteConversation(conversationId: string): Promise<ApiResponse<void>> {
    return this.delete<void>(`/ai/book/conversation/${conversationId}`)
  }

  // Export conversation (if backend supports it)
  async exportConversation(conversationId: string): Promise<ApiResponse<string>> {
    return this.get<string>(`/ai/book/conversation/${conversationId}/export`, undefined, {
      enableDeduplication: true
    })
  }

  // Get model information
  async getModelInfo(): Promise<
    ApiResponse<{
      name: string
      version: string
      capabilities: string[]
      limits: {
        maxMessageLength: number
        maxConversationLength: number
        timeout: number
      }
    }>
  > {
    return this.get('/ai/book/model/info', undefined, {
      enableDeduplication: false // 模型信息不使用去重
    })
  }

  // Validate conversation ID format
  private validateConversationId(conversationId: string): boolean {
    // Basic validation - adjust based on your requirements
    return /^[a-zA-Z0-9-_]{1,50}$/.test(conversationId)
  }

  // Generate a new conversation ID
  generateConversationId(): string {
    return `bookapp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  /**
   * 增强的流式聊天，包含重试逻辑
   * 使用内置的去重和重试机制，更可靠
   */
  async robustStreamChat(
    request: BookAppStreamRequest,
    options: StreamingOptions = {},
    maxRetries: number = 3,
  ): Promise<{ cancel: () => void; eventSource: EventSource }> {
    let currentAttempt = 1
    let retryTimeoutId: ReturnType<typeof setTimeout> | null = null
    let isCancelled = false
    let currentStreamResult: { cancel: () => void; eventSource: EventSource } | null = null

    const attemptStream = async (): Promise<{ cancel: () => void; eventSource: EventSource }> => {
      if (isCancelled) {
        throw new Error('Stream was cancelled')
      }

      console.log(`BookApp robust stream attempt ${currentAttempt}/${maxRetries}`, request)

      try {
        const result = await this.streamChat(request, {
          ...options,
          onError: (error) => {
            if (currentAttempt < maxRetries && !isCancelled) {
              console.warn(
                `Stream attempt ${currentAttempt} failed, retrying in ${1000 * currentAttempt}ms...`,
                error,
              )
              currentAttempt++
              retryTimeoutId = setTimeout(attemptStream, 1000 * (currentAttempt - 1))
            } else if (!isCancelled) {
              console.error(`Stream failed after ${currentAttempt} attempts`, error)
              options.onError?.(error)
            }
          },
        })

        currentStreamResult = result
        return result
      } catch (error) {
        if (currentAttempt < maxRetries && !isCancelled) {
          console.warn(
            `Stream attempt ${currentAttempt} failed with exception, retrying in ${1000 * currentAttempt}ms...`,
            error,
          )
          currentAttempt++
          retryTimeoutId = setTimeout(attemptStream, 1000 * (currentAttempt - 1))
          // Return a placeholder cancel function for this attempt
          return {
            cancel: () => {
              isCancelled = true
              if (retryTimeoutId) {
                clearTimeout(retryTimeoutId)
                retryTimeoutId = null
              }
              if (currentStreamResult) {
                currentStreamResult.cancel()
              }
              console.log('BookApp robust stream retry cancelled')
            },
            eventSource: {} as EventSource, // This will be replaced by the actual eventSource in the next attempt
          }
        } else if (!isCancelled) {
          console.error(`Stream failed after ${currentAttempt} attempts with exception`, error)
          options.onError?.(error as Error)
          throw error
        } else {
          throw new Error('Stream was cancelled')
        }
      }
    }

    const initialResult = await attemptStream()

    // Enhance the cancel function to handle retry cleanup
    const originalCancel = initialResult.cancel
    initialResult.cancel = () => {
      isCancelled = true
      if (retryTimeoutId) {
        clearTimeout(retryTimeoutId)
        retryTimeoutId = null
      }
      originalCancel()
      console.log('BookApp robust stream cancelled')
    }

    return initialResult
  }
}

// Create singleton instance
export const bookAppApi = new BookAppApiService()
