// Common utility types and interfaces

// Generic Types
export type Optional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>
export type RequiredKeys<T, K extends keyof T> = T & Required<Pick<T, K>>

// Component Props Types
export interface BaseComponentProps {
  class?: string
  id?: string
  style?: string | Record<string, any>
}

// Event Types
export interface BaseEvent<T = any> {
  type: string
  payload: T
  timestamp: Date
}

// Animation Types
export interface AnimationConfig {
  duration?: number
  delay?: number
  easing?: string
  repeat?: number | -1
  yoyo?: boolean
}

// Theme Types
export type Theme = 'light' | 'dark' | 'auto'
export type ColorScheme = 'blue' | 'green' | 'purple' | 'pink' | 'orange'

// Loading States
export type LoadingState = 'idle' | 'loading' | 'completed' | 'success' | 'error'

// Position Types
export interface Position {
  x: number
  y: number
  z?: number
}

// Size Types
export interface Size {
  width: number
  height: number
}

// Device Types
export type DeviceType = 'mobile' | 'tablet' | 'desktop'
export type Orientation = 'portrait' | 'landscape'

// File Types
export interface FileInfo {
  name: string
  size: number
  type: string
  lastModified: Date
}

// Validation Types
export interface ValidationRule<T = any> {
  validate: (value: T) => boolean | string
  message: string
}

export interface ValidationResult {
  isValid: boolean
  errors: string[]
}

// Keyboard Events
export interface KeyboardShortcut {
  key: string
  ctrl?: boolean
  alt?: boolean
  shift?: boolean
  meta?: boolean
  action: () => void
  description?: string
}

// Permission Types
export type PermissionStatus = 'granted' | 'denied' | 'prompt'

// Notification Types
export interface NotificationOptions {
  title: string
  body?: string
  icon?: string
  tag?: string
  requireInteraction?: boolean
  actions?: NotificationAction[]
}

export interface NotificationAction {
  action: string
  title: string
  icon?: string
}