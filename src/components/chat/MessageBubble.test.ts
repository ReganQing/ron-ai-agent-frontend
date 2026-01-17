/**
 * MessageBubble 组件测试
 * @vitest-environment jsdom
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import MessageBubble from './MessageBubble.vue'
import type { ChatMessage } from '@/types'

// Mock browser APIs
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
})

global.requestAnimationFrame = vi.fn(cb => setTimeout(cb, 16))
global.cancelAnimationFrame = vi.fn(clearTimeout)

// Mock navigator.clipboard
const mockClipboard = {
  writeText: vi.fn().mockResolvedValue(undefined),
}

Object.assign(global.navigator, {
  clipboard: mockClipboard,
})

// Mock DOMPurify with actual filtering behavior
vi.mock('dompurify', () => ({
  default: {
    sanitize: vi.fn((html: string, config?: any) => {
      // 简单的 XSS 过滤模拟
      if (!html) return ''

      // 移除 script 标签
      let sanitized = html.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')

      // 移除危险的属性
      sanitized = sanitized.replace(/\s+on\w+="[^"]*"/gi, '') // onclick, onerror, etc.
      sanitized = sanitized.replace(/\s+on\w+='[^']*'/gi, '')
      sanitized = sanitized.replace(/\s+on\w+=[^\s>]+/gi, '')

      // 移除 javascript: 协议
      sanitized = sanitized.replace(/javascript:/gi, '')

      return sanitized
    }),
  },
}))

// Mock useGsapAnimations to prevent GSAP from initializing in tests
vi.mock('@/composables/useGsapAnimations', () => ({
  useGsapAnimations: vi.fn(() => ({
    fadeIn: vi.fn(),
    fadeOut: vi.fn(),
    slideIn: vi.fn(),
    slideOut: vi.fn(),
  })),
}))

describe('MessageBubble', () => {
  // 测试数据
  const userMessage: ChatMessage = {
    id: 'msg-1',
    content: 'Hello, AI!',
    role: 'user',
    timestamp: new Date('2026-01-17T10:00:00'),
    conversationId: 'conv-1',
  }

  const assistantMessage: ChatMessage = {
    id: 'msg-2',
    content: 'Hello! How can I help you today?',
    role: 'assistant',
    timestamp: new Date('2026-01-17T10:00:05'),
    conversationId: 'conv-1',
  }

  const longMessage: ChatMessage = {
    id: 'msg-3',
    content: 'A'.repeat(600), // 超过 500 字符
    role: 'assistant',
    timestamp: new Date('2026-01-17T10:00:10'),
    conversationId: 'conv-1',
  }

  const messageWithToolCalls: ChatMessage = {
    id: 'msg-4',
    content: 'I will help you with that.',
    role: 'assistant',
    timestamp: new Date('2026-01-17T10:00:15'),
    conversationId: 'conv-1',
    metadata: {
      toolCalls: [
        {
          id: 'tool-1',
          name: 'search',
          status: 'completed',
          arguments: { query: 'test' },
          result: { results: ['item1', 'item2'] },
        },
        {
          id: 'tool-2',
          name: 'calculate',
          status: 'failed',
          arguments: { expression: '1 + 1' },
        },
      ],
    },
  }

  const markdownMessage: ChatMessage = {
    id: 'msg-5',
    content: 'This is **bold**, this is *italic*, and this is `code`.',
    role: 'assistant',
    timestamp: new Date('2026-01-17T10:00:20'),
    conversationId: 'conv-1',
  }

  describe('基础渲染', () => {
    it('应该渲染用户消息', () => {
      const wrapper = mount(MessageBubble, {
        props: { message: userMessage },
      })

      expect(wrapper.find('.chat-bubble-user').exists()).toBe(true)
      expect(wrapper.text()).toContain('Hello, AI!')
    })

    it('应该渲染 AI 助手消息', () => {
      const wrapper = mount(MessageBubble, {
        props: { message: assistantMessage },
      })

      expect(wrapper.find('.chat-bubble-ai').exists()).toBe(true)
      expect(wrapper.text()).toContain('Hello! How can I help you today?')
    })

    it('应该显示时间戳', () => {
      const wrapper = mount(MessageBubble, {
        props: {
          message: userMessage,
          showTimestamp: true,
        },
      })

      // timeAgo 返回相对时间，如 "just now"
      expect(wrapper.find('.opacity-70').exists()).toBe(true)
    })

    it('应该隐藏时间戳当 showTimestamp 为 false', () => {
      const wrapper = mount(MessageBubble, {
        props: {
          message: userMessage,
          showTimestamp: false,
        },
      })

      expect(wrapper.find('.opacity-70').exists()).toBe(false)
    })
  })

  describe('内容格式化', () => {
    it('应该格式化 markdown 样式的粗体文本', () => {
      const wrapper = mount(MessageBubble, {
        props: { message: markdownMessage },
      })

      const html = wrapper.html()
      expect(html).toContain('<strong>bold</strong>')
    })

    it('应该格式化 markdown 样式的斜体文本', () => {
      const wrapper = mount(MessageBubble, {
        props: { message: markdownMessage },
      })

      const html = wrapper.html()
      expect(html).toContain('<em>italic</em>')
    })

    it('应该格式化 markdown 样式的代码文本', () => {
      const wrapper = mount(MessageBubble, {
        props: { message: markdownMessage },
      })

      const html = wrapper.html()
      expect(html).toContain('<code')
      expect(html).toContain('code')
    })

    it('应该处理换行符', () => {
      const message: ChatMessage = {
        ...userMessage,
        content: 'Line 1\nLine 2\nLine 3',
      }

      const wrapper = mount(MessageBubble, {
        props: { message },
      })

      const html = wrapper.html()
      expect(html).toContain('<br>')
    })
  })

  describe('XSS 防护 (DOMPurify)', () => {
    it('应该过滤危险的脚本标签', () => {
      const maliciousMessage: ChatMessage = {
        ...userMessage,
        content: 'Hello <script>alert("XSS")</script> World',
      }

      const wrapper = mount(MessageBubble, {
        props: { message: maliciousMessage },
      })

      const html = wrapper.html()
      expect(html).not.toContain('<script>')
      expect(html).not.toContain('alert(')
    })

    it('应该过滤危险的 onclick 属性', () => {
      const maliciousMessage: ChatMessage = {
        ...userMessage,
        content: 'Click <span onclick="alert(\'XSS\')">here</span>',
      }

      const wrapper = mount(MessageBubble, {
        props: { message: maliciousMessage },
      })

      const html = wrapper.html()
      expect(html).not.toContain('onclick')
    })

    it('应该允许安全的 HTML 标签', () => {
      const safeMessage: ChatMessage = {
        ...userMessage,
        content: 'This is <strong>bold</strong> and <em>italic</em>',
      }

      const wrapper = mount(MessageBubble, {
        props: { message: safeMessage },
      })

      const html = wrapper.html()
      expect(html).toContain('<strong>bold</strong>')
      expect(html).toContain('<em>italic</em>')
    })
  })

  describe('展开/折叠功能', () => {
    it('应该在长消息时显示 "Show more" 按钮', () => {
      const wrapper = mount(MessageBubble, {
        props: { message: longMessage },
      })

      expect(wrapper.find('.text-primary-400').exists()).toBe(true)
      expect(wrapper.text()).toContain('Show more')
    })

    it('应该在展开后隐藏展开按钮', async () => {
      const wrapper = mount(MessageBubble, {
        props: { message: longMessage },
      })

      // 初始状态：按钮存在
      expect(wrapper.find('.text-primary-400').exists()).toBe(true)

      const button = wrapper.find('.text-primary-400')
      await button.trigger('click')
      await nextTick()

      // 展开后按钮应该消失（因为 isExpanded = true，shouldShowExpand = false）
      expect(wrapper.find('.text-primary-400').exists()).toBe(false)
    })

    it('应该截断长消息内容', () => {
      const wrapper = mount(MessageBubble, {
        props: { message: longMessage },
      })

      const text = wrapper.text()
      // 应该截断到约 500 字符
      expect(text.length).toBeLessThan(600)
    })

    it('展开后应该显示完整内容', async () => {
      const wrapper = mount(MessageBubble, {
        props: { message: longMessage },
      })

      const button = wrapper.find('.text-primary-400')
      await button.trigger('click')
      await nextTick()

      const text = wrapper.text()
      // 应该包含完整内容
      expect(text.length).toBeGreaterThan(500)
    })

    it('短消息不应该显示展开按钮', () => {
      const wrapper = mount(MessageBubble, {
        props: { message: userMessage },
      })

      expect(wrapper.find('.text-primary-400').exists()).toBe(false)
    })
  })

  describe('工具调用显示', () => {
    it('应该显示工具调用数量', () => {
      const wrapper = mount(MessageBubble, {
        props: { message: messageWithToolCalls },
      })

      const text = wrapper.text()
      expect(text).toContain('2 tools')
    })

    it('应该显示每个工具调用的名称', () => {
      const wrapper = mount(MessageBubble, {
        props: { message: messageWithToolCalls },
      })

      const text = wrapper.text()
      expect(text).toContain('search')
      expect(text).toContain('calculate')
    })

    it('应该显示工具调用的状态', () => {
      const wrapper = mount(MessageBubble, {
        props: { message: messageWithToolCalls },
      })

      const text = wrapper.text()
      expect(text).toContain('completed')
      expect(text).toContain('failed')
    })

    it('应该显示工具调用的参数', () => {
      const wrapper = mount(MessageBubble, {
        props: { message: messageWithToolCalls },
      })

      const html = wrapper.html()
      expect(html).toContain('query')
      expect(html).toContain('test')
    })

    it('应该显示工具调用的结果', () => {
      const wrapper = mount(MessageBubble, {
        props: { message: messageWithToolCalls },
      })

      const text = wrapper.text()
      expect(text).toContain('Result:')
    })

    it('没有工具调用时不应该显示工具区域', () => {
      const wrapper = mount(MessageBubble, {
        props: { message: assistantMessage },
      })

      expect(wrapper.find('.bg-gray-800\\/50').exists()).toBe(false)
    })
  })

  describe('操作按钮', () => {
    it('应该显示复制按钮', () => {
      const wrapper = mount(MessageBubble, {
        props: {
          message: userMessage,
          showActions: true,
        },
      })

      expect(wrapper.find('[aria-label="复制消息"]').exists()).toBe(true)
    })

    it('应该显示重试按钮（仅 AI 消息）', () => {
      const wrapper = mount(MessageBubble, {
        props: {
          message: assistantMessage,
          showActions: true,
        },
      })

      expect(wrapper.find('[aria-label="重试消息"]').exists()).toBe(true)
    })

    it('用户消息不应该显示重试按钮', () => {
      const wrapper = mount(MessageBubble, {
        props: {
          message: userMessage,
          showActions: true,
        },
      })

      expect(wrapper.find('[aria-label="重试消息"]').exists()).toBe(false)
    })

    it('应该显示删除按钮', () => {
      const wrapper = mount(MessageBubble, {
        props: {
          message: userMessage,
          showActions: true,
        },
      })

      expect(wrapper.find('[aria-label="删除消息"]').exists()).toBe(true)
    })

    it('showActions 为 false 时应该隐藏所有操作按钮', () => {
      const wrapper = mount(MessageBubble, {
        props: {
          message: userMessage,
          showActions: false,
        },
      })

      expect(wrapper.find('[aria-label="复制消息"]').exists()).toBe(false)
      expect(wrapper.find('[aria-label="删除消息"]').exists()).toBe(false)
    })
  })

  describe('事件触发', () => {
    it('应该触发 copy 事件当点击复制按钮', async () => {
      const wrapper = mount(MessageBubble, {
        props: {
          message: userMessage,
          showActions: true,
        },
      })

      const copyButton = wrapper.find('[aria-label="复制消息"]')
      await copyButton.trigger('click')
      await nextTick()

      expect(wrapper.emitted('copy')).toBeTruthy()
      expect(wrapper.emitted('copy')?.[0]).toEqual([userMessage.content])
      expect(mockClipboard.writeText).toHaveBeenCalledWith(userMessage.content)
    })

    it('应该触发 retry 事件当点击重试按钮', async () => {
      const wrapper = mount(MessageBubble, {
        props: {
          message: assistantMessage,
          showActions: true,
        },
      })

      const retryButton = wrapper.find('[aria-label="重试消息"]')
      await retryButton.trigger('click')
      await nextTick()

      expect(wrapper.emitted('retry')).toBeTruthy()
      expect(wrapper.emitted('retry')?.[0]).toEqual([assistantMessage.id])
    })

    it('应该触发 delete 事件当点击删除按钮', async () => {
      const wrapper = mount(MessageBubble, {
        props: {
          message: userMessage,
          showActions: true,
        },
      })

      const deleteButton = wrapper.find('[aria-label="删除消息"]')
      await deleteButton.trigger('click')
      await nextTick()

      expect(wrapper.emitted('delete')).toBeTruthy()
      expect(wrapper.emitted('delete')?.[0]).toEqual([userMessage.id])
    })
  })

  describe('流式消息标记', () => {
    it('应该在流式消息时显示动画边框', () => {
      const wrapper = mount(MessageBubble, {
        props: {
          message: assistantMessage,
          isStreaming: true,
        },
      })

      const bubble = wrapper.find('.chat-bubble')
      expect(bubble.classes()).toContain('border-2')
      expect(bubble.classes()).toContain('border-dashed')
    })

    it('应该在流式消息时显示脉冲指示器', () => {
      const wrapper = mount(MessageBubble, {
        props: {
          message: assistantMessage,
          isStreaming: true,
        },
      })

      expect(wrapper.find('.animate-pulse').exists()).toBe(true)
      expect(wrapper.find('.bg-primary-500').exists()).toBe(true)
    })

    it('非流式消息不应该有流式标记', () => {
      const wrapper = mount(MessageBubble, {
        props: {
          message: assistantMessage,
          isStreaming: false,
        },
      })

      const bubble = wrapper.find('.chat-bubble')
      expect(bubble.classes()).not.toContain('border-dashed')
      expect(wrapper.find('.animate-pulse').exists()).toBe(false)
    })
  })

  describe('内容插槽', () => {
    it('应该允许自定义内容通过插槽', () => {
      const wrapper = mount(MessageBubble, {
        props: { message: assistantMessage },
        slots: {
          content: '<div class="custom-content">Custom Message</div>',
        },
      })

      expect(wrapper.find('.custom-content').exists()).toBe(true)
      expect(wrapper.text()).toContain('Custom Message')
    })
  })

  describe('响应式行为', () => {
    it('应该在消息出现时自动滚动到视图', async () => {
      const scrollIntoViewMock = vi.fn()

      // Mock Element.prototype.scrollIntoView
      Element.prototype.scrollIntoView = scrollIntoViewMock

      mount(MessageBubble, {
        props: { message: userMessage },
      })

      await nextTick()

      expect(scrollIntoViewMock).toHaveBeenCalledWith({
        behavior: 'smooth',
        block: 'nearest',
      })
    })
  })

  describe('可访问性', () => {
    it('应该有正确的 aria-label', () => {
      const wrapper = mount(MessageBubble, {
        props: {
          message: userMessage,
          showActions: true,
        },
      })

      expect(wrapper.find('[aria-label="复制消息"]').exists()).toBe(true)
      expect(wrapper.find('[aria-label="删除消息"]').exists()).toBe(true)
    })

    it('AI 消息应该有重试按钮的 aria-label', () => {
      const wrapper = mount(MessageBubble, {
        props: {
          message: assistantMessage,
          showActions: true,
        },
      })

      expect(wrapper.find('[aria-label="重试消息"]').exists()).toBe(true)
    })
  })
})
