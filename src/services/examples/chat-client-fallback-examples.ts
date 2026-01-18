/**
 * ChatClient 降级机制使用示例
 *
 * 展示如何使用新增的流式接口降级功能
 */

import { getDefaultChatClient } from '@/services'

const client = getDefaultChatClient()

/**
 * 示例 1: 使用默认配置（emitter 接口 + 自动降级）
 *
 * 默认行为：
 * - 首先尝试使用增强流式接口（/stream/emitter）
 * - 如果失败，自动降级到基础流式接口（/stream）
 */
async function example1_default() {
  const stream = client.stream({
    message: '你好，请介绍一下自己',
    model: 'bookApp',
  })

  try {
    for await (const chunk of stream) {
      console.log('收到数据块:', chunk.delta)
      if (chunk.done) {
        console.log('流式响应完成')
        break
      }
    }
  } catch (error) {
    console.error('发送消息失败:', error)
  }
}

/**
 * 示例 2: 显式使用增强流式接口（emitter）
 *
 * 明确指定使用 emitter 接口，但保持自动降级启用
 */
async function example2_explicitEmitter() {
  const stream = client.stream({
    message: '使用 emitter 接口',
    model: 'bookApp',
    streamImplementation: 'emitter',
  })

  for await (const chunk of stream) {
    console.log('内容:', chunk.delta)
  }
}

/**
 * 示例 3: 直接使用基础流式接口（basic）
 *
 * 跳过 emitter 接口，直接使用基础流式接口
 * 适用于已知环境对 emitter 支持不佳的情况
 */
async function example3_useBasic() {
  const stream = client.stream({
    message: '直接使用基础接口',
    model: 'bookApp',
    streamImplementation: 'basic',
  })

  for await (const chunk of stream) {
    console.log('内容:', chunk.delta)
  }
}

/**
 * 示例 4: 禁用自动降级
 *
 * 使用 emitter 接口，但禁用自动降级
 * 如果 emitter 接口失败，直接抛出错误，不尝试降级
 */
async function example4_disableFallback() {
  const stream = client.stream({
    message: '禁用降级',
    model: 'bookApp',
    enableFallback: false,
  })

  try {
    for await (const chunk of stream) {
      console.log('内容:', chunk.delta)
    }
  } catch (error) {
    console.error('接口失败，不会降级:', error)
    // 这里可以处理错误，或者提示用户重试
  }
}

/**
 * 示例 5: 组合使用 - 基础接口 + 禁用降级
 *
 * 直接使用基础接口，且禁用降级（实际上没有降级空间）
 * 这种配置适用于需要严格控制的场景
 */
async function example5_basicNoFallback() {
  const stream = client.stream({
    message: '基础接口 + 禁用降级',
    model: 'bookApp',
    streamImplementation: 'basic',
    enableFallback: false,
  })

  for await (const chunk of stream) {
    console.log('内容:', chunk.delta)
  }
}

/**
 * 示例 6: RonManus 模型（降级配置对其无效）
 *
 * RonManus 模型只有一个流式接口，不支持降级
 * 设置 streamImplementation 和 enableFallback 不会影响行为
 */
async function example6_ronManus() {
  const stream = client.stream({
    message: 'Hello, RonManus!',
    model: 'ronManus',
    // 以下配置对 RonManus 无效
    streamImplementation: 'basic',
    enableFallback: true,
  })

  for await (const chunk of stream) {
    console.log('内容:', chunk.delta)
  }
}

/**
 * 示例 7: 带错误处理的降级场景
 *
 * 展示如何在降级发生时提供用户反馈
 */
async function example7_withErrorHandling() {
  console.log('开始发送消息...')

  const stream = client.stream({
    message: '测试降级机制',
    model: 'bookApp',
    // 默认启用降级
  })

  let hasWarned = false

  try {
    for await (const chunk of stream) {
      if (!hasWarned && chunk.delta) {
        // 如果收到内容，说明连接成功（可能是降级后的连接）
        console.log('✅ 消息发送成功')
        hasWarned = true
      }
      console.log('内容:', chunk.delta)
    }
  } catch (error) {
    if (!hasWarned) {
      console.error('❌ 消息发送失败，所有接口均不可用')
    }
  }
}

/**
 * 示例 8: 取消流式请求
 *
 * 展示如何取消正在进行的流式请求
 */
async function example8_cancelStream() {
  const stream = client.stream({
    message: '测试取消功能',
    model: 'bookApp',
  })

  // 模拟在收到部分数据后取消
  let chunkCount = 0
  const timeout = setTimeout(() => {
    console.log('⏹️ 取消流式请求')
    stream.abort()
  }, 3000) // 3秒后取消

  try {
    for await (const chunk of stream) {
      chunkCount++
      console.log(`收到第 ${chunkCount} 个数据块:`, chunk.delta)
    }
  } catch (error) {
    console.log('请求已取消')
  } finally {
    clearTimeout(timeout)
  }
}

/**
 * 示例 9: 监听降级事件（通过控制台）
 *
 * 当降级发生时，控制台会输出警告信息
 * 可以在生产环境中实现自定义的降级事件监听
 */
async function example9_monitorFallback() {
  // 监听控制台输出
  const originalWarn = console.warn
  console.warn = (...args) => {
    if (args[0]?.includes('降级')) {
      console.log('🔄 检测到降级事件:', args)
      // 这里可以发送到监控服务或更新 UI
    }
    originalWarn.apply(console, args)
  }

  const stream = client.stream({
    message: '测试降级监听',
    model: 'bookApp',
  })

  try {
    for await (const chunk of stream) {
      console.log('内容:', chunk.delta)
    }
  } finally {
    // 恢复原始 console.warn
    console.warn = originalWarn
  }
}

/**
 * 示例 10: 根据环境动态选择接口
 *
 * 根据不同的环境（开发/生产）或用户设置选择合适的接口
 */
async function example10_dynamicSelection() {
  // 模拟环境判断
  const isProduction = import.meta.env.PROD
  const userPreference = localStorage.getItem('preferredStreamImpl') as 'emitter' | 'basic' | null

  // 根据环境选择接口
  const streamImplementation = userPreference || (isProduction ? 'emitter' : 'basic')

  console.log(`使用流式接口: ${streamImplementation}`)

  const stream = client.stream({
    message: '动态选择接口',
    model: 'bookApp',
    streamImplementation,
    enableFallback: true, // 保持降级启用
  })

  for await (const chunk of stream) {
    console.log('内容:', chunk.delta)
  }
}

// 导出所有示例函数
export {
  example1_default,
  example2_explicitEmitter,
  example3_useBasic,
  example4_disableFallback,
  example5_basicNoFallback,
  example6_ronManus,
  example7_withErrorHandling,
  example8_cancelStream,
  example9_monitorFallback,
  example10_dynamicSelection,
}

/**
 * 使用说明：
 *
 * 1. 默认使用（推荐）:
 *    - 直接调用 client.stream()，会自动使用 emitter 接口
 *    - 如果 emitter 失败，自动降级到 basic 接口
 *    - 适合大部分场景
 *
 * 2. 显式选择接口:
 *    - 设置 streamImplementation: 'basic' 或 'emitter'
 *    - 适合需要特定接口的场景
 *
 * 3. 禁用降级:
 *    - 设置 enableFallback: false
 *    - 适合需要严格错误处理的场景
 *
 * 4. RonManus 模型:
 *    - 只有一个流式接口，不支持降级
 *    - 设置 streamImplementation 和 enableFallback 无效
 *
 * 5. 监控降级:
 *    - 降级时会在控制台输出警告信息
 *    - 可以在 onError 回调中实现自定义降级监听
 */
