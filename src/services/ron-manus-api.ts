import type {
  RonManusChatRequest,
  ApiResponse,
  StreamingOptions,
  SSEEvent,
  ToolCall,
  RequestConfig,
} from '@/types'
import { BaseApiService } from './base-api'
import { API_ENDPOINTS } from '@/utils/constants'
import { globalRequestManager } from '@/utils/request-manager'

export class RonManusApiService extends BaseApiService {
  private currentEventSourceKey: string | null = null

  // Chat with RonManus using Server-Sent Events
  async chat(
    request: RonManusChatRequest,
    options: StreamingOptions = {},
  ): Promise<{ cancel: () => void; eventSource: EventSource }> {
    // 生成唯一的EventSource键
    const eventSourceKey = `ronmanus_chat_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

    // 取消现有的连接
    if (this.currentEventSourceKey) {
      console.log('Cancelling previous RonManus EventSource')
      globalRequestManager.cancelSimilarRequests('ronmanus_chat')
      this.currentEventSourceKey = null
    }

    console.log('Starting RonManus chat with:', request)

    // 使用增强的EventSource创建方法
    const enhancedEventSource = globalRequestManager.createEnhancedEventSource(
      `${this.baseURL}${API_ENDPOINTS.RON_MANUS.CHAT}`,
      {
        message: request.message,
        _req_timestamp: Date.now(),
        _req_id: Math.random().toString(36).substr(2, 9)
      },
      {
        eventSourceKey,
        enableDeduplication: true,
        onClose: () => {
          console.log(`RonManus connection closed: ${eventSourceKey}`)
          if (this.currentEventSourceKey === eventSourceKey) {
            this.currentEventSourceKey = null
          }
          options.onComplete?.()
        },
        onError: (error) => {
          console.error(`RonManus connection error: ${eventSourceKey}`, error)
          options.onError?.(error as Error)
          if (this.currentEventSourceKey === eventSourceKey) {
            this.currentEventSourceKey = null
          }
        }
      }
    )

    // 添加消息处理器
    let buffer = ''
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

        if (messageContent && messageContent !== '[DONE]' && messageContent.trim()) {
          console.log('RonManus data received:', messageContent.substring(0, 100))
          buffer += messageContent
          options.onMessage?.(messageContent)
        } else if (messageContent === '[DONE]') {
          console.log('RonManus stream completed')
          options.onComplete?.()
        }
      } catch (error) {
        console.error('Error processing RonManus data:', error)
        options.onError?.(error as Error)
      }
    })

    // 存储当前EventSource键
    this.currentEventSourceKey = eventSourceKey

    return {
      cancel: () => {
        console.log(`Cancelling RonManus EventSource: ${eventSourceKey}`)
        enhancedEventSource.close()
        if (this.currentEventSourceKey === eventSourceKey) {
          this.currentEventSourceKey = null
        }
        console.log('RonManus EventSource cancelled successfully')
      },
      eventSource: enhancedEventSource.eventSource,
    }
  }

  
  // Get available tools information
  async getAvailableTools(): Promise<
    ApiResponse<{
      tools: Array<{
        name: string
        description: string
        parameters: Record<string, any>
      }>
    }>
  > {
    return this.get('/ai/RonManus/tools')
  }

  // Get RonManus agent status
  async getAgentStatus(): Promise<
    ApiResponse<{
      status: 'idle' | 'thinking' | 'acting' | 'error'
      currentStep?: number
      maxSteps: number
      activeTools: string[]
    }>
  > {
    return this.get('/ai/RonManus/status')
  }

  // Cancel current execution (if supported)
  async cancelExecution(): Promise<ApiResponse<void>> {
    return this.post('/ai/RonManus/cancel')
  }

  // Reset agent state
  async resetAgent(): Promise<ApiResponse<void>> {
    return this.post('/ai/RonManus/reset')
  }

  // Get execution history
  async getExecutionHistory(conversationId?: string): Promise<
    ApiResponse<
      Array<{
        id: string
        message: string
        response: string
        toolCalls: ToolCall[]
        timestamp: Date
        duration: number
      }>
    >
  > {
    const params = conversationId ? { conversationId } : {}
    return this.get('/ai/RonManus/history', params)
  }

  // Enhanced chat with step-by-step execution tracking
  async chatWithSteps(
    request: RonManusChatRequest,
    options: StreamingOptions & {
      onStep?: (step: number, totalSteps: number, action: string) => void
      onThinking?: (content: string) => void
    } = {},
  ): Promise<{ cancel: () => void; eventSource: EventSource }> {
    return this.chat(request, {
      ...options,
      onToolCall: (toolCall) => {
        // Handle step information
        if (toolCall.name === 'step_info' && options.onStep) {
          const stepData = toolCall.result as any
          options.onStep(
            stepData.currentStep || 1,
            stepData.maxSteps || 10,
            stepData.action || 'Processing',
          )
        }

        // Handle thinking updates
        if (toolCall.name === 'thinking' && options.onThinking) {
          const thinkingContent = toolCall.arguments?.content || 'Thinking...'
          options.onThinking(thinkingContent)
        }

        // Call original tool callback
        options.onToolCall?.(toolCall)
      },
    })
  }

  // Validate message before sending
  validateMessage(message: string): { isValid: boolean; error?: string } {
    if (!message || message.trim().length === 0) {
      return { isValid: false, error: 'Message cannot be empty' }
    }

    if (message.length > 4000) {
      return { isValid: false, error: 'Message is too long (max 4000 characters)' }
    }

    // Check for potentially harmful content (basic validation)
    const harmfulPatterns = [
      /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
      /javascript:/gi,
      /on\w+\s*=/gi,
    ]

    for (const pattern of harmfulPatterns) {
      if (pattern.test(message)) {
        return { isValid: false, error: 'Message contains potentially unsafe content' }
      }
    }

    return { isValid: true }
  }

  // Generate conversation ID for RonManus
  generateConversationId(): string {
    return `ronmanus_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  // Robust chat with automatic retry
  async robustChat(
    request: RonManusChatRequest,
    options: StreamingOptions = {},
    maxRetries: number = 3,
  ): Promise<{ cancel: () => void; eventSource: EventSource }> {
    let currentAttempt = 1
    let retryTimeoutId: ReturnType<typeof setTimeout> | null = null
    let isCancelled = false
    let currentStreamResult: { cancel: () => void; eventSource: EventSource } | null = null

    const attemptChat = async (): Promise<{ cancel: () => void; eventSource: EventSource }> => {
      if (isCancelled) {
        throw new Error('Stream was cancelled')
      }

      console.log(`RonManus robust chat attempt ${currentAttempt}/${maxRetries}`, request)

      try {
        // Validate message before sending
        const validation = this.validateMessage(request.message)
        if (!validation.isValid) {
          const error = new Error(validation.error!)
          options.onError?.(error)
          throw error
        }

        const result = await this.chat(request, {
          ...options,
          onError: (error) => {
            if (currentAttempt < maxRetries && !isCancelled) {
              console.warn(
                `Chat attempt ${currentAttempt} failed, retrying in ${1000 * currentAttempt}ms...`,
                error,
              )
              currentAttempt++
              retryTimeoutId = setTimeout(attemptChat, 1000 * (currentAttempt - 1))
            } else if (!isCancelled) {
              console.error(`Chat failed after ${currentAttempt} attempts`, error)
              options.onError?.(error)
            }
          },
        })

        currentStreamResult = result
        return result
      } catch (error) {
        if (currentAttempt < maxRetries && !isCancelled) {
          console.warn(
            `Chat attempt ${currentAttempt} failed with exception, retrying in ${1000 * currentAttempt}ms...`,
            error,
          )
          currentAttempt++
          retryTimeoutId = setTimeout(attemptChat, 1000 * (currentAttempt - 1))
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
              console.log('RonManus robust chat retry cancelled')
            },
            eventSource: {} as EventSource, // This will be replaced by the actual eventSource in the next attempt
          }
        } else if (!isCancelled) {
          console.error(`Chat failed after ${currentAttempt} attempts with exception`, error)
          options.onError?.(error as Error)
          throw error
        } else {
          throw new Error('Stream was cancelled')
        }
      }
    }

    const initialResult = await attemptChat()

    // Enhance the cancel function to handle retry cleanup
    const originalCancel = initialResult.cancel
    initialResult.cancel = () => {
      isCancelled = true
      if (retryTimeoutId) {
        clearTimeout(retryTimeoutId)
        retryTimeoutId = null
      }
      originalCancel()
      console.log('RonManus robust chat cancelled')
    }

    return initialResult
  }
}

// Create singleton instance
export const ronManusApi = new RonManusApiService()
