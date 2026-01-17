/**
 * 客户端ID生成器
 * 用于生成和持久化X-Client-ID，用于限流追踪和会话管理
 */

const CLIENT_ID_STORAGE_KEY = 'chat_client_id'
const CLIENT_ID_PREFIX = 'client_'

/**
 * 客户端ID生成器类
 */
export class ClientIdGenerator {
  private static instance: ClientIdGenerator
  private clientId: string | null = null

  private constructor() {
    this.loadOrCreateClientId()
  }

  /**
   * 获取单例实例
   */
  static getInstance(): ClientIdGenerator {
    if (!ClientIdGenerator.instance) {
      ClientIdGenerator.instance = new ClientIdGenerator()
    }
    return ClientIdGenerator.instance
  }

  /**
   * 从localStorage加载或创建新的客户端ID
   */
  private loadOrCreateClientId(): void {
    try {
      // 尝试从localStorage读取
      const storedId = localStorage.getItem(CLIENT_ID_STORAGE_KEY)

      if (storedId && storedId.startsWith(CLIENT_ID_PREFIX)) {
        this.clientId = storedId
      } else {
        // 创建新的ID
        this.clientId = this.generateNewId()
        this.saveClientId()
      }
    } catch (error) {
      // localStorage不可用，直接生成临时ID
      console.warn('localStorage不可用，使用临时客户端ID')
      this.clientId = this.generateNewId()
    }
  }

  /**
   * 生成新的客户端ID
   * 格式: client_<timestamp>_<random>
   */
  private generateNewId(): string {
    const timestamp = Date.now()
    const random = Math.random().toString(36).substring(2, 11)
    return `${CLIENT_ID_PREFIX}${timestamp}_${random}`
  }

  /**
   * 保存客户端ID到localStorage
   */
  private saveClientId(): void {
    if (this.clientId) {
      try {
        localStorage.setItem(CLIENT_ID_STORAGE_KEY, this.clientId)
      } catch (error) {
        console.warn('无法保存客户端ID到localStorage:', error)
      }
    }
  }

  /**
   * 获取当前的客户端ID
   */
  getClientId(): string {
    if (!this.clientId) {
      this.loadOrCreateClientId()
    }
    return this.clientId!
  }

  /**
   * 设置自定义客户端ID
   * 注意：这会覆盖自动生成的ID
   */
  setClientId(customId: string): void {
    if (!customId || customId.trim().length === 0) {
      throw new Error('客户端ID不能为空')
    }
    this.clientId = customId.trim()
    this.saveClientId()
  }

  /**
   * 重置客户端ID
   * 生成新的ID并保存
   */
  resetClientId(): string {
    this.clientId = this.generateNewId()
    this.saveClientId()
    return this.clientId
  }

  /**
   * 清除客户端ID
   * 删除localStorage中的ID，下次调用时会生成新的
   */
  clearClientId(): void {
    this.clientId = null
    try {
      localStorage.removeItem(CLIENT_ID_STORAGE_KEY)
    } catch (error) {
      console.warn('无法清除localStorage中的客户端ID:', error)
    }
  }

  /**
   * 验证客户端ID格式
   */
  static isValidClientId(id: string): boolean {
    return typeof id === 'string' && id.length > 0 && id.length <= 100
  }
}

/**
 * 获取全局客户端ID（便捷函数）
 */
export function getClientId(): string {
  return ClientIdGenerator.getInstance().getClientId()
}

/**
 * 重置客户端ID（便捷函数）
 */
export function resetClientId(): string {
  return ClientIdGenerator.getInstance().resetClientId()
}

/**
 * 设置自定义客户端ID（便捷函数）
 */
export function setClientId(customId: string): void {
  ClientIdGenerator.getInstance().setClientId(customId)
}

/**
 * 清除客户端ID（便捷函数）
 */
export function clearClientId(): void {
  ClientIdGenerator.getInstance().clearClientId()
}
