import { defineStore } from 'pinia'
import { ref, computed, nextTick } from 'vue'
import type { ChatMessage, Conversation, ToolCall, LoadingState } from '@/types'
import { generateId, storage } from '@/utils'
import { CHAT, STORAGE } from '@/utils/constants'
import { unifiedRequestManager } from '@/utils/unified-request-manager'

export const useChatStore = defineStore('chat', () => {
  // State
  const conversations = ref<Map<string, Conversation>>(new Map())
  const currentConversationId = ref<string | null>(null)
  const isLoading = ref<LoadingState>('idle')
  const streamingMessage = ref<string>('')
  const activeToolCalls = ref<Map<string, ToolCall>>(new Map())
  const error = ref<string | null>(null)
  const currentEventSource = ref<EventSource | null>(null)

  // Getters
  const currentConversation = computed(() => {
    if (!currentConversationId.value) return null
    return conversations.value.get(currentConversationId.value) || null
  })

  const currentMessages = computed(() => {
    return currentConversation.value?.messages || []
  })

  const allConversations = computed(() => {
    return Array.from(conversations.value.values()).sort(
      (a, b) => b.updatedAt.getTime() - a.updatedAt.getTime(),
    )
  })

  const hasActiveStreaming = computed(() => {
    const result = streamingMessage.value.length > 0
    console.log('hasActiveStreaming check:', {
      isLoading: isLoading.value,
      streamingMessageLength: streamingMessage.value.length,
      streamingMessageContent: streamingMessage.value.substring(0, 100),
      result,
    })
    return result
  })

  const conversationTitle = computed(() => {
    const messages = currentMessages.value
    if (messages.length === 0) return 'New Conversation'

    // Use first user message as title
    const firstUserMessage = messages.find((m) => m.role === 'user')
    if (firstUserMessage) {
      return (
        firstUserMessage.content.slice(0, 50) + (firstUserMessage.content.length > 50 ? '...' : '')
      )
    }

    return 'New Conversation'
  })

  // Actions
  const createConversation = (model: 'bookApp' | 'ronManus' = 'ronManus'): string => {
    const id = generateId()
    const conversation: Conversation = {
      id,
      title: 'New Conversation',
      messages: [],
      createdAt: new Date(),
      updatedAt: new Date(),
      model,
      settings: {
        voiceEnabled: true,
        autoPlayVoice: false,
        theme: 'dark',
        language: 'zh-CN',
      },
    }

    conversations.value.set(id, conversation)
    currentConversationId.value = id
    saveToLocalStorage()

    return id
  }

  const setCurrentConversation = (id: string | null) => {
    currentConversationId.value = id
    if (id) {
      storage.set(STORAGE.KEYS.CURRENT_CONVERSATION, id)
    } else {
      storage.remove(STORAGE.KEYS.CURRENT_CONVERSATION)
    }
  }

  const addUserMessage = (content: string, conversationId?: string) => {
    const id = conversationId || currentConversationId.value
    if (!id) return

    const conversation = conversations.value.get(id)
    if (!conversation) return

    const message: ChatMessage = {
      id: generateId(),
      content: content.trim(),
      role: 'user',
      timestamp: new Date(),
      conversationId: id,
    }

    conversation.messages.push(message)
    conversation.updatedAt = new Date()
    saveToLocalStorage()
  }

  const addAssistantMessage = (
    content: string,
    conversationId?: string,
    metadata?: ChatMessage['metadata'],
  ) => {
    const id = conversationId || currentConversationId.value
    if (!id) return

    const conversation = conversations.value.get(id)
    if (!conversation) return

    const message: ChatMessage = {
      id: generateId(),
      content,
      role: 'assistant',
      timestamp: new Date(),
      conversationId: id,
      metadata,
    }

    conversation.messages.push(message)
    conversation.updatedAt = new Date()
    saveToLocalStorage()
  }

  const updateStreamingMessage = (chunk: string) => {
    console.log('updateStreamingMessage called with chunk:', chunk)
    streamingMessage.value += chunk
    console.log('streamingMessage is now:', streamingMessage.value.substring(0, 100))
    // 确保通知所有监听者
    nextTick(() => {
      console.log('Streaming message updated, length:', streamingMessage.value.length)
    })
  }

  const finalizeStreamingMessage = (
    conversationId?: string,
    metadata?: ChatMessage['metadata'],
  ) => {
    const id = conversationId || currentConversationId.value
    if (!id || streamingMessage.value.length === 0) return

    addAssistantMessage(streamingMessage.value, id, metadata)
    streamingMessage.value = ''
  }

  const addToolCall = (toolCall: ToolCall) => {
    activeToolCalls.value.set(toolCall.id, toolCall)
  }

  const updateToolCall = (toolCall: ToolCall) => {
    activeToolCalls.value.set(toolCall.id, toolCall)
  }

  const removeToolCall = (toolId: string) => {
    activeToolCalls.value.delete(toolId)
  }

  const clearToolCalls = () => {
    activeToolCalls.value.clear()
  }

  // Chat methods - 使用统一请求管理器
  const sendMessage = async (
    message: string,
    model: 'bookApp' | 'ronManus' = 'ronManus',
    conversationId?: string,
  ) => {
    // 检查统一管理器是否已有活跃请求
    if (unifiedRequestManager.hasActiveRequest()) {
      console.warn('Message send attempted while another request is active')
      return
    }

    try {
      error.value = null
      isLoading.value = 'loading'
      streamingMessage.value = ''
      clearToolCalls()

      let conversation = conversationId || currentConversationId.value

      // Create conversation if needed
      if (!conversation) {
        conversation = createConversation(model)
      }

      // Add user message
      addUserMessage(message, conversation)

      // 使用统一请求管理器发送消息
      const { cancel, id: requestId } = await unifiedRequestManager.sendMessage(
        message,
        model,
        conversation,
        {
          onMessage: (chunk: string) => {
            updateStreamingMessage(chunk)
          },
          onToolCall: (toolCall: ToolCall) => {
            addToolCall(toolCall)
          },
          onError: (error: Error) => {
            console.error(`${model} chat error:`, error)
            error.value = error.message
            isLoading.value = 'error'
          },
          onComplete: () => {
            console.log(`${model} chat completed`)
            // Copy tool calls before clearing to avoid losing them
            const toolCalls = Array.from(activeToolCalls.value.values())
            finalizeStreamingMessage(conversation, {
              model: model === 'bookApp' ? 'BookApp' : 'RonManus',
              toolCalls: model === 'ronManus' ? toolCalls : undefined,
            })
            clearToolCalls()
            isLoading.value = 'success'
          },
          onCancel: () => {
            console.log(`${model} chat cancelled`)
            // Preserve current streaming message before resetting state
            const preservedMessage = streamingMessage.value
            const hasValidContent = preservedMessage && preservedMessage.trim().length > 0

            // Reset streaming state
            streamingMessage.value = ''
            clearToolCalls()

            // Only finalize if there was valid content
            if (hasValidContent && conversation) {
              console.log('Preserving interrupted message:', preservedMessage.substring(0, 50) + '...')
              finalizeStreamingMessage(conversation, {
                model: model === 'bookApp' ? 'BookApp' : 'RonManus',
                note: 'Conversation was interrupted',
              })
            }
          }
        }
      )

      // 存储取消函数供外部使用
      currentEventSource.value = {
        close: cancel,
        readyState: 1, // OPEN
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false
      } as any

      return { cancel, id: requestId }

    } catch (err) {
      console.error('Failed to send message:', err)
      error.value = err instanceof Error ? err.message : 'Failed to send message'
      isLoading.value = 'error'
      streamingMessage.value = ''
      clearToolCalls()
      throw err
    }
  }

  const cancelStreaming = () => {
    console.log('Cancelling all requests via unified manager')

    // 使用统一管理器取消所有请求
    unifiedRequestManager.cancelAllRequests()

    // Preserve current streaming message before resetting state
    const preservedMessage = streamingMessage.value
    const hasValidContent = preservedMessage && preservedMessage.trim().length > 0

    // Reset streaming state
    streamingMessage.value = ''
    clearToolCalls()
    error.value = null

    // Only finalize if there was valid content and a conversation exists
    if (hasValidContent && currentConversationId.value) {
      console.log('Preserving interrupted message:', preservedMessage.substring(0, 50) + '...')
      finalizeStreamingMessage(currentConversationId.value, {
        model: 'Unknown',
        note: 'Conversation was interrupted',
      })
    }

    currentEventSource.value = null
    isLoading.value = 'idle'
    console.log('All requests cancelled via unified manager')
  }

  // Conversation management
  const deleteConversation = (id: string) => {
    conversations.value.delete(id)
    if (currentConversationId.value === id) {
      currentConversationId.value = null
    }
    saveToLocalStorage()
  }

  const updateConversationTitle = (id: string, title: string) => {
    const conversation = conversations.value.get(id)
    if (conversation) {
      conversation.title = title
      conversation.updatedAt = new Date()
      saveToLocalStorage()
    }
  }

  const clearConversation = (id: string) => {
    const conversation = conversations.value.get(id)
    if (conversation) {
      conversation.messages = []
      conversation.updatedAt = new Date()
      saveToLocalStorage()
    }
  }

  const clearAllConversations = () => {
    conversations.value.clear()
    currentConversationId.value = null
    storage.remove(STORAGE.KEYS.CONVERSATIONS)
    storage.remove(STORAGE.KEYS.CURRENT_CONVERSATION)
  }

  // Import/Export
  const exportConversations = () => {
    const exportData = {
      conversations: Array.from(conversations.value.values()),
      exportDate: new Date(),
      version: '1.0.0',
    }

    const blob = new Blob([JSON.stringify(exportData, null, 2)], {
      type: 'application/json',
    })

    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `ron-ai-conversations-${new Date().toISOString().split('T')[0]}.json`
    a.click()

    URL.revokeObjectURL(url)
  }

  const importConversations = (file: File) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()

      reader.onload = (e) => {
        try {
          const data = JSON.parse(e.target?.result as string)

          if (data.conversations && Array.isArray(data.conversations)) {
            data.conversations.forEach((conv: any) => {
              // Convert date strings back to Date objects
              conv.createdAt = new Date(conv.createdAt)
              conv.updatedAt = new Date(conv.updatedAt)
              conv.messages.forEach((msg: any) => {
                msg.timestamp = new Date(msg.timestamp)
              })

              conversations.value.set(conv.id, conv)
            })

            saveToLocalStorage()
            resolve(data.conversations.length)
          } else {
            reject(new Error('Invalid file format'))
          }
        } catch (error) {
          reject(error)
        }
      }

      reader.onerror = () => reject(new Error('Failed to read file'))
      reader.readAsText(file)
    })
  }

  // Storage
  const saveToLocalStorage = () => {
    try {
      const data = {
        conversations: Array.from(conversations.value.entries()),
        currentConversationId: currentConversationId.value,
      }

      // Check if localStorage is available
      if (typeof localStorage !== 'undefined') {
        // Check available storage space
        const dataSize = JSON.stringify(data).length
        const storageAvailable = 5 * 1024 * 1024 // 5MB estimated

        if (dataSize > storageAvailable) {
          console.warn('Conversation data is too large for localStorage, attempting to optimize...')
          // Remove oldest conversations if too large
          const conversationsArray = Array.from(conversations.value.entries())
          const sortedConversations = conversationsArray.sort(
            ([, a], [, b]) => a.updatedAt.getTime() - b.updatedAt.getTime(),
          )

          // Keep only the 50 most recent conversations
          const limitedConversations = sortedConversations.slice(-50)
          const optimizedData = {
            conversations: limitedConversations,
            currentConversationId: currentConversationId.value,
          }
          storage.set(STORAGE.KEYS.CONVERSATIONS, optimizedData)
        } else {
          storage.set(STORAGE.KEYS.CONVERSATIONS, data)
        }
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'QuotaExceededError') {
        console.warn('Storage quota exceeded, clearing old conversations')
        // Clear old conversations and try again with limited data
        const limitedData = {
          conversations: Array.from(conversations.value.entries()).slice(-20),
          currentConversationId: currentConversationId.value,
        }
        try {
          storage.set(STORAGE.KEYS.CONVERSATIONS, limitedData)
        } catch (retryError) {
          console.error('Failed to save even with reduced data:', retryError)
        }
      } else {
        console.warn('Failed to save conversations to localStorage:', error)
      }
    }
  }

  const loadFromLocalStorage = () => {
    try {
      const data = storage.get(STORAGE.KEYS.CONVERSATIONS)
      if (data) {
        // Restore conversations
        data.conversations.forEach(([id, conv]: [string, any]) => {
          // Convert date strings back to Date objects
          conv.createdAt = new Date(conv.createdAt)
          conv.updatedAt = new Date(conv.updatedAt)
          conv.messages.forEach((msg: any) => {
            msg.timestamp = new Date(msg.timestamp)
          })

          conversations.value.set(id, conv)
        })

        // Restore current conversation
        if (data.currentConversationId) {
          currentConversationId.value = data.currentConversationId
        }
      }
    } catch (error) {
      console.warn('Failed to load conversations from localStorage:', error)
    }
  }

  // Initialize store
  const initialize = () => {
    // 初始化统一请求管理器
    unifiedRequestManager.initialize({
      maxConcurrentRequests: 1,
      requestTimeout: 300000,
      debounceTime: 800,
      enableDeduplication: true,
      deduplicationWindow: 5000
    })

    loadFromLocalStorage()

    // Load current conversation from separate storage
    const savedId = storage.get(STORAGE.KEYS.CURRENT_CONVERSATION)
    if (savedId && conversations.value.has(savedId)) {
      currentConversationId.value = savedId
    } else if (conversations.value.size === 0) {
      // Create default conversation if none exist
      createConversation()
    }

    console.log('ChatStore initialized with unified request manager')
  }

  return {
    // State
    conversations,
    currentConversationId,
    isLoading,
    streamingMessage,
    activeToolCalls,
    error,
    currentEventSource,

    // Getters
    currentConversation,
    currentMessages,
    allConversations,
    hasActiveStreaming,
    conversationTitle,

    // Actions
    createConversation,
    setCurrentConversation,
    sendMessage,
    cancelStreaming,
    addUserMessage,
    addAssistantMessage,
    updateStreamingMessage,
    finalizeStreamingMessage,
    addToolCall,
    updateToolCall,
    removeToolCall,
    clearToolCalls,
    deleteConversation,
    updateConversationTitle,
    clearConversation,
    clearAllConversations,
    exportConversations,
    importConversations,
    initialize,
    saveToLocalStorage,
  }
})
