/**
 * 聊天系统专用类型定义
 * 仿照OpenAI SDK风格设计
 */

// 从 api.ts 导入基础类型，避免重复定义
import type { Conversation, ChatMessage, ToolCall } from './api'

// 重新导出以便从 @/types/chat 使用
export type { Conversation, ChatMessage, ToolCall }

/**
 * 支持的AI模型
 */
export type ChatModel = 'bookApp' | 'ronManus'

/**
 * 流式实现选项（仅对 bookApp 有效）
 */
export type StreamImplementation = 'emitter' | 'basic' | 'auto'

/**
 * 聊天请求参数（兼容OpenAI风格）
 */
export interface ChatParams {
  /** 用户消息内容 */
  message: string

  /** 会话ID（BookApp必需，RonManus可选-前端模拟） */
  conversationId?: string

  /** AI模型选择 */
  model: ChatModel

  /** 是否使用流式响应 */
  stream?: boolean

  /** 客户端ID（用于限流和会话追踪） */
  clientId?: string

  /** 请求ID（用于取消请求） */
  requestId?: string

  /** 额外的元数据 */
  metadata?: Record<string, any>

  /**
   * 流式实现选项（仅对 bookApp 有效）
   * - `emitter`: 使用增强流式接口 `/api/ai/book/chat/stream/emitter`（默认）
   * - `basic`: 使用基础流式接口 `/api/ai/book/chat/stream`
   * - `auto`: 自动选择接口（目前等同于 `emitter`）
   *
   * @default 'emitter'
   */
  streamImplementation?: StreamImplementation

  /**
   * 是否启用自动降级
   * - 当设为 `true` 时，如果首选流式接口失败，会自动尝试备用接口
   * - 例如：`emitter` 失败时降级到 `basic`
   * - 仅对 bookApp 模型生效
   *
   * @default true
   */
  enableFallback?: boolean
}

/**
 * 聊天响应（同步模式）
 */
export interface ChatResponse {
  /** 响应唯一标识 */
  id: string

  /** 消息内容 */
  content: string

  /** 使用的模型 */
  model: string

  /** 会话ID */
  conversationId: string

  /** Token使用情况 */
  usage?: TokenUsage

  /** 响应时间戳 */
  timestamp: number

  /** 额外的元数据 */
  metadata?: Record<string, any>
}

/**
 * Token使用统计
 */
export interface TokenUsage {
  /** 输入Token数 */
  promptTokens: number

  /** 输出Token数 */
  completionTokens: number

  /** 总Token数 */
  totalTokens: number
}

/**
 * 流式响应数据块（兼容OpenAI格式）
 */
export interface ChatChunk {
  /** 数据块ID */
  id: string

  /** 增量内容 */
  delta: string

  /** 累计完整内容 */
  content: string

  /** 使用的模型 */
  model: string

  /** 是否完成 */
  done: boolean

  /** 完成原因 */
  finishReason: 'stop' | 'length' | 'error' | null

  /** 会话ID */
  conversationId?: string

  /** 工具调用列表 */
  toolCalls?: ToolCall[]

  /** 额外的元数据 */
  metadata?: Record<string, any>
}

/**
 * SSE（Server-Sent Events）事件类型
 */
export type SSEEventType = 'message' | 'error' | 'done' | 'open'

/**
 * SSE事件数据
 */
export interface SSEEvent {
  /** 事件类型 */
  type: SSEEventType

  /** 事件数据 */
  data: string

  /** 原始EventSource实例 */
  source: EventSource
}

/**
 * SSE事件处理器集合
 */
export interface SSEHandlers {
  /** 接收到消息时调用 */
  onMessage?: (chunk: ChatChunk) => void

  /** 连接建立时调用 */
  onOpen?: () => void

  /** 连接完成时调用 */
  onDone?: () => void

  /** 发生错误时调用 */
  onError?: (error: ChatError) => void

  /** 连接关闭时调用 */
  onClose?: () => void
}

/**
 * 聊天错误类型
 */
export class ChatError extends Error {
  constructor(
    message: string,
    public code: ChatErrorCode,
    public statusCode?: number,
    public metadata?: Record<string, any>
  ) {
    super(message)
    this.name = 'ChatError'
  }
}

/**
 * 聊天错误代码
 */
export enum ChatErrorCode {
  /** 网络错误 */
  NETWORK_ERROR = 'NETWORK_ERROR',

  /** 请求超时 */
  TIMEOUT = 'TIMEOUT',

  /** 限流 */
  RATE_LIMITED = 'RATE_LIMITED',

  /** 参数错误 */
  INVALID_PARAMS = 'INVALID_PARAMS',

  /** 服务器错误 */
  SERVER_ERROR = 'SERVER_ERROR',

  /** 请求被取消 */
  ABORTED = 'ABORTED',

  /** 解析错误 */
  PARSE_ERROR = 'PARSE_ERROR',

  /** 连接失败 */
  CONNECTION_FAILED = 'CONNECTION_FAILED',

  /** 未知错误 */
  UNKNOWN_ERROR = 'UNKNOWN_ERROR',
}

/**
 * ChatClient配置
 */
export interface ChatClientConfig {
  /** API基础URL */
  baseURL: string

  /** 请求超时时间（毫秒） */
  timeout?: number

  /** 最大重试次数 */
  maxRetries?: number

  /** 重试延迟（毫秒） */
  retryDelay?: number

  /** 是否启用请求去重 */
  enableDeduplication?: boolean

  /** 去重时间窗口（毫秒） */
  deduplicationWindow?: number

  /** 默认客户端ID */
  defaultClientId?: string

  /** 自定义请求头 */
  headers?: Record<string, string>
}

/**
 * 请求取消控制器
 */
export interface ChatAbortController {
  /** 取消请求 */
  abort: () => void

  /** 请求是否已取消 */
  aborted: boolean

  /** 请求ID */
  requestId: string
}

/**
 * 请求去重选项
 */
export interface DeduplicationOptions {
  /** 是否启用去重 */
  enabled: boolean

  /** 去重时间窗口（毫秒） */
  windowMs: number

  /** 是否忽略conversationId进行去重 */
  ignoreConversationId?: boolean
}

/**
 * API端点配置
 */
export interface APIEndpoints {
  /** BookApp流式聊天端点 */
  bookAppStream: string

  /** BookApp同步聊天端点 */
  bookAppSync: string

  /** RonManus聊天端点 */
  ronManusChat: string

  /** 清理缓存端点 */
  clearCache: string

  /** 重置限流端点 */
  resetRateLimit: string

  /** 系统统计端点 */
  stats: string
}

/**
 * 系统统计信息
 */
export interface SystemStats {
  /** 请求数量 */
  requestCount: number

  /** 去重命中次数 */
  deduplicationHits: number

  /** 缓存命中次数 */
  cacheHits: number

  /** 限流触发次数 */
  rateLimitHits: number

  /** 平均响应时间 */
  averageResponseTime: number
}

/**
 * 流式响应的AsyncIterable迭代器
 */
export type StreamResponse = AsyncIterable<ChatChunk> & ChatAbortController
