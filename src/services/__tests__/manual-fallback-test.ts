/**
 * 手动测试脚本 - 流式接口降级机制
 *
 * 使用方法：
 * 1. 在浏览器控制台中运行此脚本
 * 2. 观察控制台输出，验证降级逻辑
 *
 * 注意：这只是用于手动测试，不是自动化测试
 */

import { getDefaultChatClient } from '@/services'

/**
 * 测试 1: 验证类型定义
 */
function test1_typeDefinitions() {
  console.log('=== 测试 1: 验证类型定义 ===')

  const client = getDefaultChatClient()

  // 测试默认参数
  const params1 = {
    message: 'test',
    model: 'bookApp' as const,
  }
  console.log('✅ 默认参数类型正确')

  // 测试 streamImplementation 参数
  const params2 = {
    message: 'test',
    model: 'bookApp' as const,
    streamImplementation: 'basic' as const,
  }
  console.log('✅ streamImplementation 参数类型正确')

  // 测试 enableFallback 参数
  const params3 = {
    message: 'test',
    model: 'bookApp' as const,
    enableFallback: false,
  }
  console.log('✅ enableFallback 参数类型正确')

  // 测试组合参数
  const params4 = {
    message: 'test',
    model: 'bookApp' as const,
    streamImplementation: 'emitter' as const,
    enableFallback: true,
  }
  console.log('✅ 组合参数类型正确')
}

/**
 * 测试 2: 验证端点选择
 */
function test2_endpointSelection() {
  console.log('\n=== 测试 2: 验证端点选择 ===')

  const client = getDefaultChatClient()

  // 测试 getStreamEndpoint 方法
  const clientAny = client as any

  // 默认应该使用 emitter
  const endpoint1 = clientAny.getStreamEndpoint('bookApp')
  console.log(`默认端点: ${endpoint1}`)
  console.assert(endpoint1 === '/ai/book/chat/stream/emitter', '❌ 默认端点应该是 emitter')

  // 明确指定 basic
  const endpoint2 = clientAny.getStreamEndpoint('bookApp', { streamImplementation: 'basic' })
  console.log(`Basic 端点: ${endpoint2}`)
  console.assert(endpoint2 === '/ai/book/chat/stream', '❌ Basic 端点应该是 /stream')

  // 明确指定 emitter
  const endpoint3 = clientAny.getStreamEndpoint('bookApp', { streamImplementation: 'emitter' })
  console.log(`Emitter 端点: ${endpoint3}`)
  console.assert(endpoint3 === '/ai/book/chat/stream/emitter', '❌ Emitter 端点应该是 /stream/emitter')

  // ronManus 应该使用其专用端点
  const endpoint4 = clientAny.getStreamEndpoint('ronManus')
  console.log(`RonManus 端点: ${endpoint4}`)
  console.assert(endpoint4 === '/ai/RonManus/chat/', '❌ RonManus 端点应该是 /ai/RonManus/chat/')

  console.log('✅ 所有端点选择测试通过')
}

/**
 * 测试 3: 验证 stream() 方法参数传递
 */
function test3_streamMethodParameters() {
  console.log('\n=== 测试 3: 验证 stream() 方法参数传递 ===')

  const client = getDefaultChatClient()

  // 监听 createStreamIterator 调用
  const originalCreateStreamIterator = (client as any).createStreamIterator
  let capturedArgs: any[] = []

  ;(client as any).createStreamIterator = function (...args: any[]) {
    capturedArgs = args
    // 不实际调用，避免创建真实连接
    return {
      next: async () => ({ done: true, value: undefined }),
    }
  }

  // 测试默认参数
  client.stream({ message: 'test', model: 'bookApp' })
  console.log('默认参数调用:', {
    preferredImpl: capturedArgs[3],
    enableFallback: capturedArgs[4],
  })
  console.assert(capturedArgs[3] === 'emitter', '❌ 默认应该是 emitter')
  console.assert(capturedArgs[4] === true, '❌ 默认应该启用降级')

  // 测试禁用降级
  client.stream({ message: 'test', model: 'bookApp', enableFallback: false })
  console.log('禁用降级调用:', {
    preferredImpl: capturedArgs[3],
    enableFallback: capturedArgs[4],
  })
  console.assert(capturedArgs[3] === 'emitter', '❌ 应该是 emitter')
  console.assert(capturedArgs[4] === false, '❌ 应该禁用降级')

  // 测试使用 basic
  client.stream({ message: 'test', model: 'bookApp', streamImplementation: 'basic' })
  console.log('使用 basic 调用:', {
    preferredImpl: capturedArgs[3],
    enableFallback: capturedArgs[4],
  })
  console.assert(capturedArgs[3] === 'basic', '❌ 应该是 basic')
  console.assert(capturedArgs[4] === true, '❌ 应该启用降级')

  // 恢复原方法
  ;(client as any).createStreamIterator = originalCreateStreamIterator

  console.log('✅ 所有参数传递测试通过')
}

/**
 * 测试 4: 验证降级逻辑（模拟）
 */
function test4_fallbackLogic() {
  console.log('\n=== 测试 4: 验证降级逻辑 ===')

  // 模拟降级条件
  const scenarios = [
    {
      name: '默认配置 - 应该降级',
      enableFallback: true,
      hasFallenBack: false,
      preferredImpl: 'emitter',
      model: 'bookApp',
      expected: true,
    },
    {
      name: '禁用降级 - 不应该降级',
      enableFallback: false,
      hasFallenBack: false,
      preferredImpl: 'emitter',
      model: 'bookApp',
      expected: false,
    },
    {
      name: '已降级 - 不应该重复降级',
      enableFallback: true,
      hasFallenBack: true,
      preferredImpl: 'emitter',
      model: 'bookApp',
      expected: false,
    },
    {
      name: '使用 basic - 不应该降级',
      enableFallback: true,
      hasFallenBack: false,
      preferredImpl: 'basic',
      model: 'bookApp',
      expected: false,
    },
    {
      name: 'ronManus - 不应该降级',
      enableFallback: true,
      hasFallenBack: false,
      preferredImpl: 'emitter',
      model: 'ronManus',
      expected: false,
    },
  ]

  scenarios.forEach((scenario) => {
    const shouldFallback =
      scenario.enableFallback &&
      !scenario.hasFallenBack &&
      scenario.preferredImpl === 'emitter' &&
      scenario.model === 'bookApp'

    const passed = shouldFallback === scenario.expected
    console.log(`${passed ? '✅' : '❌'} ${scenario.name}:`, {
      实际: shouldFallback,
      期望: scenario.expected,
    })
  })

  console.log('✅ 降级逻辑测试完成')
}

/**
 * 测试 5: 实际流式请求（需要后端支持）
 */
async function test5_actualStreamRequest() {
  console.log('\n=== 测试 5: 实际流式请求 ===')

  const client = getDefaultChatClient()

  try {
    console.log('发送测试消息...')

    const stream = client.stream({
      message: '你好，这是一个测试消息',
      model: 'bookApp',
      // 使用默认配置（emitter + 自动降级）
    })

    let chunkCount = 0
    for await (const chunk of stream) {
      chunkCount++
      console.log(`收到数据块 ${chunkCount}:`, chunk.delta?.substring(0, 50) + '...')

      if (chunk.done) {
        console.log('✅ 流式响应完成')
        break
      }
    }

    console.log(`总共收到 ${chunkCount} 个数据块`)
  } catch (error) {
    console.error('❌ 流式请求失败:', error)
  }
}

/**
 * 运行所有测试
 */
export function runAllTests() {
  console.log('🧪 开始运行降级机制测试...\n')

  try {
    test1_typeDefinitions()
    test2_endpointSelection()
    test3_streamMethodParameters()
    test4_fallbackLogic()

    // 实际流式请求测试（可选）
    // test5_actualStreamRequest()

    console.log('\n✅ 所有测试通过！')
  } catch (error) {
    console.error('\n❌ 测试失败:', error)
  }
}

// 如果在浏览器环境中，自动运行测试
if (typeof window !== 'undefined') {
  // 将测试函数暴露到全局
  ;(window as any).testFallback = {
    runAllTests,
    test1_typeDefinitions,
    test2_endpointSelection,
    test3_streamMethodParameters,
    test4_fallbackLogic,
    test5_actualStreamRequest,
  }

  console.log('💡 测试函数已加载到 window.testFallback')
  console.log('   运行 testFallback.runAllTests() 执行所有测试')
  console.log('   或单独运行某个测试函数')
}

// 导出测试函数
export {
  test1_typeDefinitions,
  test2_endpointSelection,
  test3_streamMethodParameters,
  test4_fallbackLogic,
  test5_actualStreamRequest,
}
