/**
 * 请求队列管理的 Composable
 *
 * @description
 * 提供响应式的请求队列访问和管理功能
 * 支持添加请求、取消请求、监控状态
 *
 * @features
 * - 响应式队列状态监控
 * - 自动处理并发请求
 * - 支持取消请求
 * - 清理已完成的请求
 *
 * @example
 * ```typescript
 * import { useRequestQueue } from '@/composables'
 *
 * const {
 *   queueStatus,
 *   addRequest,
 * cancelRequest,
 * clearCompleted,
 *   getStatus,
 * } = useRequestQueue()
 *
 * // 添加请求
 * const requestId = addRequest({
 *   task: async () => await api.call(),
 *   priority: 'high'
 * })
 *
 * // 监控状态
 * console.log(queueStatus.value.running) // 当前运行的请求数
 * ```
 */

import { computed } from 'vue'
import { getRequestQueue } from '@/utils'
import type { RequestPriority } from '@/utils'

export const useRequestQueue = () => {
  const requestQueue = getRequestQueue()

  // 响应式队列状态
  const queueStatus = computed(() => requestQueue.getStatus())

  /**
   * 添加请求到队列
   */
  const addRequest = (
    task: () => Promise<any>,
    priority?: RequestPriority,
    metadata?: Record<string, any>
  ): string => {
    return requestQueue.add({
      task,
      priority,
      metadata,
    })
  }

  /**
   * 取消请求
   */
  const cancelRequest = (requestId: string): boolean => {
    return requestQueue.cancel(requestId)
  }

  /**
   * 清理已完成的请求
   */
  const clearCompleted = (): void => {
    requestQueue.cleanup()
  }

  /**
   * 清空队列
   */
  const clearQueue = (): void => {
    requestQueue.clear()
  }

  /**
   * 获取状态摘要
   */
  const getStatus = () => requestQueue.getStatus()

  /**
   * 获取运行中的请求数
   */
  const runningCount = computed(() => queueStatus.value.running)

  /**
   * 是否正在运行请求
   */
  const hasRunningRequests = computed(() => queueStatus.value.running > 0)

  /**
   * 是否有已完成的请求可以清理
   */
  const hasCompletedRequests = computed(() => {
    return queueStatus.value.completed > 0
  })

  return {
    queueStatus,
    addRequest,
    cancelRequest,
    clearCompleted,
    clearQueue,
    getStatus,
    runningCount,
    hasRunningRequests,
    hasCompletedRequests,
  }
}

/**
 * 默认导出
 */
export default useRequestQueue
