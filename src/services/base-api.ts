import axios from 'axios'
import type { AxiosInstance, AxiosResponse, AxiosError } from 'axios'
import type { ApiResponse, ApiError, RequestConfig } from '@/types'
import { API_ENDPOINTS, PERFORMANCE, DEFAULTS } from '@/utils/constants'
import { globalRequestManager } from '@/utils/request-manager'

export class BaseApiService {
  protected client: AxiosInstance
  private baseURL: string

  constructor(baseURL: string = API_ENDPOINTS.BASE_URL) {
    this.baseURL = baseURL
    this.client = axios.create({
      baseURL,
      timeout: PERFORMANCE.TIMEOUT_DURATION,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
    })

    this.setupInterceptors()
  }

  private setupInterceptors(): void {
    // Request interceptor
    this.client.interceptors.request.use(
      (config) => {
        // 只对特定类型的请求添加时间戳，避免影响去重
        if (config.method === 'get' && !config.params?._enableDeduplication) {
          config.params = {
            ...config.params,
            _t: Date.now()
          }
        }

        // 只对明确标记的POST请求添加防重复时间戳
        if (config.method === 'post' && config.params?._enableAntiCache) {
          if (!config.params) {
            config.params = {}
          }
          config.params._req_timestamp = Date.now()
          config.params._req_id = Math.random().toString(36).substr(2, 9)
        }

        return config
      },
      (error) => {
        return Promise.reject(this.handleError(error))
      }
    )

    // Response interceptor
    this.client.interceptors.response.use(
      (response: AxiosResponse) => {
        return response
      },
      (error: AxiosError) => {
        return Promise.reject(this.handleError(error))
      }
    )
  }

  protected handleError(error: AxiosError): ApiError {
    const apiError: ApiError = new Error(error.message) as ApiError
    apiError.code = 'UNKNOWN_ERROR'

    if (error.response) {
      // Server responded with error status
      apiError.status = error.response.status
      apiError.code = `HTTP_${error.response.status}`
      apiError.details = error.response.data

      switch (error.response.status) {
        case 400:
          apiError.message = 'Bad request. Please check your input parameters.'
          break
        case 401:
          apiError.message = 'Unauthorized. Please check your credentials.'
          break
        case 403:
          apiError.message = 'Access forbidden. You do not have permission to perform this action.'
          break
        case 404:
          apiError.message = 'The requested resource was not found.'
          break
        case 408:
          apiError.message = 'Request timeout. Please try again.'
          break
        case 429:
          apiError.message = 'Too many requests. Please wait and try again later.'
          break
        case 500:
          apiError.message = 'Internal server error. Please try again later.'
          break
        case 502:
          apiError.message = 'Service temporarily unavailable. Please try again later.'
          break
        case 503:
          apiError.message = 'Service unavailable. Please try again later.'
          break
        default:
          apiError.message = `Server error: ${error.response.status}`
      }
    } else if (error.request) {
      // Network error
      apiError.code = 'NETWORK_ERROR'
      apiError.message = 'Network error. Please check your internet connection.'
    } else {
      // Request configuration error
      apiError.code = 'REQUEST_ERROR'
      apiError.message = 'Request configuration error.'
    }

    return apiError
  }

  protected async request<T>(
    config: RequestConfig
  ): Promise<ApiResponse<T>> {
    const requestKey = this.generateRequestKey(config)

    try {
      // 使用全局请求管理器执行请求
      const result = await globalRequestManager.enhancedFetch<T>(
        `${this.baseURL}${config.url}`,
        {
          method: config.method || 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            ...(config.headers || {})
          },
          body: config.data,
          requestKey,
          enableDeduplication: !config.params?._preventDeduplication,
          deduplicationTime: config.deduplicationTime || 1000
        }
      )

      return result
    } catch (error) {
      const apiError = error as ApiError
      return {
        success: false,
        error: {
          code: apiError.code,
          message: apiError.message,
          details: apiError.details
        }
      }
    }
  }

  protected async get<T>(
    url: string,
    params?: Record<string, any>,
    config?: RequestConfig
  ): Promise<ApiResponse<T>> {
    return this.request<T>({
      method: 'get',
      url,
      params,
      ...config
    })
  }

  protected async post<T>(
    url: string,
    data?: any,
    config?: RequestConfig
  ): Promise<ApiResponse<T>> {
    return this.request<T>({
      method: 'post',
      url,
      data,
      ...config
    })
  }

  protected async put<T>(
    url: string,
    data?: any,
    config?: RequestConfig
  ): Promise<ApiResponse<T>> {
    return this.request<T>({
      method: 'put',
      url,
      data,
      ...config
    })
  }

  protected async delete<T>(
    url: string,
    config?: RequestConfig
  ): Promise<ApiResponse<T>> {
    return this.request<T>({
      method: 'delete',
      url,
      ...config
    })
  }

  // Health check method
  public async healthCheck(): Promise<ApiResponse<string>> {
    return this.get<string>(API_ENDPOINTS.HEALTH)
  }

  // Utility method to handle retries
  protected async withRetry<T>(
    operation: () => Promise<ApiResponse<T>>,
    maxRetries: number = PERFORMANCE.MAX_RETRY_ATTEMPTS,
    delay: number = DEFAULTS.RETRY_DELAY
  ): Promise<ApiResponse<T>> {
    let lastError: ApiError | null = null

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const result = await operation()
        if (result.success) {
          return result
        }
        lastError = new Error(result.error?.message || 'Operation failed') as ApiError
      } catch (error) {
        lastError = error as ApiError
      }

      // Don't delay on the last attempt
      if (attempt < maxRetries) {
        await this.delay(delay * Math.pow(2, attempt)) // Exponential backoff
      }
    }

    return {
      success: false,
      error: {
        code: lastError?.code || 'MAX_RETRIES_EXCEEDED',
        message: lastError?.message || 'Operation failed after maximum retries'
      }
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }

  /**
   * 生成请求的唯一键
   * 排除时间戳和随机ID，确保去重机制正常工作
   */
  private generateRequestKey(config: RequestConfig): string {
    const method = config.method || 'GET'
    const url = config.url || ''

    // 过滤掉影响去重的参数
    const cleanParams = config.params ?
      Object.fromEntries(
        Object.entries(config.params)
          .filter(([key, value]) =>
            !key.startsWith('_t') &&
            !key.startsWith('_req_') &&
            key !== '_preventDeduplication' &&
            key !== '_enableAntiCache'
          )
          .sort(([a], [b]) => a.localeCompare(b))
      ) : {}

    const paramStr = Object.keys(cleanParams).length > 0 ? JSON.stringify(cleanParams) : ''
    const dataStr = config.data && method !== 'GET' ? JSON.stringify(config.data) : ''
    return `${method}:${url}:${paramStr}:${dataStr}`
  }

  // Create EventSource for SSE with error handling and deduplication
  protected createEventSource(
    url: string,
    params?: Record<string, any>,
    options?: {
      enableDeduplication?: boolean
      eventSourceKey?: string
    }
  ): EventSource {
    let fullUrl = `${this.baseURL}${url}`

    if (params) {
      // Properly encode parameters for URL
      const searchParams = new URLSearchParams()
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          searchParams.append(key, String(value))
        }
      })
      const paramString = searchParams.toString()
      if (paramString) {
        fullUrl += `?${paramString}`
      }
    }

    // 使用全局请求管理器创建增强的EventSource
    const { eventSource } = globalRequestManager.createEnhancedEventSource(
      fullUrl,
      undefined,
      {
        eventSourceKey: options?.eventSourceKey || `sse:${url}`,
        enableDeduplication: options?.enableDeduplication !== false,
        onClose: () => {
          console.log(`EventSource connection closed: ${fullUrl}`)
        },
        onError: (error) => {
          console.error(`EventSource connection error: ${fullUrl}`, error)
        }
      }
    )

    console.log(`Creating enhanced EventSource for URL: ${fullUrl}`)
    return eventSource
  }

  // Cleanup method
  public destroy(): void {
    // Cancel any pending requests using global manager
    globalRequestManager.cancelAllRequests()
    this.client.defaults.timeout = 1
  }

  /**
   * 取消指定请求
   */
  public cancelRequest(config: RequestConfig): boolean {
    const requestKey = this.generateRequestKey(config)
    return globalRequestManager.cancelRequest(requestKey)
  }

  /**
   * 获取请求统计信息
   */
  public getRequestStats(): any {
    return globalRequestManager.getStats()
  }
}