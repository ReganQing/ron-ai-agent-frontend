/**
 * 聊天Composable
 * 封装聊天逻辑，方便在Vue组件中使用
 */

import { ref, shallowRef } from 'vue'
import { getDefaultChatClient } from '@/services/chat-client'
import type { ChatParams, ChatMessage, ChatError, ChatModel } from '@/types/chat'

/**
 * 聊天状态
 */
interface ChatState {
  isLoading: boolean
  isStreaming: boolean
  error: ChatError | null
  currentMessage: string
  abortController: {
    abort: () => void
    aborted: boolean
    requestId: string
  } | null
}

/**
 * useChat返回值
 */
export interface UseChatReturn {
  // 状态
  isLoading: boolean
  isStreaming: boolean
  error: ChatError | null
  currentMessage: string

  // 方法
  sendMessage: (message: string, model: ChatModel, conversationId?: string) => Promise<ChatMessage>
  streamMessage: (message: string, model: ChatModel, conversationId?: string) => Promise<void>
  cancelStreaming: () => void

  // 工具方法
  clearError: () => void
  clearCurrentMessage: () => void
}

/**
 * 聊天Composable
 */
export function useChat(): UseChatReturn {
  const chatClient = getDefaultChatClient()

  // 状态
  const isLoading = ref(false)
  const isStreaming = ref(false)
  const error = shallowRef<ChatError | null>(null)
  const currentMessage = ref('')
  const abortController = shallowRef<ChatState['abortController']>(null)

  /**
   * 发送消息（同步模式）
   */
  const sendMessage = async (
    message: string,
    model: ChatModel,
    conversationId?: string
  ): Promise<ChatMessage> => {
    // 重置状态
    error.value = null
    isLoading.value = true
    currentMessage.value = ''

    try {
      const params: ChatParams = {
        message,
        model,
        conversationId,
      }

      const response = await chatClient.chat(params)

      // 构建消息对象
      const chatMessage: ChatMessage = {
        id: response.id,
        role: 'assistant',
        content: response.content,
        timestamp: response.timestamp,
        usage: response.usage,
      }

      return chatMessage
    } catch (err) {
      // 改进错误处理：提供用户友好的错误信息
      const chatError = err as ChatError
      error.value = chatError

      // 根据错误类型提供不同的处理
      if (chatError.code === 'RATE_LIMIT_EXCEEDED') {
        console.warn('请求过于频繁，请稍后再试')
      } else if (chatError.code === 'NETWORK_ERROR') {
        console.warn('网络错误，请检查网络连接')
      } else {
        console.error('发送消息失败:', chatError.message)
      }

      // 重置当前消息
      currentMessage.value = ''

      throw err
    } finally {
      isLoading.value = false
    }
  }

  /**
   * 流式发送消息
   */
  const streamMessage = async (
    message: string,
    model: ChatModel,
    conversationId?: string
  ): Promise<void> => {
    // 重置状态
    error.value = null
    isStreaming.value = true
    currentMessage.value = ''

    try {
      const params: ChatParams = {
        message,
        model,
        conversationId,
        stream: true,
      }

      // 开始流式响应
      const stream = chatClient.stream(params)

      // 保存abort控制器
      abortController.value = {
        abort: () => stream.abort(),
        aborted: stream.aborted,
        requestId: stream.requestId,
      }

      // 逐块读取
      for await (const chunk of stream) {
        if (stream.aborted) {
          break
        }

        // 累积消息内容
        currentMessage.value = chunk.content
      }
    } catch (err) {
      // 改进错误处理：提供更好的状态恢复
      const chatError = err as ChatError
      error.value = chatError

      // 根据错误类型提供不同的处理
      if (chatError.code === 'RATE_LIMIT_EXCEEDED') {
        console.warn('请求过于频繁，请稍后再试')
      } else if (chatError.code === 'NETWORK_ERROR') {
        console.warn('网络错误，请检查网络连接')
      } else if (chatError.code === 'STREAM_ABORTED') {
        console.info('流式响应已取消')
      } else {
        console.error('流式消息失败:', chatError.message)
      }

      // 重置状态
      currentMessage.value = ''
      isStreaming.value = false
      abortController.value = null

      throw err
    } finally {
      isStreaming.value = false
      abortController.value = null
    }
  }

  /**
   * 取消流式响应
   */
  const cancelStreaming = (): void => {
    if (abortController.value && !abortController.value.aborted) {
      abortController.value.abort()
      isStreaming.value = false
      abortController.value = null
    }
  }

  /**
   * 清除错误
   */
  const clearError = (): void => {
    error.value = null
  }

  /**
   * 清除当前消息
   */
  const clearCurrentMessage = (): void => {
    currentMessage.value = ''
  }

  return {
    // 状态
    isLoading,
    isStreaming,
    error,
    currentMessage,

    // 方法
    sendMessage,
    streamMessage,
    cancelStreaming,

    // 工具方法
    clearError,
    clearCurrentMessage,
  }
}

/**
 * 带有会话管理的聊天Composable
 */
export function useChatWithConversation() {
  const {
    isLoading,
    isStreaming,
    error,
    currentMessage,
    sendMessage,
    streamMessage,
    cancelStreaming,
    clearError,
    clearCurrentMessage,
  } = useChat()

  // 当前会话ID
  const currentConversationId = ref<string | null>(null)
  const currentModel = ref<ChatModel>('bookApp')

  /**
   * 发送消息（使用当前会话）
   */
  const sendMessageToConversation = async (message: string): Promise<ChatMessage> => {
    const response = await sendMessage(
      message,
      currentModel.value,
      currentConversationId.value || undefined
    )

    // 更新会话ID
    if (!currentConversationId.value) {
      currentConversationId.value = response.id
    }

    return response
  }

  /**
   * 流式发送消息（使用当前会话）
   */
  const streamMessageToConversation = async (message: string): Promise<void> => {
    await streamMessage(
      message,
      currentModel.value,
      currentConversationId.value || undefined
    )
  }

  /**
   * 切换模型
   */
  const switchModel = (model: ChatModel): void => {
    currentModel.value = model
    // 切换模型时清除当前会话
    currentConversationId.value = null
  }

  /**
   * 新建会话
   */
  const newConversation = (): void => {
    currentConversationId.value = null
    currentMessage.value = ''
    error.value = null
  }

  /**
   * 加载会话
   */
  const loadConversation = (conversationId: string): void => {
    currentConversationId.value = conversationId
  }

  return {
    // 状态
    isLoading: isLoading.value,
    isStreaming: isStreaming.value,
    error: error.value,
    currentMessage: currentMessage.value,
    currentConversationId: currentConversationId.value,
    currentModel: currentModel.value,

    // 方法
    sendMessageToConversation,
    streamMessageToConversation,
    cancelStreaming,
    switchModel,
    newConversation,
    loadConversation,
    clearError,
    clearCurrentMessage,
  }
}
