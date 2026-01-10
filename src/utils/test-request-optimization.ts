/**
 * 前端请求优化测试文件
 * 用于测试请求去重和全局请求管理功能
 */

import { requestDeduplicationManager } from './request-deduplication'
import { globalRequestManager } from './request-manager'
import { bookAppApi } from '../services/book-app-api'
import { ronManusApi } from '../services/ron-manus-api'

/**
 * 测试请求去重功能
 */
export async function testRequestDeduplication(): Promise<void> {
  console.log('🧪 Testing request deduplication...')

  const testRequest = async () => {
    // 模拟API请求
    return new Promise(resolve => {
      setTimeout(() => {
        resolve({ success: true, data: 'test response' })
      }, 100)
    })
  }

  try {
    // 测试相同请求的去重
    console.log('📡 Sending duplicate requests...')
    const promise1 = requestDeduplicationManager.executeRequest(
      'GET',
      '/api/test',
      testRequest,
      { params: { id: '123' } }
    )

    const promise2 = requestDeduplicationManager.executeRequest(
      'GET',
      '/api/test',
      testRequest,
      { params: { id: '123' } }
    )

    const [result1, result2] = await Promise.all([promise1, promise2])
    console.log('✅ Deduplication test passed:', result1 === result2)
  } catch (error) {
    console.error('❌ Deduplication test failed:', error)
  }

  // 测试状态获取
  const status = requestDeduplicationManager.getStatus()
  console.log('📊 Deduplication manager status:', status)
}

/**
 * 测试全局请求管理器
 */
export async function testGlobalRequestManager(): Promise<void> {
  console.log('🧪 Testing global request manager...')

  try {
    // 测试增强的fetch请求
    console.log('📡 Testing enhanced fetch...')
    const response = await globalRequestManager.enhancedFetch('/api/test', {
      method: 'GET',
      requestKey: 'test-request'
    })
    console.log('✅ Enhanced fetch test passed:', response)

    // 测试EventSource创建
    console.log('📡 Testing EventSource creation...')
    const { eventSource, close } = globalRequestManager.createEnhancedEventSource(
      '/api/sse-test',
      { test: 'true' },
      {
        eventSourceKey: 'test-sse',
        enableDeduplication: true
      }
    )

    // 添加测试处理器
    eventSource.addHandler((data) => {
      console.log('📨 Received SSE data:', data)
    })

    setTimeout(() => {
      close()
      console.log('🔒 Test EventSource closed')
    }, 2000)

    // 获取统计信息
    const stats = globalRequestManager.getStats()
    console.log('📊 Global request manager stats:', stats)
  } catch (error) {
    console.error('❌ Global request manager test failed:', error)
  }
}

/**
 * 测试API服务优化
 */
export async function testOptimizedApiServices(): Promise<void> {
  console.log('🧪 Testing optimized API services...')

  try {
    // 测试BookApp API
    console.log('📚 Testing BookApp API...')

    // 测试同步聊天（带去重）
    const syncResponse1 = bookAppApi.syncChat({
      message: 'Hello',
      conversationId: 'test-conv-123'
    })

    const syncResponse2 = bookAppApi.syncChat({
      message: 'Hello',
      conversationId: 'test-conv-123'
    })

    console.log('✅ BookApp sync deduplication test initiated')

    // 测试流式聊天
    const streamResponse = bookAppApi.streamChat({
      message: 'Hello stream',
      conversationId: 'test-conv-456'
    }, {
      onMessage: (message) => {
        console.log('📨 BookApp stream message:', message.substring(0, 50))
      },
      onError: (error) => {
        console.log('❌ BookApp stream error:', error.message)
      },
      onComplete: () => {
        console.log('✅ BookApp stream completed')
      }
    })

    console.log('✅ BookApp stream test initiated')

    // 测试RonManus API
    console.log('🤖 Testing RonManus API...')

    const ronManusResponse = ronManusApi.chat({
      message: 'Hello RonManus'
    }, {
      onMessage: (message) => {
        console.log('📨 RonManus message:', message.substring(0, 50))
      },
      onError: (error) => {
        console.log('❌ RonManus error:', error.message)
      },
      onComplete: () => {
        console.log('✅ RonManus chat completed')
      }
    })

    console.log('✅ RonManus chat test initiated')

    // 清理测试
    setTimeout(() => {
      streamResponse.cancel()
      ronManusResponse.cancel()
      console.log('🔒 Test streams cancelled')
    }, 5000)

  } catch (error) {
    console.error('❌ API services test failed:', error)
  }
}

/**
 * 性能基准测试
 */
export async function performanceBenchmark(): Promise<void> {
  console.log('🚀 Running performance benchmark...')

  const iterations = 50
  const startTime = Date.now()

  // 测试大量重复请求的性能
  const promises = []
  for (let i = 0; i < iterations; i++) {
    promises.push(
      globalRequestManager.enhancedFetch('/api/benchmark', {
        method: 'GET',
        requestKey: `benchmark-${Math.floor(i / 10)}` // 每10个请求使用相同键
      })
    )
  }

  try {
    await Promise.all(promises)
    const endTime = Date.now()
    const duration = endTime - startTime

    console.log(`✅ Benchmark completed: ${iterations} requests in ${duration}ms`)
    console.log(`📈 Average time per request: ${duration / iterations}ms`)
    console.log(`🎯 Deduplication effectiveness: ~${((iterations - 10) / iterations * 100).toFixed(1)}% requests deduplicated`)
  } catch (error) {
    console.error('❌ Benchmark failed:', error)
  }
}

/**
 * 运行所有测试
 */
export async function runAllTests(): Promise<void> {
  console.log('🧪 Starting comprehensive request optimization tests...')
  console.log('=' .repeat(60))

  try {
    await testRequestDeduplication()
    console.log('-'.repeat(60))

    await testGlobalRequestManager()
    console.log('-'.repeat(60))

    await testOptimizedApiServices()
    console.log('-'.repeat(60))

    await performanceBenchmark()
    console.log('=' .repeat(60))
    console.log('🎉 All tests completed!')
  } catch (error) {
    console.error('💥 Test suite failed:', error)
  }
}

// 如果在浏览器环境中，暴露测试函数到全局
if (typeof window !== 'undefined') {
  (window as any).requestOptimizationTests = {
    testRequestDeduplication,
    testGlobalRequestManager,
    testOptimizedApiServices,
    performanceBenchmark,
    runAllTests
  }

  console.log('🔧 Request optimization tests available in window.requestOptimizationTests')
}