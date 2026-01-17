/**
 * 持久化管理 Store
 * 负责数据的 localStorage 持久化
 * 遵循单一职责原则，只关注数据持久化
 */

import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { Conversation } from '@/types'
import { storage } from '@/utils'
import { STORAGE } from '@/utils/constants'

export interface PersistenceConfig {
  /** 自动保存间隔（毫秒） */
  autoSaveInterval?: number
  /** 最大存储大小（字节） */
  maxStorageSize?: number
  /** 是否启用压缩 */
  enableCompression?: boolean
}

export const usePersistenceStore = defineStore('persistence', () => {
  // State
  const isEnabled = ref(true)
  const saveQueue = ref<Set<string>>(new Set())
  let autoSaveTimer: ReturnType<typeof setInterval> | null = null

  /**
   * 保存会话数据到 localStorage
   */
  const saveConversations = (
    conversations: Map<string, Conversation>,
    currentConversationId: string | null
  ): boolean => {
    if (!isEnabled.value) {
      return false
    }

    try {
      // 序列化会话数据，将 Date 对象转换为 ISO 字符串
      const serializedConversations = Array.from(conversations.entries()).map(([id, conv]) => [
        id,
        {
          ...conv,
          createdAt: conv.createdAt.toISOString(),
          updatedAt: conv.updatedAt.toISOString(),
          messages: conv.messages.map((msg) => ({
            ...msg,
            timestamp: msg.timestamp.toISOString(),
          })),
        },
      ])

      const data = {
        conversations: serializedConversations,
        currentConversationId,
      }

      // 检查存储大小
      const dataSize = JSON.stringify(data).length
      const storageAvailable = 5 * 1024 * 1024 // 5MB

      if (dataSize > storageAvailable) {
        console.warn('会话数据太大，尝试优化...')
        return saveConversationsOptimized(conversations, currentConversationId)
      }

      storage.set(STORAGE.KEYS.CONVERSATIONS, data)
      return true
    } catch (error) {
      if (error instanceof DOMException && error.name === 'QuotaExceededError') {
        console.warn('存储配额超出，尝试清理旧会话')
        return saveConversationsOptimized(conversations, currentConversationId)
      }
      console.error('保存会话失败:', error)
      return false
    }
  }

  /**
   * 保存优化后的会话数据（减少数据量）
   */
  const saveConversationsOptimized = (
    conversations: Map<string, Conversation>,
    currentConversationId: string | null
  ): boolean => {
    try {
      // 按更新时间排序，保留最近的会话
      const sortedConversations = Array.from(conversations.entries()).sort(
        ([, a], [, b]) => a.updatedAt.getTime() - b.updatedAt.getTime()
      )

      // 仅保留最近的 50 个会话
      const limitedConversations = sortedConversations.slice(-50)

      const serializedLimited = limitedConversations.map(([id, conv]) => [
        id,
        {
          ...conv,
          createdAt: conv.createdAt.toISOString(),
          updatedAt: conv.updatedAt.toISOString(),
          messages: conv.messages.map((msg) => ({
            ...msg,
            timestamp: msg.timestamp.toISOString(),
          })),
        },
      ])

      const data = {
        conversations: serializedLimited,
        currentConversationId,
      }

      storage.set(STORAGE.KEYS.CONVERSATIONS, data)
      return true
    } catch (error) {
      console.error('保存优化会话失败:', error)
      return false
    }
  }

  /**
   * 从 localStorage 加载会话数据
   */
  const loadConversations = (): {
    conversations: Map<string, Conversation>
    currentConversationId: string | null
  } => {
    try {
      const data = storage.get(STORAGE.KEYS.CONVERSATIONS)
      if (!data) {
        return {
          conversations: new Map(),
          currentConversationId: null,
        }
      }

      const conversations = new Map<string, Conversation>()

      // 恢复会话，将 ISO 字符串转换回 Date 对象
      data.conversations.forEach(([id, conv]: [string, any]) => {
        // 验证日期格式并转换
        conv.createdAt = new Date(conv.createdAt)
        conv.updatedAt = new Date(conv.updatedAt)
        conv.messages.forEach((msg: any) => {
          msg.timestamp = new Date(msg.timestamp)
        })

        // 验证日期是否有效
        if (isNaN(conv.createdAt.getTime()) || isNaN(conv.updatedAt.getTime())) {
          console.warn('会话日期无效，使用当前时间:', id)
          conv.createdAt = new Date()
          conv.updatedAt = new Date()
        }

        conversations.set(id, conv)
      })

      return {
        conversations,
        currentConversationId: data.currentConversationId || null,
      }
    } catch (error) {
      console.warn('从 localStorage 加载会话失败:', error)
      return {
        conversations: new Map(),
        currentConversationId: null,
      }
    }
  }

  /**
   * 保存当前会话 ID
   */
  const saveCurrentConversation = (conversationId: string | null): void => {
    if (!isEnabled.value) return

    try {
      if (conversationId) {
        storage.set(STORAGE.KEYS.CURRENT_CONVERSATION, conversationId)
      } else {
        storage.remove(STORAGE.KEYS.CURRENT_CONVERSATION)
      }
    } catch (error) {
      console.error('保存当前会话 ID 失败:', error)
    }
  }

  /**
   * 加载当前会话 ID
   */
  const loadCurrentConversation = (): string | null => {
    try {
      return storage.get(STORAGE.KEYS.CURRENT_CONVERSATION) || null
    } catch (error) {
      console.warn('加载当前会话 ID 失败:', error)
      return null
    }
  }

  /**
   * 清除所有会话数据
   */
  const clearConversations = (): void => {
    try {
      storage.remove(STORAGE.KEYS.CONVERSATIONS)
      storage.remove(STORAGE.KEYS.CURRENT_CONVERSATION)
    } catch (error) {
      console.error('清除会话数据失败:', error)
    }
  }

  /**
   * 导出会话数据
   */
  const exportData = (conversations: Map<string, Conversation>): string => {
    const serializedConversations = Array.from(conversations.entries()).map(([id, conv]) => [
      id,
      {
        ...conv,
        createdAt: conv.createdAt.toISOString(),
        updatedAt: conv.updatedAt.toISOString(),
        messages: conv.messages.map((msg) => ({
          ...msg,
          timestamp: msg.timestamp.toISOString(),
        })),
      },
    ])

    return JSON.stringify(
      {
        version: '1.0',
        exportedAt: new Date().toISOString(),
        conversations: serializedConversations,
      },
      null,
      2
    )
  }

  /**
   * 导入会话数据
   */
  const importData = (jsonData: string): Map<string, Conversation> => {
    try {
      const data = JSON.parse(jsonData)
      const conversations = new Map<string, Conversation>()

      data.conversations.forEach(([id, conv]: [string, any]) => {
        conv.createdAt = new Date(conv.createdAt)
        conv.updatedAt = new Date(conv.updatedAt)
        conv.messages.forEach((msg: any) => {
          msg.timestamp = new Date(msg.timestamp)
        })

        conversations.set(id, conv)
      })

      return conversations
    } catch (error) {
      console.error('导入会话数据失败:', error)
      throw new Error('导入数据格式无效')
    }
  }

  /**
   * 获取存储使用情况
   */
  const getStorageUsage = (): { used: number; total: number; percentage: number } => {
    try {
      let totalSize = 0
      for (let key in localStorage) {
        if (localStorage.hasOwnProperty(key)) {
          totalSize += localStorage[key].length + key.length
        }
      }

      const total = 5 * 1024 * 1024 // 5MB
      return {
        used: totalSize,
        total,
        percentage: (totalSize / total) * 100,
      }
    } catch (error) {
      console.error('获取存储使用情况失败:', error)
      return { used: 0, total: 5 * 1024 * 1024, percentage: 0 }
    }
  }

  /**
   * 启用自动保存
   */
  const enableAutoSave = (callback: () => void, interval: number = 60000): void => {
    if (autoSaveTimer) {
      clearInterval(autoSaveTimer)
    }

    autoSaveTimer = setInterval(callback, interval)
  }

  /**
   * 禁用自动保存
   */
  const disableAutoSave = (): void => {
    if (autoSaveTimer) {
      clearInterval(autoSaveTimer)
      autoSaveTimer = null
    }
  }

  /**
   * 启用持久化
   */
  const enable = (): void => {
    isEnabled.value = true
  }

  /**
   * 禁用持久化
   */
  const disable = (): void => {
    isEnabled.value = false
  }

  return {
    // State
    isEnabled,

    // Actions
    saveConversations,
    loadConversations,
    saveCurrentConversation,
    loadCurrentConversation,
    clearConversations,
    exportData,
    importData,
    getStorageUsage,
    enableAutoSave,
    disableAutoSave,
    enable,
    disable,
  }
})
