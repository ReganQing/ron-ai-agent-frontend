/**
 * ChatStore 单元测试
 * @vitest-environment jsdom
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useChatStore } from './chat-store'
import type { ChatMessage, Conversation } from '@/types'

// Mock crypto.randomUUID
vi.stubGlobal('crypto', {
  randomUUID: vi.fn(() => 'crypto-random-uuid'),
})

// Mock other stores
vi.mock('./conversation-store', () => ({
  useConversationStore: vi.fn(() => ({
    conversations: new Map(),
    currentConversationId: ref(null),
    currentConversation: ref(null),
    allConversations: ref([]),
    conversationCount: 0,
    createConversation: vi.fn(() => 'conv-1'),
    setCurrentConversation: vi.fn(),
    deleteConversation: vi.fn(),
    updateConversationTitle: vi.fn(),
    touchConversation: vi.fn(),
    clearAllConversations: vi.fn(),
    conversationById: vi.fn(() => null),
    importConversations: vi.fn(),
    getConversationTitle: vi.fn(() => 'Test Chat'),
  })),
}))

vi.mock('./message-store', () => ({
  useMessageStore: vi.fn(() => ({
    createUserMessage: vi.fn((content, convId) => ({
      id: 'msg-1',
      content,
      role: 'user',
      timestamp: new Date(),
      conversationId: convId,
    })),
    createAssistantMessage: vi.fn((content, convId, meta) => ({
      id: 'msg-2',
      content,
      role: 'assistant',
      timestamp: new Date(),
      conversationId: convId,
      metadata: meta,
    })),
    addMessageToConversation: vi.fn(),
    clearConversationMessages: vi.fn(),
    updateMessage: vi.fn(),
    deleteMessage: vi.fn(),
    getMessageById: vi.fn(),
    getConversationMessages: vi.fn(() => []),
    updateToolCall: vi.fn(),
  })),
}))

vi.mock('./streaming-store', () => ({
  useStreamingStore: vi.fn(() => ({
    streamingMessage: ref(''),
    isLoading: ref('idle'),
    error: ref(null),
    hasActiveStreaming: ref(false),
    activeToolCalls: ref(new Map()),
    startStreaming: vi.fn(),
    updateStreamingMessage: vi.fn(),
    addToolCall: vi.fn(),
    finishStreaming: vi.fn(() => ({
      message: '',
      toolCalls: [],
    })),
    cancelStreaming: vi.fn(),
    setStreamingError: vi.fn(),
    removeToolCall: vi.fn(),
    clearToolCalls: vi.fn(),
  })),
}))

vi.mock('./persistence-store', () => ({
  usePersistenceStore: vi.fn(() => ({
    saveConversations: vi.fn(),
    loadConversations: vi.fn(() => ({
      conversations: new Map(),
      currentConversationId: null,
    })),
    saveCurrentConversation: vi.fn(),
    loadCurrentConversation: vi.fn(() => null),
    clearConversations: vi.fn(),
    exportData: vi.fn(() => 'exported'),
    importData: vi.fn(() => new Map()),
  })),
}))

vi.mock('@/services/chat-client', () => ({
  getDefaultChatClient: vi.fn(() => ({
    stream: vi.fn(),
    chat: vi.fn(),
  })),
}))

vi.mock('@/utils/conversation-manager', () => ({
  getOrCreateConversationId: vi.fn(() => 'conv-1'),
}))

vi.mock('@/utils/error-handler', () => ({
  errorHandler: {
    handle: vi.fn((error) => ({
      getUserMessage: () => error.message,
      code: 'TEST_ERROR',
    })),
  },
}))

import { ref } from 'vue'

// Import mocked modules at top level
import { useConversationStore } from './conversation-store'
import { useMessageStore } from './message-store'
import { useStreamingStore } from './streaming-store'
import { usePersistenceStore } from './persistence-store'
import { getDefaultChatClient } from '@/services/chat-client'
import { getOrCreateConversationId } from '@/utils/conversation-manager'
import { errorHandler } from '@/utils/error-handler'

// Setup mock instances for testing
const mockConversationStore = {
  conversations: new Map(),
  currentConversationId: ref(null),
  currentConversation: null, // Changed from ref(null) to null
  allConversations: [], // Changed from ref([]) to []
  conversationCount: 0,
  createConversation: vi.fn(() => 'conv-1'),
  setCurrentConversation: vi.fn(),
  deleteConversation: vi.fn(),
  updateConversationTitle: vi.fn(),
  touchConversation: vi.fn(),
  clearAllConversations: vi.fn(),
  conversationById: vi.fn(() => null),
  importConversations: vi.fn(),
  getConversationTitle: vi.fn(() => 'Test Chat'),
}

const mockMessageStore = {
  createUserMessage: vi.fn((content, convId) => ({
    id: 'msg-1',
    content,
    role: 'user',
    timestamp: new Date(),
    conversationId: convId,
  })),
  createAssistantMessage: vi.fn((content, convId, meta) => ({
    id: 'msg-2',
    content,
    role: 'assistant',
    timestamp: new Date(),
    conversationId: convId,
    metadata: meta,
  })),
  addMessageToConversation: vi.fn(),
  clearConversationMessages: vi.fn(),
  updateMessage: vi.fn(),
  deleteMessage: vi.fn(),
  getMessageById: vi.fn(),
  getConversationMessages: vi.fn(() => []),
  updateToolCall: vi.fn(),
}

const mockStreamingStore = {
  streamingMessage: ref(''),
  isLoading: ref('idle'),
  error: ref(null),
  hasActiveStreaming: ref(false),
  activeToolCalls: ref(new Map()),
  startStreaming: vi.fn(),
  updateStreamingMessage: vi.fn(),
  addToolCall: vi.fn(),
  finishStreaming: vi.fn(() => ({
    message: '',
    toolCalls: [],
  })),
  cancelStreaming: vi.fn(),
  setStreamingError: vi.fn(),
  removeToolCall: vi.fn(),
  clearToolCalls: vi.fn(),
}

const mockPersistenceStore = {
  saveConversations: vi.fn(),
  loadConversations: vi.fn(() => ({
    conversations: new Map(),
    currentConversationId: null,
  })),
  saveCurrentConversation: vi.fn(),
  loadCurrentConversation: vi.fn(() => null),
  clearConversations: vi.fn(),
  exportData: vi.fn(() => 'exported'),
  importData: vi.fn(() => new Map()),
}

const mockChatClient = {
  stream: vi.fn(),
  chat: vi.fn(),
}

beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()

  // Setup mock implementations
  vi.mocked(useConversationStore).mockReturnValue(mockConversationStore as any)
  vi.mocked(useMessageStore).mockReturnValue(mockMessageStore as any)
  vi.mocked(useStreamingStore).mockReturnValue(mockStreamingStore as any)
  vi.mocked(usePersistenceStore).mockReturnValue(mockPersistenceStore as any)
  vi.mocked(getDefaultChatClient).mockReturnValue(mockChatClient as any)
  vi.mocked(getOrCreateConversationId).mockReturnValue('conv-1')
  vi.mocked(errorHandler.handle).mockImplementation((error: any) => ({
    getUserMessage: () => error.message,
    code: 'TEST_ERROR',
  }))
})

describe('useChatStore', () => {
  describe('初始状态', () => {
    it('应该从其他 store 派生状态', () => {
      const store = useChatStore()

      expect(store.currentConversationId).toBeDefined()
      expect(store.currentMessages).toBeDefined()
      expect(store.allConversations).toBeDefined()
      expect(store.conversations).toBeDefined() // 别名
      expect(store.isLoading).toBeDefined()
      expect(store.streamingMessage).toBeDefined()
      expect(store.hasActiveStreaming).toBeDefined()
      expect(store.conversationTitle).toBeDefined()
    })
  })

  describe('createConversation', () => {
    it('应该创建新会话', () => {
      const store = useChatStore()
      const conversationId = store.createConversation('ronManus')

      expect(mockConversationStore.createConversation).toHaveBeenCalledWith('ronManus')
      expect(conversationId).toBe('conv-1')
    })

    it('应该支持创建 bookApp 会话', () => {
      const store = useChatStore()
      store.createConversation('bookApp')

      expect(mockConversationStore.createConversation).toHaveBeenCalledWith('bookApp')
    })
  })

  describe('setCurrentConversation', () => {
    it('应该设置当前会话', () => {
      const store = useChatStore()
      store.setCurrentConversation('conv-123')

      expect(mockConversationStore.setCurrentConversation).toHaveBeenCalledWith('conv-123')
      expect(mockPersistenceStore.saveCurrentConversation).toHaveBeenCalledWith('conv-123')
    })

    it('应该处理 null 值', () => {
      const store = useChatStore()
      store.setCurrentConversation(null)

      expect(mockConversationStore.setCurrentConversation).toHaveBeenCalledWith(null)
    })
  })

  describe('deleteConversation', () => {
    it('应该删除会话', () => {
      const store = useChatStore()
      store.deleteConversation('conv-123')

      expect(mockConversationStore.deleteConversation).toHaveBeenCalledWith('conv-123')
    })
  })

  describe('updateConversationTitle', () => {
    it('应该更新会话标题', () => {
      const store = useChatStore()
      store.updateConversationTitle('conv-123', 'New Title')

      expect(mockConversationStore.updateConversationTitle).toHaveBeenCalledWith('conv-123', 'New Title')
    })
  })

  describe('clearConversation', () => {
    it('应该清空会话消息', () => {
      mockConversationStore.conversationById = vi.fn(() => ({
        id: 'conv-123',
        messages: [],
      }))

      const store = useChatStore()
      store.clearConversation('conv-123')

      expect(mockMessageStore.clearConversationMessages).toHaveBeenCalled()
      expect(mockConversationStore.touchConversation).toHaveBeenCalledWith('conv-123')
    })
  })

  describe('addUserMessage', () => {
    it('应该添加用户消息', () => {
      mockConversationStore.currentConversation = {
        id: 'conv-123',
        title: 'Test',
        messages: [],
        createdAt: new Date(),
        updatedAt: new Date(),
        model: 'ronManus',
      }

      const store = useChatStore()
      const messageId = store.addUserMessage('Hello')

      expect(mockMessageStore.createUserMessage).toHaveBeenCalledWith('Hello', 'conv-123')
      expect(mockMessageStore.addMessageToConversation).toHaveBeenCalled()
      expect(messageId).toBe('msg-1')
    })

    it('应该在没有会话时返回 null', () => {
      mockConversationStore.currentConversation = null

      const store = useChatStore()
      const messageId = store.addUserMessage('Hello')

      expect(messageId).toBeNull()
    })
  })

  describe('addAssistantMessage', () => {
    it('应该添加助手消息', () => {
      mockConversationStore.currentConversation = {
        id: 'conv-123',
        title: 'Test',
        messages: [],
        createdAt: new Date(),
        updatedAt: new Date(),
        model: 'ronManus',
      }

      const store = useChatStore()
      const messageId = store.addAssistantMessage('Hi there')

      expect(mockMessageStore.createAssistantMessage).toHaveBeenCalledWith('Hi there', 'conv-123', undefined)
      expect(messageId).toBe('msg-2')
    })

    it('应该支持 metadata', () => {
      mockConversationStore.currentConversation = {
        id: 'conv-123',
        title: 'Test',
        messages: [],
        createdAt: new Date(),
        updatedAt: new Date(),
        model: 'ronManus',
      }

      const store = useChatStore()
      const metadata = { toolCalls: [] }

      store.addAssistantMessage('Response', metadata)

      expect(mockMessageStore.createAssistantMessage).toHaveBeenCalledWith('Response', 'conv-123', metadata)
    })
  })

  describe('sendMessage - 流式聊天', () => {
    it('应该发送消息并处理流式响应', async () => {
      const mockStream = {
        [Symbol.asyncIterator]: async function* () {
          yield { delta: 'Hello', content: 'Hello', done: false }
          yield { delta: ' World', content: 'Hello World', done: true }
        },
        abort: vi.fn(),
        aborted: false,
        requestId: 'req-123',
      }

      vi.mocked(getOrCreateConversationId).mockReturnValue('conv-123')
      vi.mocked(getDefaultChatClient).mockReturnValue({ ...mockChatClient, stream: vi.fn().mockReturnValue(mockStream) })

      const store = useChatStore()
      const result = await store.sendMessage('Test message', 'ronManus')

      expect(mockStreamingStore.startStreaming).toHaveBeenCalled()
      // 注意：现在使用getClientId()而不是getOrCreateConversationId()
      // expect(getOrCreateConversationId).toHaveBeenCalledWith('ronManus')
      expect(result.cancel).toBeInstanceOf(Function)
      expect(result.id).toBe('crypto-random-uuid') // mocked
    })

    it('应该处理流式消息更新', async () => {
      const mockStream = {
        [Symbol.asyncIterator]: async function* () {
          yield { delta: 'Test', content: 'Test', done: false }
          yield { delta: ' message', content: 'Test message', done: true }
        },
        abort: vi.fn(),
        aborted: false,
        requestId: 'req-123',
      }

      vi.mocked(getOrCreateConversationId).mockReturnValue('conv-123')
      vi.mocked(getDefaultChatClient).mockReturnValue({ ...mockChatClient, stream: vi.fn().mockReturnValue(mockStream) })

      const store = useChatStore()
      await store.sendMessage('Test message', 'ronManus')

      expect(mockStreamingStore.updateStreamingMessage).toHaveBeenCalledWith('Test')
      expect(mockStreamingStore.updateStreamingMessage).toHaveBeenCalledWith(' message')
    })

    it('应该处理工具调用', async () => {
      const mockToolCall = {
        id: 'tool-1',
        name: 'search',
        arguments: {},
        status: 'completed',
      }

      const mockStream = {
        [Symbol.asyncIterator]: async function* () {
          yield {
            delta: 'Result',
            content: 'Result',
            done: true,
            toolCalls: [mockToolCall],
          }
        },
        abort: vi.fn(),
        aborted: false,
        requestId: 'req-123',
      }

      vi.mocked(getOrCreateConversationId).mockReturnValue('conv-123')
      vi.mocked(getDefaultChatClient).mockReturnValue({ ...mockChatClient, stream: vi.fn().mockReturnValue(mockStream) })

      const store = useChatStore()
      await store.sendMessage('Search', 'ronManus')

      expect(mockStreamingStore.addToolCall).toHaveBeenCalledWith(mockToolCall)
    })

    it('应该处理错误', async () => {
      const error = new Error('Stream failed')
      const mockStream = {
        [Symbol.asyncIterator]: async function* () {
          throw error
        },
        abort: vi.fn(),
        aborted: false,
        requestId: 'req-123',
      }

      vi.mocked(getOrCreateConversationId).mockReturnValue('conv-123')
      vi.mocked(getDefaultChatClient).mockReturnValue({ ...mockChatClient, stream: vi.fn().mockReturnValue(mockStream) })

      const store = useChatStore()

      await expect(store.sendMessage('Test', 'ronManus')).rejects.toThrow()
      expect(errorHandler.handle).toHaveBeenCalledWith(error)
      expect(mockStreamingStore.setStreamingError).toHaveBeenCalled()
    })
  })

  describe('cancelStreaming', () => {
    it('应该取消流式响应', () => {
      const store = useChatStore()
      store.cancelStreaming()

      expect(mockStreamingStore.cancelStreaming).toHaveBeenCalled()
    })
  })

  describe('updateToolCall', () => {
    it('应该更新工具调用', () => {
      mockConversationStore.currentConversation = {
        id: 'conv-123',
        messages: [
          {
            id: 'msg-1',
            content: 'Test',
            role: 'assistant',
            timestamp: new Date(),
            conversationId: 'conv-123',
            metadata: {
              toolCalls: [
                { id: 'tool-1', name: 'search', arguments: {}, status: 'running' },
              ],
            },
          },
        ],
        createdAt: new Date(),
        updatedAt: new Date(),
        model: 'ronManus',
      }

      const store = useChatStore()
      store.updateToolCall('msg-1', 'tool-1', { status: 'completed' })

      expect(mockMessageStore.updateToolCall).toHaveBeenCalled()
    })
  })

  describe('removeToolCall', () => {
    it('应该移除工具调用', () => {
      const store = useChatStore()
      store.removeToolCall('tool-1')

      expect(mockStreamingStore.removeToolCall).toHaveBeenCalledWith('tool-1')
    })
  })

  describe('clearToolCalls', () => {
    it('应该清除所有工具调用', () => {
      const store = useChatStore()
      store.clearToolCalls()

      expect(mockStreamingStore.clearToolCalls).toHaveBeenCalled()
    })
  })

  describe('持久化', () => {
    it('应该保存到存储', () => {
      mockConversationStore.allConversations = [
        {
          id: 'conv-1',
          title: 'Test',
          messages: [],
          createdAt: new Date(),
          updatedAt: new Date(),
          model: 'ronManus',
        },
      ]

      const store = useChatStore()
      store.saveToStorage()

      expect(mockPersistenceStore.saveConversations).toHaveBeenCalled()
    })

    it('应该从存储加载', () => {
      const store = useChatStore()
      store.loadFromStorage()

      expect(mockPersistenceStore.loadConversations).toHaveBeenCalled()
      expect(mockConversationStore.importConversations).toHaveBeenCalled()
    })

    it('应该初始化 store', () => {
      vi.mocked(mockPersistenceStore.loadCurrentConversation).mockReturnValue(null)
      mockConversationStore.conversationCount = 0

      const store = useChatStore()
      store.initialize()

      expect(mockPersistenceStore.loadConversations).toHaveBeenCalled()
    })
  })

  describe('backward compatibility', () => {
    it('应该提供 conversations 作为 allConversations 的别名', () => {
      const store = useChatStore()

      expect(store.conversations).toBe(store.allConversations)
    })

    it('应该提供 saveToLocalStorage 作为 saveToStorage 的别名', () => {
      const store = useChatStore()

      // Pinia wraps actions, so use toStrictEqual() or just check it's a function
      expect(store.saveToLocalStorage).toBeInstanceOf(Function)
      expect(store.saveToStorage).toBeInstanceOf(Function)
      // Check they point to the same action
      expect(store.saveToLocalStorage.name).toBe(store.saveToStorage.name)
    })
  })
})
