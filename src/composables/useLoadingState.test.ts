/**
 * useLoadingState Composable 测试
 * @vitest-environment jsdom
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'
import { useLoadingState } from './useLoadingState'

describe('useLoadingState', () => {
  let loadingState: ReturnType<typeof useLoadingState>

  beforeEach(() => {
    loadingState = useLoadingState('test-scope')
  })

  describe('初始状态', () => {
    it('应该处于空闲状态', () => {
      expect(loadingState.isIdle.value).toBe(true)
      expect(loadingState.isLoading.value).toBe(false)
      expect(loadingState.isSuccess.value).toBe(false)
      expect(loadingState.isError.value).toBe(false)
    })

    it('进度应该为0', () => {
      expect(loadingState.progress.value).toBe(0)
    })

    it('不应该有错误', () => {
      expect(loadingState.currentError.value).toBeUndefined()
    })

    it('活动任务数应该为0', () => {
      expect(loadingState.activeTaskCount.value).toBe(0)
    })
  })

  describe('startLoading', () => {
    it('应该开始加载任务', () => {
      loadingState.startLoading('task-1', '正在加载...')

      expect(loadingState.isLoading.value).toBe(true)
      expect(loadingState.isIdle.value).toBe(false)
      expect(loadingState.activeTaskCount.value).toBe(1)
      expect(loadingState.currentMessage.value).toBe('正在加载...')
    })

    it('应该支持多个并发任务', () => {
      loadingState.startLoading('task-1', '任务1')
      loadingState.startLoading('task-2', '任务2')

      expect(loadingState.activeTaskCount.value).toBe(2)
      expect(loadingState.isLoading.value).toBe(true)
    })
  })

  describe('updateProgress', () => {
    it('应该更新任务进度', () => {
      loadingState.startLoading('task-1')
      loadingState.updateProgress('task-1', 50)

      expect(loadingState.progress.value).toBe(50)
    })

    it('应该支持多个任务的平均进度', () => {
      loadingState.startLoading('task-1')
      loadingState.startLoading('task-2')

      loadingState.updateProgress('task-1', 20)
      loadingState.updateProgress('task-2', 60)

      expect(loadingState.progress.value).toBe(40) // (20 + 60) / 2
    })

    it('应该限制进度在0-100之间', () => {
      loadingState.startLoading('task-1')

      loadingState.updateProgress('task-1', -10)
      expect(loadingState.progress.value).toBe(0)

      loadingState.updateProgress('task-1', 150)
      expect(loadingState.progress.value).toBe(100)
    })

    it('应该允许更新消息', () => {
      loadingState.startLoading('task-1')
      loadingState.updateProgress('task-1', 50, '处理中...')

      expect(loadingState.currentMessage.value).toBe('处理中...')
    })
  })

  describe('setSuccess', () => {
    it('应该标记任务为成功', async () => {
      loadingState.startLoading('task-1', '加载中')
      loadingState.setSuccess('task-1', '完成')

      await nextTick()  // 等待响应式更新
      expect(loadingState.isSuccess.value).toBe(true)
      expect(loadingState.currentMessage.value).toBe('完成')
    })

    it('应该在2秒后删除成功任务', () => {
      vi.useFakeTimers()

      loadingState.startLoading('task-1')
      loadingState.setSuccess('task-1')

      expect(loadingState.tasks.value.has('task-1')).toBe(true)

      vi.advanceTimersByTime(2000)

      expect(loadingState.tasks.value.has('task-1')).toBe(false)

      vi.useRealTimers()
    })
  })

  describe('setError', () => {
    it('应该标记任务为失败', async () => {
      loadingState.startLoading('task-1')
      const error = new Error('加载失败')

      loadingState.setError('task-1', error, '错误消息')

      await nextTick()  // 等待响应式更新
      expect(loadingState.isError.value).toBe(true)
      expect(loadingState.currentError.value).toBe(error)
      expect(loadingState.currentMessage.value).toBe('错误消息')
    })

    it('应该支持字符串错误', () => {
      loadingState.startLoading('task-1')

      loadingState.setError('task-1', '出错了')

      expect(loadingState.isError.value).toBe(true)
      expect(loadingState.currentError.value).toBeInstanceOf(Error)
      expect(loadingState.currentError.value?.message).toBe('出错了')
    })

    it('多个任务中一个错误应该显示错误状态', () => {
      loadingState.startLoading('task-1')
      loadingState.startLoading('task-2')

      loadingState.setError('task-1', new Error('错误'))

      expect(loadingState.isError.value).toBe(true)
    })
  })

  describe('cancelTask', () => {
    it('应该取消指定任务', () => {
      loadingState.startLoading('task-1')
      loadingState.startLoading('task-2')

      loadingState.cancelTask('task-1')

      expect(loadingState.tasks.value.has('task-1')).toBe(false)
      expect(loadingState.tasks.value.has('task-2')).toBe(true)
      expect(loadingState.activeTaskCount.value).toBe(1)
    })

    it('取消所有任务后应该变为空闲状态', () => {
      loadingState.startLoading('task-1')

      loadingState.cancelTask('task-1')

      expect(loadingState.isIdle.value).toBe(true)
    })
  })

  describe('clearAllTasks', () => {
    it('应该清除所有任务', () => {
      loadingState.startLoading('task-1')
      loadingState.startLoading('task-2')
      loadingState.setError('task-1', new Error('错误'))

      loadingState.clearAllTasks()

      expect(loadingState.tasks.value.size).toBe(0)
      expect(loadingState.activeTaskCount.value).toBe(0)
      expect(loadingState.isIdle.value).toBe(true)
    })
  })

  describe('reset', () => {
    it('应该重置所有状态', () => {
      loadingState.startLoading('task-1')
      loadingState.updateProgress('task-1', 50)

      loadingState.reset()

      expect(loadingState.currentState.value).toBe('idle')
      expect(loadingState.tasks.value.size).toBe(0)
      expect(loadingState.progress.value).toBe(0)
    })
  })

  describe('withLoading', () => {
    it('应该自动管理异步操作的加载状态', async () => {
      const operation = vi.fn().mockResolvedValue('result')

      const result = await loadingState.withLoading('task-1', operation, {
        successMessage: '成功',
      })

      expect(loadingState.isLoading.value).toBe(false)
      expect(loadingState.isSuccess.value).toBe(true)
      expect(result).toBe('result')
      expect(operation).toHaveBeenCalledTimes(1)
    })

    it('应该在操作失败时捕获错误', async () => {
      const error = new Error('操作失败')
      const operation = vi.fn().mockRejectedValue(error)

      await expect(
        loadingState.withLoading('task-1', operation, {
          errorMessage: '失败',
        })
      ).rejects.toThrow(error)

      expect(loadingState.isError.value).toBe(true)
      expect(loadingState.currentError.value).toBe(error)
    })

    it('应该显示成功消息', async () => {
      const operation = vi.fn().mockResolvedValue('result')

      await loadingState.withLoading('task-1', operation, {
        successMessage: '操作成功',
      })

      await nextTick()  // 等待响应式更新
      expect(loadingState.currentMessage.value).toBe('操作成功')
    })

    it('应该显示错误消息', async () => {
      const error = new Error('失败')
      const operation = vi.fn().mockRejectedValue(error)

      await expect(
        loadingState.withLoading('task-1', operation, {
          errorMessage: '操作失败',
        })
      ).rejects.toThrow()

      await nextTick()  // 等待响应式更新
      expect(loadingState.currentMessage.value).toBe('操作失败')
    })
  })

  describe('状态优先级', () => {
    it('错误状态应该优先于加载状态', () => {
      loadingState.startLoading('task-1')
      loadingState.setError('task-1', new Error('错误'))

      expect(loadingState.currentState.value).toBe('error')
    })

    it('加载状态应该优先于成功状态', () => {
      loadingState.setSuccess('task-1') // 无任务，所以是空闲
      loadingState.startLoading('task-2')

      expect(loadingState.currentState.value).toBe('loading')
    })
  })
})
