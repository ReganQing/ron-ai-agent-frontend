/**
 * 环境变量配置
 * 从 .env 文件或环境变量中读取配置
 */

export interface EnvConfig {
  // API Configuration
  apiBaseUrl: string
  requestTimeout: number
  maxConcurrentRequests: number
  deduplicationWindow: number

  // Application Configuration
  appName: string
  appVersion: string
  debugMode: boolean

  // Feature Flags
  voiceEnabled: boolean
  threeDEnabled: boolean
  animationsEnabled: boolean
}

/**
 * 获取环境变量，带默认值和验证
 */
function getEnvVar(key: string, defaultValue: string, required: boolean = false): string {
  const value = import.meta.env[key] || defaultValue

  if (required && !value) {
    throw new Error(`Required environment variable ${key} is not set`)
  }

  return value
}

/**
 * 获取布尔值环境变量
 */
function getBooleanEnvVar(key: string, defaultValue: boolean): boolean {
  const value = import.meta.env[key]
  if (value === undefined) return defaultValue
  return value === 'true' || value === '1'
}

/**
 * 获取数字值环境变量
 */
function getNumberEnvVar(key: string, defaultValue: number): number {
  const value = import.meta.env[key]
  if (value === undefined) return defaultValue
  const parsed = parseInt(value, 10)
  return isNaN(parsed) ? defaultValue : parsed
}

/**
 * 加载环境配置
 */
export function loadEnvConfig(): EnvConfig {
  return {
    // API Configuration
    apiBaseUrl: getEnvVar('VITE_API_BASE_URL', 'http://localhost:8081/api', true),
    requestTimeout: getNumberEnvVar('VITE_REQUEST_TIMEOUT', 300000),
    maxConcurrentRequests: getNumberEnvVar('VITE_MAX_CONCURRENT_REQUESTS', 1),
    deduplicationWindow: getNumberEnvVar('VITE_DEDUPlication_WINDOW', 5000),

    // Application Configuration
    appName: getEnvVar('VITE_APP_NAME', 'Ron AI Agent', false),
    appVersion: getEnvVar('VITE_APP_VERSION', '0.0.0', false),
    debugMode: getBooleanEnvVar('VITE_DEBUG', import.meta.env.DEV),

    // Feature Flags
    voiceEnabled: getBooleanEnvVar('VITE_VOICE_ENABLED', true),
    threeDEnabled: getBooleanEnvVar('VITE_THREE_D_ENABLED', true),
    animationsEnabled: getBooleanEnvVar('VITE_ANIMATIONS_ENABLED', true),
  }
}

/**
 * 验证环境配置
 */
export function validateEnvConfig(config: EnvConfig): { valid: boolean; errors: string[] } {
  const errors: string[] = []

  // 验证 API URL 格式
  try {
    new URL(config.apiBaseUrl)
  } catch {
    errors.push(`Invalid API_BASE_URL: ${config.apiBaseUrl}`)
  }

  // 验证超时配置
  if (config.requestTimeout < 1000) {
    errors.push('REQUEST_TIMEOUT must be at least 1000ms')
  }

  if (config.requestTimeout > 600000) {
    errors.push('REQUEST_TIMEOUT cannot exceed 600000ms (10 minutes)')
  }

  // 验证并发请求数
  if (config.maxConcurrentRequests < 1) {
    errors.push('MAX_CONCURRENT_REQUESTS must be at least 1')
  }

  if (config.maxConcurrentRequests > 10) {
    errors.push('MAX_CONCURRENT_REQUESTS cannot exceed 10')
  }

  return {
    valid: errors.length === 0,
    errors,
  }
}

/**
 * 在应用启动时加载并验证环境配置
 */
export const envConfig: EnvConfig = loadEnvConfig()

// 在开发模式下验证配置
if (import.meta.env.DEV) {
  const validation = validateEnvConfig(envConfig)
  if (!validation.valid) {
    console.error('Environment configuration validation failed:', validation.errors)
  } else {
    console.log('Environment configuration loaded successfully:', envConfig)
  }
}
