/**
 * 会话管理 Store
 * 负责会话的创建、删除、更新和查询
 * 遵循单一职责原则，只关注会话本身的管理
 */

import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Conversation, ChatModel } from '@/types'
import { generateId } from '@/utils'

export const useConversationStore = defineStore('conversation', () => {
  // State
  const conversations = ref<Map<string, Conversation>>(new Map())
  const currentConversationId = ref<string | null>(null)

  // Getters
  const currentConversation = computed(() => {
    if (!currentConversationId.value) return null
    return conversations.value.get(currentConversationId.value) || null
  })

  const allConversations = computed(() => {
    return Array.from(conversations.value.values()).sort(
      (a, b) => b.updatedAt.getTime() - a.updatedAt.getTime()
    )
  })

  const conversationCount = computed(() => conversations.value.size)

  const conversationById = computed(() => {
    return (id: string) => conversations.value.get(id) || null
  })

  /**
   * 获取会话标题
   */
  const getConversationTitle = (conversation: Conversation): string => {
    if (conversation.messages.length === 0) return '新对话'

    // 使用第一条用户消息作为标题
    const firstUserMessage = conversation.messages.find((m) => m.role === 'user')
    if (firstUserMessage) {
      return (
        firstUserMessage.content.slice(0, 50) +
        (firstUserMessage.content.length > 50 ? '...' : '')
      )
    }

    return '新对话'
  }

  /**
   * 创建新会话
   */
  const createConversation = (model: ChatModel = 'ronManus'): string => {
    const id = generateId()
    const conversation: Conversation = {
      id,
      title: '新对话',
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

    return id
  }

  /**
   * 设置当前会话
   */
  const setCurrentConversation = (id: string | null) => {
    if (id && !conversations.value.has(id)) {
      console.warn(`会话 ${id} 不存在`)
      return
    }

    currentConversationId.value = id
  }

  /**
   * 更新会话
   */
  const updateConversation = (id: string, updates: Partial<Conversation>): void => {
    const conversation = conversations.value.get(id)
    if (!conversation) {
      console.warn(`会话 ${id} 不存在`)
      return
    }

    // 合并更新
    Object.assign(conversation, updates)
    conversation.updatedAt = new Date()
  }

  /**
   * 删除会话
   */
  const deleteConversation = (id: string): void => {
    conversations.value.delete(id)

    // 如果删除的是当前会话，清空当前会话ID
    if (currentConversationId.value === id) {
      currentConversationId.value = null
    }
  }

  /**
   * 更新会话标题
   */
  const updateConversationTitle = (id: string, title: string): void => {
    updateConversation(id, { title, updatedAt: new Date() })
  }

  /**
   * 清空会话消息
   */
  const clearConversationMessages = (id: string): void => {
    const conversation = conversations.value.get(id)
    if (!conversation) {
      console.warn(`会话 ${id} 不存在`)
      return
    }

    conversation.messages = []
    conversation.updatedAt = new Date()
  }

  /**
   * 清空所有会话
   */
  const clearAllConversations = (): void => {
    conversations.value.clear()
    currentConversationId.value = null
  }

  /**
   * 批量导入会话
   */
  const importConversations = (conversationsData: Array<[string, Conversation]>): void => {
    conversationsData.forEach(([id, conv]) => {
      conversations.value.set(id, conv)
    })
  }

  /**
   * 批量导出会话
   */
  const exportConversations = (): Array<[string, Conversation]> => {
    return Array.from(conversations.value.entries())
  }

  /**
   * 更新会话的最后更新时间
   */
  const touchConversation = (id: string): void => {
    const conversation = conversations.value.get(id)
    if (conversation) {
      conversation.updatedAt = new Date()
    }
  }

  return {
    // State
    conversations,
    currentConversationId,

    // Getters
    currentConversation,
    allConversations,
    conversationCount,
    conversationById,

    // Actions
    createConversation,
    setCurrentConversation,
    updateConversation,
    deleteConversation,
    updateConversationTitle,
    clearConversationMessages,
    clearAllConversations,
    importConversations,
    exportConversations,
    touchConversation,
    getConversationTitle,
  }
})
