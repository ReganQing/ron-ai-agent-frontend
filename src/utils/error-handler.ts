/**
 * 统一错误处理系统
 * 提供一致的错误类型、处理和用户反馈
 */

import type { ChatError } from '@/types/chat'

/**
 * 错误严重程度
 */
export type ErrorSeverity = 'low' | 'medium' | 'high'

/**
 * 应用程序错误类
 * 统一的错误类型，包含上下文信息
 */
export class AppError extends Error {
  constructor(
    message: string,
    public code: string,
    public severity: ErrorSeverity = 'medium',
    public context?: Record<string, any>
  ) {
    super(message)
    this.name = 'AppError'

    // 维护正确的堆栈跟踪（仅在 V8 引擎中）
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, AppError)
    }
  }

  /**
   * 判断是否为 ChatError
   */
  isChatError(): boolean {
    return this.code.startsWith('CHAT_') || this.code.startsWith('NETWORK_') || this.code.startsWith('TIMEOUT_')
  }

  /**
   * 获取用户友好的错误消息
   */
  getUserMessage(): string {
    // 根据严重程度和错误代码生成用户友好的消息
    const userMessages: Record<string, string> = {
      NETWORK_ERROR: '网络连接失败，请检查您的网络设置',
      TIMEOUT: '请求超时，请稍后重试',
      RATE_LIMITED: '请求过于频繁，请稍后再试',
      CONNECTION_FAILED: '连接服务器失败，请稍后重试',
      QUOTA_EXCEEDED: '存储空间不足，部分数据可能已清理',
    }

    return userMessages[this.code] || this.message
  }

  /**
   * 转换为普通对象（用于日志记录）
   */
  toJSON(): Record<string, any> {
    return {
      name: this.name,
      message: this.message,
      code: this.code,
      severity: this.severity,
      context: this.context,
      stack: this.stack,
    }
  }
}

/**
 * 错误处理器
 * 统一的错误处理和用户通知
 */
export const errorHandler = {
  /**
   * 处理错误并返回 AppError
   */
  handle(error: unknown): AppError {
    // 已经是 AppError，直接返回
    if (error instanceof AppError) {
      return error
    }

    // 是 ChatError，转换为 AppError
    if (error instanceof Error && error.constructor.name === 'ChatError') {
      const chatError = error as any
      return new AppError(
        chatError.message,
        chatError.code || 'UNKNOWN_ERROR',
        'medium',
        {
          statusCode: chatError.statusCode,
          metadata: chatError.metadata,
        }
      )
    }

    // 是普通 Error
    if (error instanceof Error) {
      return new AppError(
        error.message,
        'UNKNOWN_ERROR',
        'low',
        { originalError: error.name, stack: error.stack }
      )
    }

    // 其他类型（字符串、数字等）
    return new AppError(
      String(error),
      'UNKNOWN_ERROR',
      'low',
      { originalValue: error }
    )
  },

  /**
   * 记录错误到控制台
   */
  log(error: AppError | unknown): void {
    const appError = error instanceof AppError ? error : this.handle(error)

    // 根据严重程度选择日志级别
    if (appError.severity === 'high') {
      console.error('[AppError]', appError.toJSON())
    } else {
      console.warn('[AppError]', appError.toJSON())
    }
  },

  /**
   * 显示错误通知给用户
   * 需要集成 UI Store
   */
  notify(error: AppError | unknown, duration: number = 5000): void {
    const appError = error instanceof AppError ? error : this.handle(error)

    // 这里可以集成 UI Store 的通知系统
    // 示例：
    // import { useUIStore } from '@/stores/ui-store'
    // const uiStore = useUIStore()
    // uiStore.showError(appError.getUserMessage(), appError.context?.details, duration)

    console.log('[User Notification]', appError.getUserMessage())
  },

  /**
   * 处理并记录错误（完整流程）
   */
  process(error: unknown, notifyUser: boolean = true): AppError {
    const appError = this.handle(error)
    this.log(appError)

    if (notifyUser) {
      this.notify(appError)
    }

    return appError
  },

  /**
   * 判断错误是否需要重试
   */
  shouldRetry(error: AppError | unknown): boolean {
    const appError = error instanceof AppError ? error : this.handle(error)

    // 网络错误、超时错误、限流错误可以重试
    const retryableCodes = ['NETWORK_ERROR', 'TIMEOUT', 'RATE_LIMITED', 'CONNECTION_FAILED']
    return retryableCodes.includes(appError.code)
  },

  /**
   * 判断错误是否严重（需要用户立即关注）
   */
  isCritical(error: AppError | unknown): boolean {
    const appError = error instanceof AppError ? error : this.handle(error)
    return appError.severity === 'high'
  },
}

/**
 * 创建错误辅助函数
 */
export const createError = {
  /**
   * 创建网络错误
   */
  network(message: string, context?: Record<string, any>): AppError {
    return new AppError(message, 'NETWORK_ERROR', 'high', context)
  },

  /**
   * 创建超时错误
   */
  timeout(message: string, context?: Record<string, any>): AppError {
    return new AppError(message, 'TIMEOUT', 'medium', context)
  },

  /**
   * 创建限流错误
   */
  rateLimited(message: string, context?: Record<string, any>): AppError {
    return new AppError(message, 'RATE_LIMITED', 'medium', context)
  },

  /**
   * 创建验证错误
   */
  validation(message: string, context?: Record<string, any>): AppError {
    return new AppError(message, 'VALIDATION_ERROR', 'low', context)
  },

  /**
   * 创建配置错误
   */
  config(message: string, context?: Record<string, any>): AppError {
    return new AppError(message, 'CONFIG_ERROR', 'high', context)
  },
}

/**
 * 错误边界装饰器（用于 Vue 组件）
 */
export function withErrorHandling<T extends (...args: any[]) => any>(
  fn: T,
  onError?: (error: AppError) => void
): T {
  return ((...args: any[]) => {
    try {
      const result = fn(...args)

      // 如果返回 Promise，处理 Promise 的错误
      if (result instanceof Promise) {
        return result.catch((error) => {
          const appError = errorHandler.handle(error)
          errorHandler.log(appError)
          onError?.(appError)
          throw appError
        })
      }

      return result
    } catch (error) {
      const appError = errorHandler.handle(error)
      errorHandler.log(appError)
      onError?.(appError)
      throw appError
    }
  }) as T
}
