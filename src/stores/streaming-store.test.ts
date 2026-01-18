/**
 * StreamingStore 单元测试
 * @vitest-environment jsdom
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useStreamingStore } from './streaming-store'
import type { ToolCall } from '@/types'

describe('useStreamingStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  describe('初始状态', () => {
    it('应该有正确的初始状态', () => {
      const store = useStreamingStore()

      expect(store.streamingMessage).toBe('')
      expect(store.isLoading).toBe('idle')
      expect(store.activeToolCalls).toEqual(new Map())
      expect(store.error).toBeNull()
      expect(store.hasActiveStreaming).toBe(false)
    })
  })

  describe('startStreaming', () => {
    it('应该开始流式响应', () => {
      const store = useStreamingStore()
      const abortController = {
        abort: vi.fn(),
        aborted: false,
      }

      store.startStreaming('req-123', abortController)

      expect(store.isLoading).toBe('loading')
      expect(store.streamingMessage).toBe('')
      expect(store.error).toBeNull()
      expect(store.activeToolCalls.size).toBe(0)
    })

    it('应该存储 abort controller', () => {
      const store = useStreamingStore()
      const abortController = {
        abort: vi.fn(),
        aborted: false,
      }

      store.startStreaming('req-123', abortController)

      expect(store.currentRequestId).toBe('req-123')
      expect(store.currentAbortController).toEqual(abortController)
    })

    it('应该清除之前的错误', () => {
      const store = useStreamingStore()
      store.setStreamingError(new Error('Previous error'))

      const abortController = { abort: vi.fn(), aborted: false }
      store.startStreaming('req-123', abortController)

      expect(store.error).toBeNull()
    })
  })

  describe('updateStreamingMessage', () => {
    it('应该更新流式消息', () => {
      const store = useStreamingStore()

      store.updateStreamingMessage('Hello')
      expect(store.streamingMessage).toBe('Hello')

      store.updateStreamingMessage(' World')
      expect(store.streamingMessage).toBe('Hello World')
    })

    it('应该累积消息内容', () => {
      const store = useStreamingStore()

      store.updateStreamingMessage('First')
      store.updateStreamingMessage(' Second')
      store.updateStreamingMessage(' Third')

      expect(store.streamingMessage).toBe('First Second Third')
    })
  })

  describe('addToolCall', () => {
    it('应该添加工具调用', () => {
      const store = useStreamingStore()
      const toolCall: ToolCall = {
        id: 'tool-1',
        name: 'search',
        arguments: { query: 'test' },
        status: 'running',
      }

      store.addToolCall(toolCall)

      expect(store.activeToolCalls.size).toBe(1)
      expect(store.activeToolCalls.get('tool-1')).toEqual(toolCall)
    })

    it('应该支持多个工具调用', () => {
      const store = useStreamingStore()

      store.addToolCall({
        id: 'tool-1',
        name: 'search',
        arguments: {},
        status: 'running',
      })

      store.addToolCall({
        id: 'tool-2',
        name: 'calculate',
        arguments: {},
        status: 'running',
      })

      expect(store.activeToolCalls.size).toBe(2)
    })

    it('应该更新已存在的工具调用', () => {
      const store = useStreamingStore()

      store.addToolCall({
        id: 'tool-1',
        name: 'search',
        arguments: { query: 'test' },
        status: 'running',
      })

      store.addToolCall({
        id: 'tool-1',
        name: 'search',
        arguments: { query: 'test', limit: 10 },
        status: 'completed',
      })

      const toolCall = store.activeToolCalls.get('tool-1')
      expect(toolCall?.arguments).toEqual({ query: 'test', limit: 10 })
      expect(toolCall?.status).toBe('completed')
    })
  })

  describe('finishStreaming', () => {
    it('应该完成流式响应并返回结果', () => {
      const store = useStreamingStore()
      const abortController = { abort: vi.fn(), aborted: false }

      store.startStreaming('req-123', abortController)
      store.updateStreamingMessage('Final message')
      store.addToolCall({
        id: 'tool-1',
        name: 'search',
        arguments: {},
        status: 'completed',
      })

      const result = store.finishStreaming()

      expect(result).toEqual({
        message: 'Final message',
        toolCalls: [
          {
            id: 'tool-1',
            name: 'search',
            arguments: {},
            status: 'completed',
          },
        ],
      })

      expect(store.isLoading).toBe('completed')
      expect(store.streamingMessage).toBe('')
      // 注意：finishStreaming不再清除activeToolCalls，保留供UI使用
      expect(store.activeToolCalls.size).toBe(1)
      expect(store.currentRequestId).toBeNull()
      expect(store.currentAbortController).toBeNull()
    })

    it('应该返回空数组如果没有工具调用', () => {
      const store = useStreamingStore()
      const abortController = { abort: vi.fn(), aborted: false }

      store.startStreaming('req-123', abortController)
      store.updateStreamingMessage('Test message')

      const result = store.finishStreaming()

      expect(result.toolCalls).toEqual([])
    })
  })

  describe('cancelStreaming', () => {
    it('应该取消流式响应', () => {
      const store = useStreamingStore()
      const abortController = {
        abort: vi.fn(),
        aborted: false,
      }

      store.startStreaming('req-123', abortController)
      store.cancelStreaming()

      expect(abortController.abort).toHaveBeenCalled()
      expect(store.isLoading).toBe('idle')
    })

    it('应该清除所有状态', () => {
      const store = useStreamingStore()
      const abortController = {
        abort: vi.fn(),
        aborted: false,
      }

      store.startStreaming('req-123', abortController)
      store.updateStreamingMessage('Test')
      store.addToolCall({
        id: 'tool-1',
        name: 'search',
        arguments: {},
        status: 'running',
      })

      store.cancelStreaming()

      expect(store.streamingMessage).toBe('')
      expect(store.activeToolCalls.size).toBe(0)
      expect(store.currentRequestId).toBeNull()
      expect(store.currentAbortController).toBeNull()
    })
  })

  describe('setStreamingError', () => {
    it('应该设置错误状态', () => {
      const store = useStreamingStore()
      const error = new Error('Stream failed')

      store.setStreamingError(error)

      expect(store.error).toBe(error)
      expect(store.isLoading).toBe('error')
    })

    it('应该覆盖之前的错误', () => {
      const store = useStreamingStore()

      store.setStreamingError(new Error('First error'))
      store.setStreamingError(new Error('Second error'))

      expect(store.error?.message).toBe('Second error')
    })
  })

  describe('removeToolCall', () => {
    it('应该移除指定的工具调用', () => {
      const store = useStreamingStore()

      store.addToolCall({
        id: 'tool-1',
        name: 'search',
        arguments: {},
        status: 'running',
      })

      store.removeToolCall('tool-1')

      expect(store.activeToolCalls.size).toBe(0)
      expect(store.activeToolCalls.has('tool-1')).toBe(false)
    })

    it('应该忽略不存在的工具调用', () => {
      const store = useStreamingStore()

      expect(() => {
        store.removeToolCall('non-existent')
      }).not.toThrow()
    })
  })

  describe('clearToolCalls', () => {
    it('应该清除所有工具调用', () => {
      const store = useStreamingStore()

      store.addToolCall({
        id: 'tool-1',
        name: 'search',
        arguments: {},
        status: 'running',
      })

      store.addToolCall({
        id: 'tool-2',
        name: 'calculate',
        arguments: {},
        status: 'running',
      })

      store.clearToolCalls()

      expect(store.activeToolCalls.size).toBe(0)
    })
  })

  describe('hasActiveStreaming', () => {
    it('应该在有活动流式响应时返回 true', () => {
      const store = useStreamingStore()
      const abortController = {
        abort: vi.fn(),
        aborted: false,
      }

      store.startStreaming('req-123', abortController)

      expect(store.hasActiveStreaming).toBe(true)
    })

    it('应该在没有活动流式响应时返回 false', () => {
      const store = useStreamingStore()

      expect(store.hasActiveStreaming).toBe(false)
    })

    it('应该在完成流式响应后返回 false', () => {
      const store = useStreamingStore()
      const abortController = {
        abort: vi.fn(),
        aborted: false,
      }

      store.startStreaming('req-123', abortController)
      store.finishStreaming()

      expect(store.hasActiveStreaming).toBe(false)
    })
  })

  describe('isLoading 状态', () => {
    it('应该在 idle 状态时返回 "idle"', () => {
      const store = useStreamingStore()
      expect(store.isLoading).toBe('idle')
    })

    it('应该在加载状态时返回 "loading"', () => {
      const store = useStreamingStore()
      const abortController = {
        abort: vi.fn(),
        aborted: false,
      }

      store.startStreaming('req-123', abortController)
      expect(store.isLoading).toBe('loading')
    })

    it('应该在错误状态时返回 "error"', () => {
      const store = useStreamingStore()
      store.setStreamingError(new Error('Error'))
      expect(store.isLoading).toBe('error')
    })

    it('应该在完成后返回 "completed"', () => {
      const store = useStreamingStore()
      const abortController = {
        abort: vi.fn(),
        aborted: false,
      }

      store.startStreaming('req-123', abortController)
      store.finishStreaming()

      expect(store.isLoading).toBe('completed')
    })
  })
})
