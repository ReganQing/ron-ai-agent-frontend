// API Constants - 使用环境配置
import { envConfig } from './env-config'

export const API_ENDPOINTS = {
  BASE_URL: envConfig.apiBaseUrl,
  HEALTH: '/health',
  BOOK_APP: {
    SYNC_CHAT: '/ai/book/chat/sync',
    STREAM_CHAT: '/ai/book/chat/stream',
    STREAM_CHAT_EMITTER: '/ai/book/chat/stream/emitter'
  },
  RON_MANUS: {
    CHAT: '/ai/RonManus/chat/'
  },
  MANAGEMENT: {
    CLEAR_CACHE: '/ai/cache/clear',
    RESET_RATE_LIMIT: '/ai/rate-limit/reset',
    STATS: '/ai/stats'
  }
} as const

// Animation Constants
export const ANIMATION = {
  DURATIONS: {
    FAST: 0.2,
    NORMAL: 0.3,
    SLOW: 0.5,
    EXTRA_SLOW: 0.8
  },
  EASINGS: {
    EASE_IN: 'power2.in',
    EASE_OUT: 'power2.out',
    EASE_IN_OUT: 'power2.inOut',
    BACK: 'back.out(1.7)',
    ELASTIC: 'elastic.out(1, 0.5)',
    BOUNCE: 'bounce.out'
  }
} as const

// Three.js Constants
export const THREE_CONSTANTS = {
  COLORS: {
    PRIMARY: 0x3b82f6,
    SECONDARY: 0x8b5cf6,
    ACCENT: 0x06ffa5,
    NEON_PINK: 0xff006e,
    NEON_BLUE: 0x3a86ff,
    NEON_GREEN: 0x06ffa5,
    BACKGROUND: 0x0a0a0a,
    GRID: 0x1a1a1a
  },
  MATERIALS: {
    DEFAULT_METALNESS: 0.3,
    DEFAULT_ROUGHNESS: 0.4,
    EMISSIVE_INTENSITY: 0.2
  },
  ANIMATION: {
    ROTATION_SPEED: 0.01,
    FLOAT_SPEED: 0.001,
    PULSE_SPEED: 0.002,
    CAMERA_LERP_SPEED: 0.05
  }
} as const

// UI Constants
export const UI = {
  BREAKPOINTS: {
    SM: 640,
    MD: 768,
    LG: 1024,
    XL: 1280,
    '2XL': 1536
  },
  Z_INDEX: {
    BASE: 1,
    DROPDOWN: 10,
    STICKY: 20,
    FIXED: 30,
    MODAL_BACKDROP: 40,
    MODAL: 50,
    POPOVER: 60,
    TOOLTIP: 70,
    TOAST: 80
  },
  TRANSITION: {
    FADE_IN: 'opacity 0.3s ease-in-out',
    SLIDE_UP: 'transform 0.3s ease-out, opacity 0.3s ease-out',
    SLIDE_DOWN: 'transform 0.3s ease-in, opacity 0.3s ease-in',
    SCALE: 'transform 0.2s ease-out'
  }
} as const

// Chat Constants
export const CHAT = {
  MAX_MESSAGE_LENGTH: 4000,
  TYPING_INDICATOR_DELAY: 1000,
  MESSAGE_ANIMATION_DURATION: 300,
  SCROLL_BEHAVIOR: 'smooth' as const,
  STORAGE_KEYS: {
    CONVERSATIONS: 'ron_ai_conversations',
    SETTINGS: 'ron_ai_settings',
    CURRENT_CONVERSATION: 'ron_ai_current_conversation'
  },
  MODELS: {
    BOOK_APP: 'bookApp',
    RON_MANUS: 'ronManus'
  },
  MESSAGE_ROLES: {
    USER: 'user',
    ASSISTANT: 'assistant',
    SYSTEM: 'system'
  }
} as const

// Voice Constants
export const VOICE = {
  LANGUAGES: {
    EN: 'en-US',
    ZH: 'zh-CN',
    JA: 'ja-JP',
    KO: 'ko-KR'
  },
  DEFAULT_SETTINGS: {
    RATE: 1.0,
    PITCH: 1.0,
    VOLUME: 1.0
  },
  RECOGNITION: {
    CONTINUOUS: true,
    INTERIM_RESULTS: true,
    MAX_ALTERNATIVES: 1
  }
} as const

// Storage Constants
export const STORAGE = {
  KEYS: {
    THEME: 'ron_ai_theme',
    LANGUAGE: 'ron_ai_language',
    VOICE_SETTINGS: 'ron_ai_voice_settings',
    ONBOARDING: 'ron_ai_onboarding_completed',
    CONVERSATIONS: 'ron_ai_conversations',
    CURRENT_CONVERSATION: 'ron_ai_current_conversation',
    SETTINGS: 'ron_ai_settings'
  },
  MAX_STORAGE_SIZE: 5 * 1024 * 1024, // 5MB
  CLEANUP_INTERVAL: 24 * 60 * 60 * 1000 // 24 hours
} as const

// Performance Constants
export const PERFORMANCE = {
  TARGET_FPS: 60,
  FRAME_TIME: 1000 / 60, // 16.67ms for 60fps
  DEBOUNCE_DELAY: 100,
  THROTTLE_DELAY: 16,
  CHUNK_SIZE: 1024,
  MAX_RETRY_ATTEMPTS: 3,
  TIMEOUT_DURATION: 30000
} as const

// Validation Constants
export const VALIDATION = {
  EMAIL_REGEX: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  URL_REGEX: /^https?:\/\/.+/,
  MIN_PASSWORD_LENGTH: 8,
  MAX_FILE_SIZE: 10 * 1024 * 1024, // 10MB
  SUPPORTED_IMAGE_TYPES: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
  SUPPORTED_DOCUMENT_TYPES: [
    'application/pdf',
    'text/plain',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
} as const

// Error Messages
export const ERROR_MESSAGES = {
  NETWORK_ERROR: 'Network connection error. Please check your internet connection.',
  API_ERROR: 'Server error occurred. Please try again later.',
  VALIDATION_ERROR: 'Please check your input and try again.',
  TIMEOUT_ERROR: 'Request timed out. Please try again.',
  VOICE_NOT_SUPPORTED: 'Voice features are not supported in your browser.',
  CAMERA_NOT_SUPPORTED: 'Camera access is not supported or denied.',
  MICROPHONE_NOT_SUPPORTED: 'Microphone access is not supported or denied.',
  STORAGE_QUOTA_EXCEEDED: 'Storage quota exceeded. Please clear some data.',
  FILE_TOO_LARGE: 'File size exceeds the maximum allowed limit.',
  INVALID_FILE_TYPE: 'File type is not supported.'
} as const

// Success Messages
export const SUCCESS_MESSAGES = {
  MESSAGE_SENT: 'Message sent successfully',
  FILE_UPLOADED: 'File uploaded successfully',
  COPIED_TO_CLIPBOARD: 'Copied to clipboard',
  SAVED: 'Saved successfully',
  DELETED: 'Deleted successfully'
} as const

// Default Values
export const DEFAULTS = {
  THEME: 'dark' as const,
  LANGUAGE: 'en-US',
  CONVERSATION_TITLE: 'New Conversation',
  ANIMATION_DURATION: 300,
  DEBOUNCE_DELAY: 300,
  RETRY_DELAY: 1000,
  HEARTBEAT_INTERVAL: 30000
} as const

// Feature Flags
export const FEATURES = {
  VOICE_ENABLED: true,
  THREE_D_ENABLED: true,
  ANIMATIONS_ENABLED: true,
  NOTIFICATIONS_ENABLED: true,
  OFFLINE_MODE_ENABLED: false,
  DEBUG_MODE_ENABLED: import.meta.env.DEV
} as const