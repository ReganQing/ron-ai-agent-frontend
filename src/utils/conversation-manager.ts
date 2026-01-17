/**
 * 会话管理器
 * 用于管理不同模型的会话ID，特别是为RonManus前端模拟conversationId
 */

import type { ChatModel } from '@/types/chat'

const CONVERSATION_STORAGE_KEY = 'chat_conversations'
const CONVERSATION_ID_PREFIX = 'conv_'

/**
 * 会话元数据
 */
interface ConversationMetadata {
  id: string
  model: ChatModel
  createdAt: number
  updatedAt: number
  messageCount: number
}

/**
 * 会话存储结构
 */
interface ConversationStorage {
  [conversationId: string]: ConversationMetadata
}

/**
 * 会话管理器类
 */
export class ConversationManager {
  private static instance: ConversationManager
  private storage: ConversationStorage = {}

  private constructor() {
    this.loadFromStorage()
  }

  /**
   * 获取单例实例
   */
  static getInstance(): ConversationManager {
    if (!ConversationManager.instance) {
      ConversationManager.instance = new ConversationManager()
    }
    return ConversationManager.instance
  }

  /**
   * 从localStorage加载会话数据
   */
  private loadFromStorage(): void {
    try {
      const data = localStorage.getItem(CONVERSATION_STORAGE_KEY)
      if (data) {
        this.storage = JSON.parse(data)
      }
    } catch (error) {
      console.warn('无法加载会话数据:', error)
      this.storage = {}
    }
  }

  /**
   * 保存会话数据到localStorage
   */
  private saveToStorage(): void {
    try {
      localStorage.setItem(CONVERSATION_STORAGE_KEY, JSON.stringify(this.storage))
    } catch (error) {
      console.warn('无法保存会话数据:', error)
    }
  }

  /**
   * 生成新的会话ID
   */
  private generateConversationId(): string {
    const timestamp = Date.now()
    const random = Math.random().toString(36).substring(2, 11)
    return `${CONVERSATION_ID_PREFIX}${timestamp}_${random}`
  }

  /**
   * 创建新会话
   */
  createConversation(model: ChatModel): string {
    const conversationId = this.generateConversationId()

    this.storage[conversationId] = {
      id: conversationId,
      model,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      messageCount: 0,
    }

    this.saveToStorage()
    return conversationId
  }

  /**
   * 获取或创建会话ID
   * 对于RonManus模型，如果未提供ID则自动创建
   */
  getOrCreateConversationId(model: ChatModel, providedId?: string): string {
    // 如果提供了会话ID，直接使用
    if (providedId && providedId.trim().length > 0) {
      this.updateConversation(providedId, model)
      return providedId
    }

    // 对于BookApp，要求必须提供conversationId
    if (model === 'bookApp') {
      throw new Error('BookApp模型必须提供conversationId')
    }

    // 对于RonManus，自动创建会话ID
    return this.createConversation(model)
  }

  /**
   * 更新会话元数据
   */
  updateConversation(conversationId: string, model: ChatModel): void {
    if (this.storage[conversationId]) {
      this.storage[conversationId].updatedAt = Date.now()
      this.storage[conversationId].model = model
      this.saveToStorage()
    }
  }

  /**
   * 增加会话消息计数
   */
  incrementMessageCount(conversationId: string): void {
    if (this.storage[conversationId]) {
      this.storage[conversationId].messageCount++
      this.storage[conversationId].updatedAt = Date.now()
      this.saveToStorage()
    }
  }

  /**
   * 获取会话元数据
   */
  getConversation(conversationId: string): ConversationMetadata | null {
    return this.storage[conversationId] || null
  }

  /**
   * 获取模型的所有会话
   */
  getConversationsByModel(model: ChatModel): ConversationMetadata[] {
    return Object.values(this.storage)
      .filter((conv) => conv.model === model)
      .sort((a, b) => b.updatedAt - a.updatedAt)
  }

  /**
   * 删除会话
   */
  deleteConversation(conversationId: string): boolean {
    if (this.storage[conversationId]) {
      delete this.storage[conversationId]
      this.saveToStorage()
      return true
    }
    return false
  }

  /**
   * 删除模型的所有会话
   */
  deleteConversationsByModel(model: ChatModel): number {
    let count = 0
    Object.keys(this.storage).forEach((conversationId) => {
      if (this.storage[conversationId].model === model) {
        delete this.storage[conversationId]
        count++
      }
    })

    if (count > 0) {
      this.saveToStorage()
    }

    return count
  }

  /**
   * 清除所有会话
   */
  clearAllConversations(): void {
    this.storage = {}
    this.saveToStorage()
  }

  /**
   * 获取会话统计信息
   */
  getStats(): {
    total: number
    byModel: Record<ChatModel, number>
    totalMessages: number
  } {
    const conversations = Object.values(this.storage)
    const bookAppCount = conversations.filter((c) => c.model === 'bookApp').length
    const ronManusCount = conversations.filter((c) => c.model === 'ronManus').length
    const totalMessages = conversations.reduce((sum, c) => sum + (c?.messageCount || 0), 0)

    return {
      total: conversations.length,
      byModel: {
        bookApp: bookAppCount,
        ronManus: ronManusCount,
      },
      totalMessages,
    }
  }

  /**
   * 验证会话ID格式
   */
  static isValidConversationId(id: string): boolean {
    return typeof id === 'string' && id.trim().length > 0
  }

  /**
   * 导出会话数据
   */
  exportData(): ConversationStorage {
    return { ...this.storage }
  }

  /**
   * 导入会话数据
   */
  importData(data: ConversationStorage): void {
    try {
      this.storage = { ...data }
      this.saveToStorage()
    } catch (error) {
      console.error('导入会话数据失败:', error)
      throw new Error('导入会话数据失败')
    }
  }
}

/**
 * 获取或创建会话ID（便捷函数）
 */
export function getOrCreateConversationId(
  model: ChatModel,
  providedId?: string
): string {
  return ConversationManager.getInstance().getOrCreateConversationId(model, providedId)
}

/**
 * 创建新会话（便捷函数）
 */
export function createConversation(model: ChatModel): string {
  return ConversationManager.getInstance().createConversation(model)
}

/**
 * 删除会话（便捷函数）
 */
export function deleteConversation(conversationId: string): boolean {
  return ConversationManager.getInstance().deleteConversation(conversationId)
}

/**
 * 清除所有会话（便捷函数）
 */
export function clearAllConversations(): void {
  ConversationManager.getInstance().clearAllConversations()
}

/**
 * 获取会话统计信息（便捷函数）
 */
export function getConversationStats() {
  return ConversationManager.getInstance().getStats()
}
