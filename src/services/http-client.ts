/**
 * 统一的HTTP客户端封装
 * 提供简洁的HTTP请求接口，支持拦截器、超时、重试等功能
 */

import axios, { type AxiosInstance, type AxiosRequestConfig, type AxiosResponse, type AxiosError } from 'axios'
import { ChatError, ChatErrorCode } from '@/types/chat'

/**
 * HttpClient配置
 */
export interface HttpClientConfig {
  /** 基础URL */
  baseURL: string

  /** 请求超时时间（毫秒） */
  timeout?: number

  /** 最大重试次数 */
  maxRetries?: number

  /** 重试基础延迟（毫秒） */
  retryDelay?: number

  /** 自定义请求头 */
  headers?: Record<string, string>

  /** 请求拦截器 */
  requestInterceptor?: (config: AxiosRequestConfig) => AxiosRequestConfig | Promise<AxiosRequestConfig>

  /** 响应拦截器 */
  responseInterceptor?: (response: AxiosResponse) => AxiosResponse | Promise<AxiosResponse>

  /** 错误拦截器 */
  errorInterceptor?: (error: AxiosError) => any
}

/**
 * HTTP请求选项
 */
export interface RequestOptions extends AxiosRequestConfig {
  /** 跳过重试 */
  skipRetry?: boolean

  /** 自定义错误处理 */
  skipErrorHandling?: boolean
}

/**
 * HTTP响应包装
 */
export interface HttpResponse<T = any> {
  data: T
  status: number
  statusText: string
  headers: any
}

/**
 * HTTP客户端类
 */
export class HttpClient {
  private client: AxiosInstance
  private config: Required<Pick<HttpClientConfig, 'timeout' | 'maxRetries' | 'retryDelay'>>

  constructor(config: HttpClientConfig) {
    this.config = {
      timeout: config.timeout || 30000,
      maxRetries: config.maxRetries || 3,
      retryDelay: config.retryDelay || 1000,
    }

    this.client = axios.create({
      baseURL: config.baseURL,
      timeout: this.config.timeout,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        ...config.headers,
      },
    })

    this.setupInterceptors(config)
  }

  /**
   * 设置拦截器
   */
  private setupInterceptors(config: HttpClientConfig): void {
    // 请求拦截器
    this.client.interceptors.request.use(
      async (axiosConfig) => {
        let finalConfig = axiosConfig

        // 应用自定义请求拦截器
        if (config.requestInterceptor) {
          finalConfig = await config.requestInterceptor(axiosConfig)
        }

        // 添加防缓存时间戳（GET请求）
        if (finalConfig.method === 'get' && !finalConfig.params?._skipCache) {
          finalConfig.params = {
            ...finalConfig.params,
            _t: Date.now(),
          }
        }

        return finalConfig
      },
      (error) => {
        return Promise.reject(this.createError(error.message, ChatErrorCode.NETWORK_ERROR))
      }
    )

    // 响应拦截器
    this.client.interceptors.response.use(
      async (response) => {
        let finalResponse = response

        // 应用自定义响应拦截器
        if (config.responseInterceptor) {
          finalResponse = await config.responseInterceptor(response)
        }

        return finalResponse
      },
      async (error: AxiosError) => {
        // 应用自定义错误拦截器
        if (config.errorInterceptor) {
          const result = config.errorInterceptor(error)
          if (result) return result
        }

        return Promise.reject(this.handleAxiosError(error))
      }
    )
  }

  /**
   * 处理Axios错误
   */
  private handleAxiosError(error: AxiosError): ChatError {
    if (error.response) {
      // 服务器响应错误
      const status = error.response.status
      const errorCode = this.getErrorCodeFromStatus(status)
      const message = this.getErrorMessageFromStatus(status)

      return this.createError(message, errorCode, status, {
        details: error.response.data,
      })
    } else if (error.request) {
      // 网络错误
      return this.createError(
        '网络错误，请检查您的网络连接',
        ChatErrorCode.NETWORK_ERROR,
        undefined,
        { originalError: error.message }
      )
    } else {
      // 请求配置错误
      return this.createError(
        '请求配置错误',
        ChatErrorCode.INVALID_PARAMS,
        undefined,
        { originalError: error.message }
      )
    }
  }

  /**
   * 从HTTP状态码获取错误代码
   */
  private getErrorCodeFromStatus(status: number): ChatErrorCode {
    const errorMap: Record<number, ChatErrorCode> = {
      400: ChatErrorCode.INVALID_PARAMS,
      401: ChatErrorCode.INVALID_PARAMS,
      403: ChatErrorCode.INVALID_PARAMS,
      404: ChatErrorCode.NETWORK_ERROR,
      408: ChatErrorCode.TIMEOUT,
      429: ChatErrorCode.RATE_LIMITED,
      500: ChatErrorCode.SERVER_ERROR,
      502: ChatErrorCode.SERVER_ERROR,
      503: ChatErrorCode.SERVER_ERROR,
      504: ChatErrorCode.TIMEOUT,
    }

    return errorMap[status] || ChatErrorCode.UNKNOWN_ERROR
  }

  /**
   * 从HTTP状态码获取错误消息
   */
  private getErrorMessageFromStatus(status: number): string {
    const messageMap: Record<number, string> = {
      400: '请求参数错误，请检查您的输入',
      401: '未授权，请检查您的凭证',
      403: '访问被拒绝，您没有权限执行此操作',
      404: '请求的资源不存在',
      408: '请求超时，请稍后重试',
      429: '请求过于频繁，请稍后再试',
      500: '服务器内部错误，请稍后重试',
      502: '服务暂时不可用，请稍后重试',
      503: '服务不可用，请稍后重试',
      504: '网关超时，请稍后重试',
    }

    return messageMap[status] || `服务器错误: ${status}`
  }

  /**
   * 创建统一的错误对象
   */
  private createError(
    message: string,
    code: ChatErrorCode,
    statusCode?: number,
    metadata?: Record<string, any>
  ): ChatError {
    return new ChatError(message, code, statusCode, metadata)
  }

  /**
   * 执行HTTP请求（带重试）
   */
  private async request<T = any>(
    config: RequestOptions
  ): Promise<HttpResponse<T>> {
    const { skipRetry = false, ...axiosConfig } = config

    try {
      const response = await this.client.request<T>(axiosConfig)
      return {
        data: response.data,
        status: response.status,
        statusText: response.statusText,
        headers: response.headers,
      }
    } catch (error) {
      const chatError = error as ChatError

      // 判断是否需要重试
      if (
        !skipRetry &&
        this.shouldRetry(chatError) &&
        (axiosConfig as any).__retryCount < this.config.maxRetries
      ) {
        return this.retryRequest<T>(axiosConfig)
      }

      throw chatError
    }
  }

  /**
   * 判断是否应该重试
   */
  private shouldRetry(error: ChatError): boolean {
    const retryableCodes: ChatErrorCode[] = [
      ChatErrorCode.NETWORK_ERROR,
      ChatErrorCode.TIMEOUT,
      ChatErrorCode.SERVER_ERROR,
    ]

    return retryableCodes.includes(error.code)
  }

  /**
   * 重试请求（指数退避）
   */
  private async retryRequest<T = any>(
    config: AxiosRequestConfig
  ): Promise<HttpResponse<T>> {
    const retryCount = (config as any).__retryCount || 0
    const delay = this.config.retryDelay * Math.pow(2, retryCount)

    await this.sleep(delay)

    const newConfig = {
      ...config,
      __retryCount: retryCount + 1,
    }

    return this.request<T>(newConfig as RequestOptions)
  }

  /**
   * 延迟函数
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms))
  }

  /**
   * GET请求
   */
  async get<T = any>(url: string, options?: RequestOptions): Promise<HttpResponse<T>> {
    return this.request<T>({
      method: 'GET',
      url,
      ...options,
    })
  }

  /**
   * POST请求
   */
  async post<T = any>(
    url: string,
    data?: any,
    options?: RequestOptions
  ): Promise<HttpResponse<T>> {
    return this.request<T>({
      method: 'POST',
      url,
      data,
      ...options,
    })
  }

  /**
   * PUT请求
   */
  async put<T = any>(
    url: string,
    data?: any,
    options?: RequestOptions
  ): Promise<HttpResponse<T>> {
    return this.request<T>({
      method: 'PUT',
      url,
      data,
      ...options,
    })
  }

  /**
   * DELETE请求
   */
  async delete<T = any>(url: string, options?: RequestOptions): Promise<HttpResponse<T>> {
    return this.request<T>({
      method: 'DELETE',
      url,
      ...options,
    })
  }

  /**
   * PATCH请求
   */
  async patch<T = any>(
    url: string,
    data?: any,
    options?: RequestOptions
  ): Promise<HttpResponse<T>> {
    return this.request<T>({
      method: 'PATCH',
      url,
      data,
      ...options,
    })
  }

  /**
   * 取消所有进行中的请求
   */
  cancelAllRequests(): void {
    // 这里可以实现取消令牌的逻辑
    // 目前先留空，后续可以在ChatClient中实现
  }

  /**
   * 获取底层Axios实例（用于高级用法）
   */
  getAxiosInstance(): AxiosInstance {
    return this.client
  }
}

/**
 * 创建默认的HTTP客户端实例
 */
export function createHttpClient(config: HttpClientConfig): HttpClient {
  return new HttpClient(config)
}
