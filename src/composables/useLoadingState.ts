/**
 * 统一的加载状态管理 Composable
 * 提供全局和局部的加载状态管理，支持多场景的加载状态展示
 */

import { ref, computed, watch } from 'vue'

/**
 * 加载状态类型
 */
export type LoadingState = 'idle' | 'loading' | 'success' | 'error'

/**
 * 加载任务信息
 */
export interface LoadingTask {
  id: string
  state: LoadingState
  message?: string
  progress?: number
  error?: Error
  timestamp: number
}

/**
 * useLoadingState Composable
 * @param scope - 作用域名称（可选，用于区分不同模块的加载状态）
 */
export function useLoadingState(scope?: string) {
  // 当前加载状态
  const currentState = ref<LoadingState>('idle')

  // 加载任务列表
  const tasks = ref<Map<string, LoadingTask>>(new Map())

  // 当前活动任务数
  const activeTaskCount = computed(() => {
    return Array.from(tasks.value.values()).filter(
      task => task.state === 'loading'
    ).length
  })

  // 是否正在加载
  const isLoading = computed(() => currentState.value === 'loading')

  // 是否空闲
  const isIdle = computed(() => currentState.value === 'idle')

  // 是否成功
  const isSuccess = computed(() => currentState.value === 'success')

  // 是否错误
  const isError = computed(() => currentState.value === 'error')

  // 加载进度（0-100）
  const progress = computed(() => {
    const loadingTasks = Array.from(tasks.value.values()).filter(
      task => task.state === 'loading'
    )

    if (loadingTasks.length === 0) return 0

    const totalProgress = loadingTasks.reduce((sum, task) => {
      return sum + (task.progress || 0)
    }, 0)

    return Math.round(totalProgress / loadingTasks.length)
  })

  // 当前错误
  const currentError = computed(() => {
    const errorTasks = Array.from(tasks.value.values()).filter(
      task => task.state === 'error'
    )
    return errorTasks.length > 0 ? errorTasks[0].error : undefined
  })

  // 当前加载消息
  const currentMessage = computed(() => {
    // Get messages from the current state tasks (loading, success, or error)
    const currentTasks = Array.from(tasks.value.values()).filter(
      task => task.state === currentState.value && task.message
    )
    return currentTasks.length > 0 ? currentTasks[0].message : undefined
  })

  /**
   * 开始加载任务
   */
  const startLoading = (taskId: string, message?: string): void => {
    const task: LoadingTask = {
      id: taskId,
      state: 'loading',
      message,
      timestamp: Date.now(),
    }

    tasks.value.set(taskId, task)
    updateCurrentState()
  }

  /**
   * 更新加载进度
   */
  const updateProgress = (taskId: string, progress: number, message?: string): void => {
    const task = tasks.value.get(taskId)
    if (task && task.state === 'loading') {
      task.progress = Math.max(0, Math.min(100, progress))
      if (message) {
        task.message = message
      }
    }
  }

  /**
   * 标记任务成功
   */
  const setSuccess = (taskId: string, message?: string): void => {
    const task = tasks.value.get(taskId)
    if (task) {
      task.state = 'success'
      if (message) {
        task.message = message
      }
    }

    // 延迟删除成功的任务
    setTimeout(() => {
      tasks.value.delete(taskId)
      updateCurrentState()
    }, 2000)

    updateCurrentState()
  }

  /**
   * 标记任务失败
   */
  const setError = (taskId: string, error: Error | string, message?: string): void => {
    const task = tasks.value.get(taskId)
    if (task) {
      task.state = 'error'
      task.error = typeof error === 'string' ? new Error(error) : error
      if (message) {
        task.message = message
      }
    }

    updateCurrentState()
  }

  /**
   * 取消任务
   */
  const cancelTask = (taskId: string): void => {
    tasks.value.delete(taskId)
    updateCurrentState()
  }

  /**
   * 清除所有任务
   */
  const clearAllTasks = (): void => {
    tasks.value.clear()
    updateCurrentState()
  }

  /**
   * 重置状态
   */
  const reset = (): void => {
    currentState.value = 'idle'
    tasks.value.clear()
  }

  /**
   * 更新当前状态
   */
  const updateCurrentState = (): void => {
    const taskStates = Array.from(tasks.value.values()).map(task => task.state)

    if (taskStates.includes('error')) {
      currentState.value = 'error'
    } else if (taskStates.includes('loading')) {
      currentState.value = 'loading'
    } else if (taskStates.includes('success')) {
      currentState.value = 'success'
    } else {
      currentState.value = 'idle'
    }
  }

  /**
   * 包装异步操作，自动管理加载状态
   */
  const withLoading = async <T>(
    taskId: string,
    operation: () => Promise<T>,
    options?: {
      successMessage?: string
      errorMessage?: string
    }
  ): Promise<T> => {
    startLoading(taskId)

    try {
      const result = await operation()
      setSuccess(taskId, options?.successMessage)
      return result
    } catch (error) {
      setError(taskId, error as Error, options?.errorMessage)
      throw error
    }
  }

  return {
    // State
    currentState,
    tasks,
    activeTaskCount,

    // Computed
    isLoading,
    isIdle,
    isSuccess,
    isError,
    progress,
    currentError,
    currentMessage,

    // Methods
    startLoading,
    updateProgress,
    setSuccess,
    setError,
    cancelTask,
    clearAllTasks,
    reset,
    withLoading,
  }
}

/**
 * 全局加载状态实例
 */
let globalLoadingState: ReturnType<typeof useLoadingState> | null = null

/**
 * 获取全局加载状态
 */
export function useGlobalLoadingState() {
  if (!globalLoadingState) {
    globalLoadingState = useLoadingState('global')
  }
  return globalLoadingState
}
