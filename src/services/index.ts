// 导出所有API服务

// === 新架构服务 ===
// 核心聊天客户端（推荐使用）
export { ChatClient, createChatClient, getDefaultChatClient } from './chat-client'
export { HttpClient, createHttpClient } from './http-client'
export { SSEManager, createSSEManager, getGlobalSSEManager } from './sse-manager'

// === 新架构类型导出 ===
export type {
  // 核心类型
  ChatModel,
  ChatParams,
  ChatResponse,
  ChatChunk,

  // SSE相关
  SSEEvent,
  SSEHandlers,
  SSEEventType,

  // 错误处理
  ChatError,
  ChatErrorCode,

  // 配置
  ChatClientConfig,
  APIEndpoints,
  DeduplicationOptions,

  // 会话和消息
  Conversation,
  ChatMessage,
  TokenUsage,

  // 其他
  ChatAbortController,
  StreamResponse,
  SystemStats,
} from '@/types/chat'

// === HttpClient类型导出 ===
export type {
  HttpClientConfig,
  RequestOptions,
  HttpResponse,
} from './http-client'
