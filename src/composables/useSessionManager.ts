import { ref, computed, watch } from 'vue'
import { useChatStore, useSettingsStore, useUIStore } from '@/stores'
import { storage } from '@/utils'
import { STORAGE, CHAT } from '@/utils/constants'
import type { Conversation, ChatMessage } from '@/types'

export interface SessionStats {
  totalConversations: number
  totalMessages: number
  totalWords: number
  averageMessagesPerConversation: number
  mostUsedModel: string
  sessionDuration: number
  lastActivity: Date | null
}

export interface ConversationSearchResult {
  conversation: Conversation
  matches: {
    message: ChatMessage
    highlightedContent: string
    score: number
  }[]
}

export interface SessionBackup {
  version: string
  exportDate: Date
  conversations: Conversation[]
  settings: any
  stats: SessionStats
}

export function useSessionManager() {
  const chatStore = useChatStore()
  const settingsStore = useSettingsStore()
  const uiStore = useUIStore()

  // State
  const isExporting = ref(false)
  const isImporting = ref(false)
  const searchQuery = ref('')
  const searchResults = ref<ConversationSearchResult[]>([])
  const sessionStats = ref<SessionStats | null>(null)
  const sessionStartTime = ref<Date>(new Date())

  // Computed properties
  const filteredConversations = computed(() => {
    if (!searchQuery.value.trim()) {
      return chatStore.allConversations
    }

    const query = searchQuery.value.toLowerCase()
    return chatStore.allConversations.filter(conv => {
      // Search in conversation title
      const titleMatch = conv.title.toLowerCase().includes(query)

      // Search in messages
      const messageMatch = conv.messages.some(msg =>
        msg.content.toLowerCase().includes(query)
      )

      return titleMatch || messageMatch
    })
  })

  const hasSearchResults = computed(() => {
    return searchResults.value.length > 0
  })

  // Session analytics
  const calculateSessionStats = (): SessionStats => {
    const conversations = chatStore.allConversations
    const totalConversations = conversations.length
    const allMessages = conversations.flatMap(conv => conv.messages)
    const totalMessages = allMessages.length
    const totalWords = allMessages.reduce((count, msg) => {
      return count + msg.content.split(/\s+/).length
    }, 0)

    const averageMessagesPerConversation = totalConversations > 0
      ? Math.round(totalMessages / totalConversations)
      : 0

    // Calculate most used model
    const modelCounts = allMessages.reduce((counts, msg) => {
      const model = msg.metadata?.model || 'unknown'
      counts[model] = (counts[model] || 0) + 1
      return counts
    }, {} as Record<string, number>)

    const mostUsedModel = Object.entries(modelCounts)
      .sort(([, a], [, b]) => b - a)[0]?.[0] || 'none'

    const sessionDuration = Date.now() - sessionStartTime.value.getTime()
    const lastActivity = conversations.length > 0
      ? new Date(Math.max(...conversations.map(c => c.updatedAt.getTime())))
      : null

    return {
      totalConversations,
      totalMessages,
      totalWords,
      averageMessagesPerConversation,
      mostUsedModel,
      sessionDuration,
      lastActivity
    }
  }

  // Search functionality
  const searchConversations = (query: string): ConversationSearchResult[] => {
    if (!query.trim()) return []

    const searchTerms = query.toLowerCase().split(/\s+/)
    const results: ConversationSearchResult[] = []

    chatStore.allConversations.forEach(conversation => {
      const matches: ConversationSearchResult['matches'] = []

      conversation.messages.forEach(message => {
        const content = message.content.toLowerCase()
        let score = 0
        let highlightedContent = message.content

        // Calculate relevance score and highlight matches
        searchTerms.forEach(term => {
          const regex = new RegExp(`(${term})`, 'gi')
          if (content.includes(term)) {
            score += 1
            highlightedContent = highlightedContent.replace(regex, '<mark>$1</mark>')
          }
        })

        if (score > 0) {
          matches.push({
            message,
            highlightedContent,
            score
          })
        }
      })

      // Sort matches by relevance score
      matches.sort((a, b) => b.score - a.score)

      if (matches.length > 0) {
        results.push({
          conversation,
          matches
        })
      }
    })

    // Sort results by best match score
    results.sort((a, b) => {
      const aBestScore = Math.max(...a.matches.map(m => m.score))
      const bBestScore = Math.max(...b.matches.map(m => m.score))
      return bBestScore - aBestScore
    })

    return results
  }

  // Export functionality
  const exportConversations = async (format: 'json' | 'markdown' | 'txt' = 'json') => {
    isExporting.value = true
    try {
      const conversations = chatStore.allConversations
      const timestamp = new Date().toISOString().split('T')[0]

      switch (format) {
        case 'json':
          await exportAsJSON(conversations, timestamp)
          break
        case 'markdown':
          await exportAsMarkdown(conversations, timestamp)
          break
        case 'txt':
          await exportAsText(conversations, timestamp)
          break
      }

      uiStore.showSuccess('Export successful', `Conversations exported as ${format.toUpperCase()}`)
    } catch (error) {
      uiStore.showError('Export failed', error instanceof Error ? error.message : 'Unknown error')
    } finally {
      isExporting.value = false
    }
  }

  const exportAsJSON = async (conversations: Conversation[], timestamp: string) => {
    const backup: SessionBackup = {
      version: '1.0.0',
      exportDate: new Date(),
      conversations,
      settings: {
        theme: settingsStore.theme,
        language: settingsStore.language,
        voiceSettings: settingsStore.voiceSettings,
        animationsEnabled: settingsStore.animationsEnabled
      },
      stats: calculateSessionStats()
    }

    const blob = new Blob([JSON.stringify(backup, null, 2)], {
      type: 'application/json'
    })

    downloadFile(blob, `ron-ai-backup-${timestamp}.json`)
  }

  const exportAsMarkdown = async (conversations: Conversation[], timestamp: string) => {
    let markdown = `# Ron AI Agent - Conversation Export\n\n`
    markdown += `Export Date: ${new Date().toLocaleString()}\n`
    markdown += `Total Conversations: ${conversations.length}\n\n`
    markdown += `---\n\n`

    conversations.forEach((conv, index) => {
      markdown += `## ${index + 1}. ${conv.title}\n\n`
      markdown += `**Created:** ${conv.createdAt.toLocaleString()}\n`
      markdown += `**Updated:** ${conv.updatedAt.toLocaleString()}\n`
      markdown += `**Model:** ${conv.model}\n`
      markdown += `**Messages:** ${conv.messages.length}\n\n`

      conv.messages.forEach(msg => {
        const role = msg.role === 'user' ? '👤 **User**' : '🤖 **Assistant**'
        markdown += `${role} (${msg.timestamp.toLocaleTimeString()}):\n`
        markdown += `${msg.content}\n\n`
      })

      markdown += `---\n\n`
    })

    const blob = new Blob([markdown], { type: 'text/markdown' })
    downloadFile(blob, `ron-ai-conversations-${timestamp}.md`)
  }

  const exportAsText = async (conversations: Conversation[], timestamp: string) => {
    let text = `Ron AI Agent - Conversation Export\n`
    text += `Export Date: ${new Date().toLocaleString()}\n`
    text += `${'='.repeat(50)}\n\n`

    conversations.forEach((conv, index) => {
      text += `${'='.repeat(20)} Conversation ${index + 1} ${'='.repeat(20)}\n`
      text += `Title: ${conv.title}\n`
      text += `Created: ${conv.createdAt.toLocaleString()}\n`
      text += `Model: ${conv.model}\n\n`

      conv.messages.forEach(msg => {
        text += `[${msg.role.toUpperCase()}] ${msg.timestamp.toLocaleTimeString()}\n`
        text += `${msg.content}\n\n`
      })

      text += `\n`
    })

    const blob = new Blob([text], { type: 'text/plain' })
    downloadFile(blob, `ron-ai-conversations-${timestamp}.txt`)
  }

  // Import functionality
  const importConversations = async (file: File) => {
    isImporting.value = true
    try {
      const text = await file.text()
      const data = JSON.parse(text)

      // Validate import data
      if (!data.conversations || !Array.isArray(data.conversations)) {
        throw new Error('Invalid file format: missing conversations array')
      }

      // Convert date strings back to Date objects
      const validConversations = data.conversations
        .filter((conv: any) => conv.id && conv.messages && Array.isArray(conv.messages))
        .map((conv: any) => ({
          ...conv,
          createdAt: new Date(conv.createdAt),
          updatedAt: new Date(conv.updatedAt),
          messages: conv.messages.map((msg: any) => ({
            ...msg,
            timestamp: new Date(msg.timestamp)
          }))
        }))

      if (validConversations.length === 0) {
        throw new Error('No valid conversations found in file')
      }

      // Merge with existing conversations (avoid duplicates)
      let importedCount = 0
      validConversations.forEach((conv: Conversation) => {
        if (!chatStore.conversations.has(conv.id)) {
          chatStore.conversations.set(conv.id, conv)
          importedCount++
        }
      })

      // Save to localStorage
      chatStore.saveToLocalStorage()

      uiStore.showSuccess(
        'Import successful',
        `Imported ${importedCount} new conversation${importedCount !== 1 ? 's' : ''}`
      )

    } catch (error) {
      uiStore.showError('Import failed', error instanceof Error ? error.message : 'Unknown error')
    } finally {
      isImporting.value = false
    }
  }

  // Session management
  const clearSession = async () => {
    const confirmClear = confirm(
      'Are you sure you want to clear all conversations? This action cannot be undone.'
    )

    if (!confirmClear) return

    try {
      // Clear all conversations
      chatStore.conversations.clear()
      chatStore.currentConversationId = null
      chatStore.saveToLocalStorage()

      // Clear search
      searchQuery.value = ''
      searchResults.value = []

      // Reset session stats
      sessionStats.value = null
      sessionStartTime.value = new Date()

      uiStore.showSuccess('Session cleared', 'All conversations have been removed')
    } catch (error) {
      uiStore.showError('Failed to clear session', error instanceof Error ? error.message : 'Unknown error')
    }
  }

  const archiveOldConversations = async (daysOld: number = 30) => {
    const cutoffDate = new Date()
    cutoffDate.setDate(cutoffDate.getDate() - daysOld)

    const oldConversations = chatStore.allConversations.filter(conv =>
      conv.updatedAt < cutoffDate
    )

    if (oldConversations.length === 0) {
      uiStore.showInfo('No old conversations', `No conversations older than ${daysOld} days found`)
      return
    }

    const confirmArchive = confirm(
      `Archive ${oldConversations.length} conversation${oldConversations.length !== 1 ? 's' : ''} older than ${daysOld} days?`
    )

    if (!confirmArchive) return

    try {
      // Export old conversations
      await exportConversations('json')

      // Remove old conversations from store
      oldConversations.forEach(conv => {
        chatStore.conversations.delete(conv.id)
      })

      // If current conversation was archived, create a new one
      if (!chatStore.currentConversationId || !chatStore.conversations.has(chatStore.currentConversationId)) {
        chatStore.createConversation()
      }

      chatStore.saveToLocalStorage()

      uiStore.showSuccess(
        'Conversations archived',
        `${oldConversations.length} old conversation${oldConversations.length !== 1 ? 's' : ''} archived and removed`
      )
    } catch (error) {
      uiStore.showError('Archive failed', error instanceof Error ? error.message : 'Unknown error')
    }
  }

  // Utility functions
  const downloadFile = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  // Watch for changes and update stats
  watch(
    () => chatStore.allConversations.length,
    () => {
      sessionStats.value = calculateSessionStats()
    },
    { immediate: true }
  )

  // Watch search query
  watch(
    searchQuery,
    (query) => {
      if (query.trim()) {
        searchResults.value = searchConversations(query)
      } else {
        searchResults.value = []
      }
    }
  )

  // Initialize
  const initialize = () => {
    sessionStats.value = calculateSessionStats()
  }

  return {
    // State
    isExporting,
    isImporting,
    searchQuery,
    searchResults,
    sessionStats,

    // Computed
    filteredConversations,
    hasSearchResults,

    // Methods
    searchConversations,
    exportConversations,
    importConversations,
    clearSession,
    archiveOldConversations,
    calculateSessionStats,
    initialize
  }
}

export type UseSessionManagerReturn = ReturnType<typeof useSessionManager>