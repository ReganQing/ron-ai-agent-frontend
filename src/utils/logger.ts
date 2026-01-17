/**
 * 统一日志记录工具
 * 提供条件日志记录，仅在开发环境输出
 */

const LOG_LEVELS = {
  DEBUG: 0,
  INFO: 1,
  WARN: 2,
  ERROR: 3,
} as const

type LogLevel = keyof typeof LOG_LEVELS

// 当前日志级别配置
const CURRENT_LOG_LEVEL: number = import.meta.env.DEV
  ? LOG_LEVELS.DEBUG
  : LOG_LEVELS.ERROR

/**
 * 检查是否应该输出日志
 */
function shouldLog(level: LogLevel): boolean {
  return import.meta.env.DEV && LOG_LEVELS[level] >= CURRENT_LOG_LEVEL
}

/**
 * 格式化日志消息
 */
function formatMessage(level: LogLevel, tag: string, ...args: any[]): string {
  const timestamp = new Date().toISOString()
  return `[${timestamp}] [${level.toUpperCase()}] [${tag}]`
}

/**
 * 调试日志（仅在开发环境且日志级别为 DEBUG 时输出）
 */
export function debug(tag: string, ...args: any[]): void {
  if (shouldLog('DEBUG')) {
    console.debug(formatMessage('DEBUG', tag), ...args)
  }
}

/**
 * 信息日志（仅在开发环境且日志级别为 INFO 或更高级别时输出）
 */
export function info(tag: string, ...args: any[]): void {
  if (shouldLog('INFO')) {
    console.log(formatMessage('INFO', tag), ...args)
  }
}

/**
 * �告日志（始终输出）
 */
export function warn(tag: string, ...args: any[]): void {
  console.warn(formatMessage('WARN', tag), ...args)
}

/**
 * 错误日志（始终输出）
 */
export function error(tag: string, ...args: any[]): void {
  console.error(formatMessage('ERROR', tag), ...args)
}

/**
 * 创建带标签的日志器
 */
export function createLogger(tag: string) {
  return {
    debug: (...args: any[]) => debug(tag, ...args),
    info: (...args: any[]) => info(tag, ...args),
    warn: (...args: any[]) => warn(tag, ...args),
    error: (...args: any[]) => error(tag, ...args),
  }
}

// 导出默认日志器
export const logger = {
  debug,
  info,
  warn,
  error,
}
