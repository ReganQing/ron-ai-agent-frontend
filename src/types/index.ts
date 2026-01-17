// Export all types from individual modules
export * from './api'
export * from './common'
export * from './three'
export * from './chat'

// Re-export commonly used external types
export type { Ref, ComputedRef, App } from 'vue'
export type { Router, RouteLocationNormalized } from 'vue-router'
export type { Store } from 'pinia'

// Global application types
export interface AppState {
  theme: 'light' | 'dark' | 'auto'
  language: string
  deviceType: 'mobile' | 'tablet' | 'desktop'
  isLoading: boolean
  notifications: Notification[]
}

export interface Notification {
  id: string
  type: 'success' | 'error' | 'warning' | 'info'
  title: string
  message?: string
  duration?: number
  timestamp: Date
  persistent?: boolean
}

// Environment configuration
export interface EnvConfig {
  API_BASE_URL: string
  APP_NAME: string
  APP_VERSION: string
  DEBUG: boolean
  FEATURES: {
    voiceEnabled: boolean
    threeDEnabled: boolean
    animationsEnabled: boolean
  }
}