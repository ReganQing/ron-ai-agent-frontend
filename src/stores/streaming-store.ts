/**
 * 流式响应管理 Store
 * 负责 AI 流式响应的状态管理
 * 遵循单一职责原则，只关注流式响应本身
 */

import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { ToolCall, LoadingState } from '@/types'

export const useStreamingStore = defineStore('streaming', () => {
  // State
  const streamingMessage = ref<string>('')
  const isLoading = ref<LoadingState>('idle')
  const activeToolCalls = ref<Map<string, ToolCall>>(new Map())
  const error = ref<string | null>(null)
  const currentAbortController = ref<{ abort: () => void; aborted: boolean } | null>(null)
  const currentRequestId = ref<string | null>(null)

  // Getters
  const isStreaming = computed(() => streamingMessage.value.length > 0)
  const hasActiveStreaming = computed(() => currentRequestId.value !== null)
  const canAbort = computed(() => currentAbortController.value !== null)
  const activeToolCallsList = computed(() => Array.from(activeToolCalls.value.values()))

  /**
   * 开始流式响应
   */
  const startStreaming = (requestId: string, abortController: { abort: () => void; aborted: boolean }): void => {
    streamingMessage.value = ''
    isLoading.value = 'loading'
    error.value = null
    currentRequestId.value = requestId
    currentAbortController.value = abortController
    // 新请求开始时清空 tool calls，避免沿用上次的工具调用状态
    activeToolCalls.value.clear()
  }

  /**
   * 更新流式消息
   */
  const updateStreamingMessage = (chunk: string): void => {
    streamingMessage.value += chunk
  }

  /**
   * 完成流式响应
   */
  const finishStreaming = (): { message: string; toolCalls: ToolCall[] } => {
    const finalMessage = streamingMessage.value
    const finalToolCalls = Array.from(activeToolCalls.value.values())

    // 重置状态（但保留tool calls供UI使用）
    streamingMessage.value = ''
    isLoading.value = 'completed'
    currentRequestId.value = null
    currentAbortController.value = null
    // 不立即清除tool calls，在下一次startStreaming时清除
    // activeToolCalls.value.clear()

    return {
      message: finalMessage,
      toolCalls: finalToolCalls,
    }
  }

  /**
   * 取消流式响应
   */
  const cancelStreaming = (): void => {
    if (currentAbortController.value) {
      currentAbortController.value.abort()
      currentAbortController.value.aborted = true
    }

    // 重置状态
    streamingMessage.value = ''
    isLoading.value = 'idle'
    currentRequestId.value = null
    currentAbortController.value = null
    activeToolCalls.value.clear()
  }

  /**
   * 设置错误状态
   */
  const setStreamingError = (errorMessage: string): void => {
    error.value = errorMessage
    isLoading.value = 'error'
    streamingMessage.value = ''
    currentRequestId.value = null
    currentAbortController.value = null
  }

  /**
   * 添加工具调用
   */
  const addToolCall = (toolCall: ToolCall): void => {
    activeToolCalls.value.set(toolCall.id, toolCall)
  }

  /**
   * 更新工具调用
   */
  const updateToolCall = (toolCallId: string, updates: Partial<ToolCall>): void => {
    const toolCall = activeToolCalls.value.get(toolCallId)
    if (toolCall) {
      Object.assign(toolCall, updates)
    }
  }

  /**
   * 移除工具调用
   */
  const removeToolCall = (toolCallId: string): void => {
    activeToolCalls.value.delete(toolCallId)
  }

  /**
   * 清空所有工具调用
   */
  const clearToolCalls = (): void => {
    activeToolCalls.value.clear()
  }

  /**
   * 获取工具调用
   */
  const getToolCall = (toolCallId: string): ToolCall | undefined => {
    return activeToolCalls.value.get(toolCallId)
  }

  /**
   * 检查是否有活跃的工具调用
   */
  const hasActiveToolCalls = computed(() => {
    return activeToolCalls.value.size > 0
  })

  /**
   * 获取正在进行的工具调用数量
   */
  const pendingToolCallsCount = computed(() => {
    return Array.from(activeToolCalls.value.values()).filter(
      (tc) => tc.status === 'pending' || tc.status === 'running'
    ).length
  })

  /**
   * 重置所有状态
   */
  const reset = (): void => {
    streamingMessage.value = ''
    isLoading.value = 'idle'
    error.value = null
    currentRequestId.value = null
    currentAbortController.value = null
    activeToolCalls.value.clear()
  }

  return {
    // State
    streamingMessage,
    isLoading,
    activeToolCalls,
    error,
    currentRequestId,
    currentAbortController,

    // Getters
    isStreaming,
    hasActiveStreaming,
    canAbort,
    activeToolCallsList,
    hasActiveToolCalls,
    pendingToolCallsCount,

    // Actions
    startStreaming,
    updateStreamingMessage,
    finishStreaming,
    cancelStreaming,
    setStreamingError,
    addToolCall,
    updateToolCall,
    removeToolCall,
    clearToolCalls,
    getToolCall,
    reset,
  }
})
