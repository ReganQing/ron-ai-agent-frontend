/**
 * 聊天状态管理 Store（协调层）
 * 协调其他 Store，提供统一的聊天接口
 * 遵循单一职责原则，作为协调层而非数据层
 */

import { defineStore } from 'pinia'
import { computed, nextTick } from 'vue'
import type { ChatMessage, ChatModel, LoadingState, Conversation } from '@/types'
import { ChatError } from '@/types/chat'
import { useConversationStore } from './conversation-store'
import { useMessageStore } from './message-store'
import { useStreamingStore } from './streaming-store'
import { usePersistenceStore } from './persistence-store'
import { getDefaultChatClient } from '@/services/chat-client'
import { getOrCreateConversationId } from '@/utils/conversation-manager'
import { getClientId } from '@/utils/client-id-generator'
import { errorHandler } from '@/utils/error-handler'

export const useChatStore = defineStore('chat', () => {
  // 获取各个 Store
  const conversationStore = useConversationStore()
  const messageStore = useMessageStore()
  const streamingStore = useStreamingStore()
  const persistenceStore = usePersistenceStore()

  // 获取 ChatClient 实例
  const chatClient = getDefaultChatClient()

  // ============ 计算属性（从各个 Store 派生） ============

  const currentConversationId = computed(() => conversationStore.currentConversationId)
  const currentConversation = computed(() => conversationStore.currentConversation)
  const currentMessages = computed(() => {
    if (!currentConversation.value) return []
    return messageStore.getConversationMessages(currentConversation.value)
  })
  const allConversations = computed(() => conversationStore.allConversations)

  // 向后兼容：conversations 别名
  const conversations = computed(() => allConversations.value)
  const isLoading = computed<LoadingState>(() => streamingStore.isLoading)
  const streamingMessage = computed(() => streamingStore.streamingMessage)
  const activeToolCalls = computed(() => streamingStore.activeToolCalls)
  const error = computed(() => streamingStore.error)
  const hasActiveStreaming = computed(() => streamingStore.hasActiveStreaming)
  const conversationTitle = computed(() => {
    if (!currentConversation.value) return '新对话'
    return conversationStore.getConversationTitle(currentConversation.value)
  })

  // ============ 会话管理 ============

  /**
   * 创建新会话
   */
  const createConversation = (model: ChatModel = 'ronManus'): string => {
    const id = conversationStore.createConversation(model)
    saveToStorage()
    return id
  }

  /**
   * 设置当前会话
   */
  const setCurrentConversation = (id: string | null) => {
    conversationStore.setCurrentConversation(id)
    if (id) {
      persistenceStore.saveCurrentConversation(id)
    }
  }

  /**
   * 删除会话
   */
  const deleteConversation = (id: string) => {
    conversationStore.deleteConversation(id)
    saveToStorage()
  }

  /**
   * 更新会话标题
   */
  const updateConversationTitle = (id: string, title: string) => {
    conversationStore.updateConversationTitle(id, title)
    saveToStorage()
  }

  /**
   * 清空会话消息
   */
  const clearConversation = (id: string) => {
    const conversation = conversationStore.conversationById(id)
    if (conversation) {
      messageStore.clearConversationMessages(conversation)
      conversationStore.touchConversation(id)
      saveToStorage()
    }
  }

  /**
   * 清空所有会话
   */
  const clearAllConversations = () => {
    conversationStore.clearAllConversations()
    persistenceStore.clearConversations()
  }

  /**
   * 导出会话数据
   */
  const exportConversations = () => {
    const conversationsMap = new Map(
      conversationStore.allConversations.map((conv) => [conv.id, conv])
    )
    return persistenceStore.exportData(conversationsMap)
  }

  /**
   * 导入会话数据
   */
  const importConversations = (file: File): Promise<number> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()

      reader.onload = () => {
        try {
          const conversations = persistenceStore.importData(reader.result as string)

          // 导入到 conversationStore
          conversationStore.importConversations(Array.from(conversations.entries()))

          saveToStorage()
          resolve(conversations.size)
        } catch (error) {
          reject(error)
        }
      }

      reader.onerror = () => reject(new Error('读取文件失败'))
      reader.readAsText(file)
    })
  }

  // ============ 消息管理 ============

  /**
   * 添加用户消息
   */
  const addUserMessage = (content: string): string | null => {
    const conversation = currentConversation.value
    if (!conversation) {
      console.warn('没有当前会话')
      return null
    }

    const message = messageStore.createUserMessage(content, conversation.id)
    messageStore.addMessageToConversation(conversation, message)
    conversationStore.touchConversation(conversation.id)
    saveToStorage()

    return message.id
  }

  /**
   * 添加助手消息
   */
  const addAssistantMessage = (content: string, metadata?: ChatMessage['metadata']): string | null => {
    const conversation = currentConversation.value
    if (!conversation) {
      console.warn('没有当前会话')
      return null
    }

    const message = messageStore.createAssistantMessage(content, conversation.id, metadata)
    messageStore.addMessageToConversation(conversation, message)
    conversationStore.touchConversation(conversation.id)
    saveToStorage()

    return message.id
  }

  // ============ 聊天核心功能 ============

  /**
   * 发送消息（流式）
   */
  const sendMessage = async (
    message: string,
    model: ChatModel = 'ronManus',
    conversationId?: string
  ): Promise<{ cancel: () => void; id: string }> => {
    try {
      // 确保有会话
      let targetConversationId = conversationId || currentConversationId.value
      if (!targetConversationId) {
        targetConversationId = createConversation(model)
      } else {
        setCurrentConversation(targetConversationId)
      }

      // 添加用户消息
      addUserMessage(message)

      // 准备流式请求
      const requestId = crypto.randomUUID()
      const abortController = new AbortController()

      streamingStore.startStreaming(requestId, {
        abort: () => abortController.abort(),
        aborted: false,
      })

      // 发起流式请求
      const stream = chatClient.stream({
        message,
        model,
        conversationId: targetConversationId,
        clientId: getClientId(),
        requestId,
      })

      // 处理流式响应
      for await (const chunk of stream) {
        if (abortController.signal.aborted) {
          break
        }

        // 更新流式消息
        streamingStore.updateStreamingMessage(chunk.delta)

        // 处理工具调用
        if (chunk.toolCalls && chunk.toolCalls.length > 0) {
          chunk.toolCalls.forEach((toolCall) => {
            streamingStore.addToolCall(toolCall)
          })
        }

        // 通知 UI 更新
        await nextTick()
      }

      // 完成流式响应
      const { message: finalMessage, toolCalls } = streamingStore.finishStreaming()

      // 添加助手消息
      if (finalMessage || toolCalls.length > 0) {
        addAssistantMessage(finalMessage, {
          toolCalls: toolCalls.length > 0 ? toolCalls : undefined,
        })
      }

      saveToStorage()

      return {
        cancel: () => abortController.abort(),
        id: requestId,
      }
    } catch (err) {
      const appError = errorHandler.handle(err)
      streamingStore.setStreamingError(appError.getUserMessage())
      console.error('发送消息失败:', err)
      throw err
    }
  }

  /**
   * 取消流式响应
   */
  const cancelStreaming = () => {
    streamingStore.cancelStreaming()
  }

  // ============ 工具调用管理 ============

  /**
   * 更新工具调用
   */
  const updateToolCall = (messageId: string, toolCallId: string, updates: any) => {
    const conversation = currentConversation.value
    if (!conversation) return

    messageStore.updateToolCall(conversation, messageId, toolCallId, updates)
    saveToStorage()
  }

  /**
   * 删除工具调用
   */
  const removeToolCall = (toolCallId: string) => {
    streamingStore.removeToolCall(toolCallId)
  }

  /**
   * 清空工具调用
   */
  const clearToolCalls = () => {
    streamingStore.clearToolCalls()
  }

  // ============ 持久化 ============

  /**
   * 保存到存储
   */
  const saveToStorage = () => {
    const conversationsMap = new Map(
      conversationStore.allConversations.map((conv) => [conv.id, conv])
    )
    persistenceStore.saveConversations(conversationsMap, currentConversationId.value)
  }

  // 向后兼容：saveToLocalStorage 别名
  const saveToLocalStorage = saveToStorage

  /**
   * 从存储加载
   */
  const loadFromStorage = () => {
    const { conversations, currentConversationId } = persistenceStore.loadConversations()

    conversationStore.importConversations(Array.from(conversations.entries()))

    if (currentConversationId) {
      conversationStore.setCurrentConversation(currentConversationId)
    }
  }

  /**
   * 初始化 Store
   */
  const initialize = () => {
    loadFromStorage()

    // 从单独的存储加载当前会话
    const savedId = persistenceStore.loadCurrentConversation()
    if (savedId && conversationStore.conversationById(savedId)) {
      conversationStore.setCurrentConversation(savedId)
    } else if (conversationStore.conversationCount === 0) {
      // 如果不存在则创建默认会话
      createConversation()
    }
  }

  // ============ 导出 ============

  return {
    // State (computed)
    currentConversationId,
    currentConversation,
    currentMessages,
    allConversations,
    conversations, // 向后兼容：提供别名为 allConversations
    isLoading,
    streamingMessage,
    activeToolCalls,
    error,
    hasActiveStreaming,
    conversationTitle,

    // 会话管理
    createConversation,
    setCurrentConversation,
    deleteConversation,
    updateConversationTitle,
    clearConversation,
    clearAllConversations,
    exportConversations,
    importConversations,

    // 消息管理
    addUserMessage,
    addAssistantMessage,

    // 聊天核心
    sendMessage,
    cancelStreaming,

    // 工具调用
    updateToolCall,
    removeToolCall,
    clearToolCalls,

    // 持久化
    saveToStorage,
    saveToLocalStorage, // 向后兼容：提供别名为 saveToStorage
    loadFromStorage,
    initialize,
  }
})
