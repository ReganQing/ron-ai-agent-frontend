// API Base Configuration - 使用环境变量
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8081/api'

// Book App API Types
export interface BookAppSyncRequest {
  message: string
  conversationId: string
}

export interface BookAppStreamRequest {
  message: string
  conversationId: string
}

export interface Book {
  name: string
  author: string
  summary: string
}

export interface BookList {
  books: Book[]
}

// RonManus API Types
export interface RonManusChatRequest {
  message: string
}

// Chat Message Types
export interface ChatMessage {
  id: string
  content: string
  role: 'user' | 'assistant' | 'system'
  timestamp: Date
  conversationId: string
  isStreaming?: boolean
  metadata?: {
    model?: string
    tokens?: number
    toolCalls?: ToolCall[]
  }
}

export interface ToolCall {
  id: string
  name: string
  arguments: Record<string, any>
  result?: any
  status: 'pending' | 'completed' | 'failed'
}

// Conversation Types
export interface Conversation {
  id: string
  title: string
  messages: ChatMessage[]
  createdAt: Date
  updatedAt: Date
  model?: 'bookApp' | 'ronManus'
  settings?: ConversationSettings
}

export interface ConversationSettings {
  voiceEnabled: boolean
  autoPlayVoice: boolean
  theme: 'light' | 'dark' | 'auto'
  language: string
}

// SSE Event Types
export interface SSEEvent {
  type: 'message' | 'tool_call' | 'error' | 'complete'
  data: string
  timestamp: Date
}

// API Response Types
export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  error?: {
    code: string
    message: string
    details?: any
  }
}

// Voice API Types
export interface VoiceSettings {
  enabled: boolean
  language: string
  voice: SpeechSynthesisVoice | null
  rate: number
  pitch: number
  volume: number
}

export interface SpeechRecognitionResult {
  transcript: string
  confidence: number
  isFinal: boolean
}

// Export/Import Types
export interface ConversationExport {
  conversations: Conversation[]
  exportDate: Date
  version: string
}

// Error Types
export interface ApiError extends Error {
  code: string
  status?: number
  details?: any
}

// Request Configuration Types
export interface RequestConfig {
  method?: 'get' | 'post' | 'put' | 'delete'
  url?: string
  data?: any
  params?: any
  timeout?: number
  retries?: number
  headers?: Record<string, any>
  deduplicationTime?: number
  enableDeduplication?: boolean
  requestKey?: string
}

// Streaming Types
export interface StreamingOptions {
  onMessage?: (chunk: string) => void
  onError?: (error: Error) => void
  onComplete?: () => void
  onToolCall?: (toolCall: ToolCall) => void
  timeout?: number
}
