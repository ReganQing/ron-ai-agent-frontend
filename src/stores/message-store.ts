/**
 * 消息管理 Store
 * 负责消息的添加、删除、更新和查询
 * 遵循单一职责原则，只关注消息本身的管理
 */

import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { ChatMessage, ToolCall } from '@/types'
import { generateId } from '@/utils'

export const useMessageStore = defineStore('message', () => {
  // State
  // 注意：消息实际存储在 Conversation 对象中
  // 这里只提供工具方法来操作消息

  /**
   * 创建用户消息
   */
  const createUserMessage = (content: string, conversationId: string): ChatMessage => {
    return {
      id: generateId(),
      content: content.trim(),
      role: 'user',
      timestamp: new Date(),
      conversationId,
    }
  }

  /**
   * 创建助手消息
   */
  const createAssistantMessage = (
    content: string,
    conversationId: string,
    metadata?: ChatMessage['metadata']
  ): ChatMessage => {
    return {
      id: generateId(),
      content,
      role: 'assistant',
      timestamp: new Date(),
      conversationId,
      metadata,
    }
  }

  /**
   * 添加消息到会话
   */
  const addMessageToConversation = (
    conversation: any,
    message: ChatMessage
  ): void => {
    if (!conversation.messages) {
      conversation.messages = []
    }

    conversation.messages.push(message)
  }

  /**
   * 更新消息内容
   */
  const updateMessage = (
    conversation: any,
    messageId: string,
    updates: Partial<ChatMessage>
  ): boolean => {
    const message = conversation.messages.find((m: ChatMessage) => m.id === messageId)
    if (!message) {
      console.warn(`消息 ${messageId} 不存在`)
      return false
    }

    Object.assign(message, updates)
    return true
  }

  /**
   * 删除消息
   */
  const deleteMessage = (conversation: any, messageId: string): boolean => {
    const index = conversation.messages.findIndex((m: ChatMessage) => m.id === messageId)
    if (index === -1) {
      console.warn(`消息 ${messageId} 不存在`)
      return false
    }

    conversation.messages.splice(index, 1)
    return true
  }

  /**
   * 获取会话的所有消息
   */
  const getConversationMessages = (conversation: any): ChatMessage[] => {
    return conversation.messages || []
  }

  /**
   * 获取消息数量
   */
  const getConversationMessageCount = (conversation: any): number => {
    return conversation.messages ? conversation.messages.length : 0
  }

  /**
   * 清空会话消息
   */
  const clearConversationMessages = (conversation: any): void => {
    conversation.messages = []
  }

  /**
   * 查找最后一条用户消息
   */
  const findLastUserMessage = (conversation: any): ChatMessage | null => {
    const messages = getConversationMessages(conversation)
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === 'user') {
        return messages[i]
      }
    }
    return null
  }

  /**
   * 查找最后一条助手消息
   */
  const findLastAssistantMessage = (conversation: any): ChatMessage | null => {
    const messages = getConversationMessages(conversation)
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === 'assistant') {
        return messages[i]
      }
    }
    return null
  }

  /**
   * 获取消息统计
   */
  const getMessageStats = (conversation: any) => {
    const messages = getConversationMessages(conversation)
    const userMessages = messages.filter((m) => m.role === 'user').length
    const assistantMessages = messages.filter((m) => m.role === 'assistant').length
    const totalTokens = messages.reduce((sum, m) => sum + (m.usage?.totalTokens || 0), 0)

    return {
      total: messages.length,
      user: userMessages,
      assistant: assistantMessages,
      totalTokens,
    }
  }

  /**
   * 更新工具调用状态
   */
  const updateToolCall = (
    conversation: any,
    messageId: string,
    toolCallId: string,
    updates: Partial<ToolCall>
  ): boolean => {
    const message = conversation.messages.find((m: ChatMessage) => m.id === messageId)
    if (!message || !message.metadata?.toolCalls) {
      console.warn(`消息 ${messageId} 或工具调用不存在`)
      return false
    }

    const toolCall = message.metadata.toolCalls.find((tc: ToolCall) => tc.id === toolCallId)
    if (!toolCall) {
      console.warn(`工具调用 ${toolCallId} 不存在`)
      return false
    }

    Object.assign(toolCall, updates)
    return true
  }

  return {
    // Actions
    createUserMessage,
    createAssistantMessage,
    addMessageToConversation,
    updateMessage,
    deleteMessage,
    getConversationMessages,
    getConversationMessageCount,
    clearConversationMessages,
    findLastUserMessage,
    findLastAssistantMessage,
    getMessageStats,
    updateToolCall,
  }
})
