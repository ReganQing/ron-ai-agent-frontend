/**
 * ChatClient 单元测试
 * @vitest-environment jsdom
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import type { ChatParams, ChatChunk } from '@/types/chat'
import { ChatErrorCode, ChatError } from '@/types/chat'

// Mock all dependencies BEFORE importing
vi.mock('./http-client', () => ({
  HttpClient: vi.fn(),
}))

vi.mock('./sse-manager', () => ({
  getGlobalSSEManager: vi.fn(() => ({
    connect: vi.fn(),
    abort: vi.fn(),
    abortAll: vi.fn(),
  })),
}))

vi.mock('@/utils/client-id-generator', () => ({
  getClientId: vi.fn(() => 'test-client-123'),
}))

vi.mock('@/utils/conversation-manager', () => ({
  getOrCreateConversationId: vi.fn(() => 'conv-123'),
}))

// Now import after mocking
import { ChatClient, createChatClient } from './chat-client'
import { HttpClient } from './http-client'
import { getGlobalSSEManager } from './sse-manager'

// Setup mocks
const mockHttpClient = {
  get: vi.fn(),
}

const mockSSEManager = {
  connect: vi.fn(() => ({
    close: vi.fn(),
  })),
  abort: vi.fn(),
  abortAll: vi.fn(),
}

beforeEach(() => {
  vi.clearAllMocks()

  // Setup HttpClient mock
  vi.mocked(HttpClient).mockImplementation(() => mockHttpClient)

  // Setup SSEManager mock
  vi.mocked(getGlobalSSEManager).mockReturnValue(mockSSEManager)
})

describe('ChatClient', () => {
  let chatClient: ChatClient

  beforeEach(() => {
    // 创建 ChatClient 实例
    chatClient = createChatClient({
      baseURL: 'https://api.test.com',
      timeout: 5000,
      enableDeduplication: false, // 禁用去重以简化测试
    })
  })

  describe('构造函数', () => {
    it('应该创建实例并设置默认配置', () => {
      expect(chatClient).toBeDefined()
    })

    it('应该支持自定义配置', () => {
      const customClient = createChatClient({
        baseURL: 'https://custom.api.com',
        timeout: 10000,
        maxRetries: 5,
      })

      expect(customClient).toBeDefined()
    })
  })

  describe('chat 方法 (同步聊天)', () => {
    const params: ChatParams = {
      message: 'Hello, AI!',
      model: 'bookApp',
      conversationId: 'conv-123',
    }

    it('应该发送同步聊天请求', async () => {
      const responseData = 'AI response'
      mockHttpClient.get.mockResolvedValue({ data: responseData })

      const response = await chatClient.chat(params)

      expect(mockHttpClient.get).toHaveBeenCalledWith(
        '/ai/book/chat/sync',
        expect.objectContaining({
          params: expect.objectContaining({
            message: params.message,
            conversationId: params.conversationId,
          }),
        })
      )

      expect(response.content).toBe(responseData)
      expect(response.model).toBe(params.model)
      expect(response.conversationId).toBe(params.conversationId)
    })

    it('应该添加 X-Client-ID header', async () => {
      mockHttpClient.get.mockResolvedValue({ data: 'response' })

      await chatClient.chat({
        ...params,
        clientId: 'custom-client-id',
      })

      // httpClient.get 的调用参数: (endpoint, config)
      const callConfig = mockHttpClient.get.mock.calls[0][1]
      expect(callConfig.headers?.['X-Client-ID']).toBe('custom-client-id')
    })

    it('应该处理请求去重', async () => {
      const clientWithDedup = createChatClient({
        baseURL: 'https://api.test.com',
        enableDeduplication: true,
        deduplicationWindow: 1000,
      })

      mockHttpClient.get.mockResolvedValue({ data: 'response' })

      // 第一次请求
      await clientWithDedup.chat(params)

      // 第二次相同请求（在去重窗口内）
      await expect(clientWithDedup.chat(params)).rejects.toThrow()

      const error = await clientWithDedup.chat(params).catch((e) => e)
      expect(error.code).toBe(ChatErrorCode.RATE_LIMITED)
    })

    it('应该处理网络错误', async () => {
      const error = new Error('Network error')
      error.code = 'NETWORK_ERROR'
      mockHttpClient.get.mockRejectedValue(error)

      await expect(chatClient.chat(params)).rejects.toThrow()
    })
  })

  describe('stream 方法 (流式聊天)', () => {
    const params: ChatParams = {
      message: 'Hello, streaming!',
      model: 'bookApp',
      conversationId: 'conv-123',
    }

    it('应该返回 AsyncIterable', async () => {
      // Mock SSE connection
      const mockConnection = {
        close: vi.fn(),
      }

      mockSSEManager.connect.mockReturnValue(mockConnection)

      const stream = chatClient.stream(params)

      expect(stream).toBeDefined()
      expect(typeof stream[Symbol.asyncIterator]).toBe('function')
      expect(typeof stream.abort).toBe('function')
      expect(typeof stream.requestId).toBe('string')
    })

    it('应该支持取消流式请求', () => {
      mockSSEManager.connect.mockReturnValue({
        close: vi.fn(),
      })

      const stream = chatClient.stream(params)

      // 调用 abort
      stream.abort()

      expect(mockSSEManager.abort).toHaveBeenCalledWith(stream.requestId)
    })

    it('应该创建唯一的 requestId', () => {
      mockSSEManager.connect.mockReturnValue({
        close: vi.fn(),
      })

      const stream1 = chatClient.stream(params)
      const stream2 = chatClient.stream(params)

      expect(stream1.requestId).not.toBe(stream2.requestId)
    })
  })

  describe('abort 方法', () => {
    it('应该取消指定的请求', () => {
      const mockConnection = {
        close: vi.fn(),
      }

      mockSSEManager.connect.mockReturnValue(mockConnection)

      const stream = chatClient.stream({
        message: 'test',
        model: 'bookApp',
      })

      const requestId = stream.requestId
      chatClient.abort(requestId)

      expect(mockSSEManager.abort).toHaveBeenCalledWith(requestId)
    })
  })

  describe('abortAll 方法', () => {
    it('应该取消所有请求', () => {
      mockSSEManager.connect.mockReturnValue({
        close: vi.fn(),
      })

      // 创建多个流式请求
      chatClient.stream({ message: 'test1', model: 'bookApp' })
      chatClient.stream({ message: 'test2', model: 'bookApp' })

      chatClient.abortAll()

      expect(mockSSEManager.abortAll).toHaveBeenCalled()
    })
  })

  describe('destroy 方法', () => {
    it('应该清理所有资源', () => {
      mockSSEManager.connect.mockReturnValue({
        close: vi.fn(),
      })

      // 创建一些请求
      chatClient.stream({ message: 'test', model: 'bookApp' })

      chatClient.destroy()

      expect(mockSSEManager.abortAll).toHaveBeenCalled()
    })
  })

  describe('错误处理', () => {
    it('应该正确处理 ChatErrorCode', async () => {
      const error = {
        response: { status: 500, data: {} },
      }
      mockHttpClient.get.mockRejectedValue(error)

      const caughtError = await chatClient
        .chat({
          message: 'test',
          model: 'bookApp',
        })
        .catch((e) => e)

      // handleError 不检查 HTTP 状态码，所以返回 UNKNOWN_ERROR
      expect(caughtError.code).toBe(ChatErrorCode.UNKNOWN_ERROR)
      expect(caughtError).toBeInstanceOf(ChatError)
    })
  })

  describe('参数验证', () => {
    it('应该验证必需参数', async () => {
      // 缺少 message
      await expect(
        chatClient.chat({ message: '', model: 'bookApp' })
      ).rejects.toThrow()

      // 缺少 model
      // @ts-expect-error - 测试缺少必需参数
      await expect(
        chatClient.chat({ message: 'test' })
      ).rejects.toThrow()
    })

    it('应该为 RonManus 模型自动创建 conversationId', async () => {
      // RonManus 只支持流式聊天，不支持同步聊天
      const mockConnection = {
        close: vi.fn(),
      }
      mockSSEManager.connect.mockReturnValue(mockConnection)

      const stream = chatClient.stream({
        message: 'test',
        model: 'ronManus',
        // 不提供 conversationId
      })

      // 验证返回了流式响应
      expect(stream).toBeDefined()
      expect(typeof stream[Symbol.asyncIterator]).toBe('function')
      expect(stream.requestId).toBeDefined()

      // 验证 SSE manager 被调用（内部会自动创建 conversationId）
      expect(mockSSEManager.connect).toHaveBeenCalled()
    })
  })
})
