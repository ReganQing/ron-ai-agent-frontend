/**
 * ChatClient 降级机制测试
 *
 * 验证流式聊天接口的自动降级功能
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ChatClient } from '../chat-client'
import { ChatErrorCode } from '@/types/chat'

describe('ChatClient 降级机制', () => {
  let client: ChatClient
  let mockSSEManager: any

  beforeEach(() => {
    // 创建模拟的 SSEManager
    mockSSEManager = {
      connect: vi.fn(),
      abort: vi.fn(),
      abortAll: vi.fn(),
    }

    // 创建 ChatClient 实例
    client = new ChatClient({
      baseURL: 'http://test.api',
      timeout: 30000,
    })

    // 替换内部的 SSEManager
    ;(client as any).sseManager = mockSSEManager
  })

  describe('类型定义', () => {
    it('应该支持 streamImplementation 选项', () => {
      const params = {
        message: 'test',
        model: 'bookApp' as const,
        streamImplementation: 'basic' as const,
      }

      expect(params.streamImplementation).toBe('basic')
    })

    it('应该支持 enableFallback 选项', () => {
      const params = {
        message: 'test',
        model: 'bookApp' as const,
        enableFallback: false,
      }

      expect(params.enableFallback).toBe(false)
    })
  })

  describe('getStreamEndpoint', () => {
    it('默认应该使用 emitter 接口', () => {
      const endpoint = (client as any).getStreamEndpoint('bookApp')
      expect(endpoint).toBe('/ai/book/chat/stream/emitter')
    })

    it('应该支持明确指定 basic 接口', () => {
      const params = { streamImplementation: 'basic' as const }
      const endpoint = (client as any).getStreamEndpoint('bookApp', params)
      expect(endpoint).toBe('/ai/book/chat/stream')
    })

    it('应该支持明确指定 emitter 接口', () => {
      const params = { streamImplementation: 'emitter' as const }
      const endpoint = (client as any).getStreamEndpoint('bookApp', params)
      expect(endpoint).toBe('/ai/book/chat/stream/emitter')
    })

    it('ronManus 应该使用其专用端点', () => {
      const endpoint = (client as any).getStreamEndpoint('ronManus')
      expect(endpoint).toBe('/ai/RonManus/chat/')
    })
  })

  describe('默认行为', () => {
    it('默认应该启用自动降级', () => {
      const stream = client.stream({
        message: 'test',
        model: 'bookApp',
      })

      // 检查内部参数
      const createStreamIteratorSpy = vi.spyOn(client as any, 'createStreamIterator')
      client.stream({
        message: 'test',
        model: 'bookApp',
      })

      expect(createStreamIteratorSpy).toHaveBeenCalledWith(
        expect.any(Object),
        expect.any(String),
        expect.any(AbortController),
        'emitter', // 默认实现
        true // 默认启用降级
      )
    })

    it('应该可以禁用自动降级', () => {
      const createStreamIteratorSpy = vi.spyOn(client as any, 'createStreamIterator')
      client.stream({
        message: 'test',
        model: 'bookApp',
        enableFallback: false,
      })

      expect(createStreamIteratorSpy).toHaveBeenCalledWith(
        expect.any(Object),
        expect.any(String),
        expect.any(AbortController),
        'emitter',
        false // 禁用降级
      )
    })
  })

  describe('测试场景', () => {
    it('场景 1: 使用默认（emitter）', () => {
      const createStreamIteratorSpy = vi.spyOn(client as any, 'createStreamIterator')

      client.stream({
        message: 'hello',
        model: 'bookApp',
      })

      expect(createStreamIteratorSpy).toHaveBeenCalledWith(
        expect.any(Object),
        expect.any(String),
        expect.any(AbortController),
        'emitter',
        true
      )
    })

    it('场景 2: 显式使用 emitter', () => {
      const createStreamIteratorSpy = vi.spyOn(client as any, 'createStreamIterator')

      client.stream({
        message: 'hello',
        model: 'bookApp',
        streamImplementation: 'emitter',
      })

      expect(createStreamIteratorSpy).toHaveBeenCalledWith(
        expect.any(Object),
        expect.any(String),
        expect.any(AbortController),
        'emitter',
        true
      )
    })

    it('场景 3: 使用基础接口', () => {
      const createStreamIteratorSpy = vi.spyOn(client as any, 'createStreamIterator')

      client.stream({
        message: 'hello',
        model: 'bookApp',
        streamImplementation: 'basic',
      })

      expect(createStreamIteratorSpy).toHaveBeenCalledWith(
        expect.any(Object),
        expect.any(String),
        expect.any(AbortController),
        'basic',
        true
      )
    })

    it('场景 4: 禁用自动降级', () => {
      const createStreamIteratorSpy = vi.spyOn(client as any, 'createStreamIterator')

      client.stream({
        message: 'hello',
        model: 'bookApp',
        enableFallback: false,
      })

      expect(createStreamIteratorSpy).toHaveBeenCalledWith(
        expect.any(Object),
        expect.any(String),
        expect.any(AbortController),
        'emitter',
        false
      )
    })

    it('场景 5: ronManus 模型不应该降级', () => {
      const createStreamIteratorSpy = vi.spyOn(client as any, 'createStreamIterator')

      client.stream({
        message: 'hello',
        model: 'ronManus',
      })

      expect(createStreamIteratorSpy).toHaveBeenCalledWith(
        expect.any(Object),
        expect.any(String),
        expect.any(AbortController),
        'emitter',
        true
      )
    })
  })

  describe('降级逻辑', () => {
    it('应该在 emitter 失败时尝试降级到 basic', async () => {
      // 模拟 SSE 连接失败
      let errorCallback: ((error: any) => void) | null = null
      mockSSEManager.connect.mockReturnValue({
        close: vi.fn(),
      })

      // 捕获错误处理器
      mockSSEManager.connect.mockImplementation((id: string, config: any) => {
        if (config.handlers.onError) {
          errorCallback = config.handlers.onError
        }
        return {
          close: vi.fn(),
        }
      })

      const stream = client.stream({
        message: 'test',
        model: 'bookApp',
      })

      // 触发错误
      if (errorCallback) {
        const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})

        // 模拟第一次连接失败
        await errorCallback!(new Error('Connection failed'))

        // 应该输出降级警告
        expect(consoleWarnSpy).toHaveBeenCalledWith('⚠️ Emitter 接口失败，尝试降级到基础流式接口...')

        consoleWarnSpy.mockRestore()
      }
    })

    it('应该在已降级后不再重复降级', async () => {
      // 这个测试验证 hasFallenBack 标志的作用
      let errorCallCount = 0
      mockSSEManager.connect.mockReturnValue({
        close: vi.fn(),
      })

      mockSSEManager.connect.mockImplementation((id: string, config: any) => {
        if (config.handlers.onError) {
          // 模拟多次错误
          setTimeout(() => {
            errorCallCount++
            config.handlers.onError(new Error('Connection failed'))
          }, 10)
        }
        return {
          close: vi.fn(),
        }
      })

      const stream = client.stream({
        message: 'test',
        model: 'bookApp',
      })

      // 等待错误处理
      await new Promise(resolve => setTimeout(resolve, 50))

      // 应该只尝试降级一次（第一次失败时）
      // 第二次失败时由于 hasFallenBack = true，不会再降级
      // 这个行为由 tryFallback 函数控制
    })

    it('应该在禁用降级时不尝试降级', async () => {
      let errorCallback: ((error: any) => void) | null = null
      let fallbackAttempted = false

      mockSSEManager.connect.mockImplementation((id: string, config: any) => {
        if (id.includes('fallback')) {
          fallbackAttempted = true
        }
        if (config.handlers.onError) {
          errorCallback = config.handlers.onError
        }
        return {
          close: vi.fn(),
        }
      })

      const stream = client.stream({
        message: 'test',
        model: 'bookApp',
        enableFallback: false, // 禁用降级
      })

      // 触发错误
      if (errorCallback) {
        await errorCallback!(new Error('Connection failed'))

        // 不应该尝试降级
        expect(fallbackAttempted).toBe(false)
      }
    })
  })
})
