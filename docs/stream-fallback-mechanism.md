# 流式聊天接口降级机制文档

## 概述

本文档描述了 ChatClient 中实现的流式聊天接口自动降级机制。该机制确保前端能够使用后端提供的所有流式接口，并在首选接口失败时自动切换到备用接口。

## 背景

后端提供了两个 BookApp 流式接口：

1. **增强流式接口**: `/api/ai/book/chat/stream/emitter`
   - 功能更强大
   - 支持更多特性
   - 推荐默认使用

2. **基础流式接口**: `/api/ai/book/chat/stream`
   - 基础流式功能
   - 兼容性更好
   - 作为备用接口

## 实现的功能

### 1. 新增类型定义

在 `src/types/chat.ts` 中新增：

#### StreamImplementation 类型

```typescript
export type StreamImplementation = 'emitter' | 'basic' | 'auto'
```

- `emitter`: 使用增强流式接口（默认）
- `basic`: 使用基础流式接口
- `auto`: 自动选择（目前等同于 `emitter`）

#### ChatParams 扩展

```typescript
export interface ChatParams {
  // ... 现有字段

  /**
   * 流式实现选项（仅对 bookApp 有效）
   * @default 'emitter'
   */
  streamImplementation?: StreamImplementation

  /**
   * 是否启用自动降级
   * @default true
   */
  enableFallback?: boolean
}
```

### 2. ChatClient 更新

#### 端点配置

```typescript
const CHAT_API_ENDPOINTS = {
  bookApp: {
    stream: API_ENDPOINTS.BOOK_APP.STREAM_CHAT_EMITTER, // 增强流式接口（默认）
    streamBasic: API_ENDPOINTS.BOOK_APP.STREAM_CHAT,    // 基础流式接口
    sync: API_ENDPOINTS.BOOK_APP.SYNC_CHAT,
  },
  // ...
}
```

#### getStreamEndpoint() 方法

根据 `streamImplementation` 参数选择端点：

```typescript
private getStreamEndpoint(model: string, params?: ChatParams): string {
  if (model === 'bookApp') {
    const implementation = params?.streamImplementation || 'emitter'

    if (implementation === 'basic') {
      return CHAT_API_ENDPOINTS.bookApp.streamBasic
    }

    return CHAT_API_ENDPOINTS.bookApp.stream
  }
  // ... ronManus 逻辑
}
```

#### stream() 方法

添加降级参数：

```typescript
stream(params: ChatParams): StreamResponse {
  const enrichedParams = this.enrichParams(params)
  const requestId = this.generateRequestId()
  const abortController = new AbortController()

  // 确定首选实现
  const preferredImpl = enrichedParams.streamImplementation || 'emitter'
  // 默认启用自动降级
  const enableFallback = enrichedParams.enableFallback !== false

  // 创建AsyncIterable迭代器（传入降级参数）
  const asyncIterable = this.createStreamIterator(
    enrichedParams,
    requestId,
    abortController,
    preferredImpl,
    enableFallback
  )

  // ... 返回 StreamResponse
}
```

#### createStreamIterator() 方法

实现自动降级逻辑：

```typescript
private createStreamIterator(
  params: ChatParams,
  requestId: string,
  abortController: AbortController,
  preferredImpl: string,
  enableFallback: boolean
): AsyncIterator<ChatChunk> {
  // ... 连接设置

  // 尝试降级到基础接口
  const tryFallback = async () => {
    if (!enableFallback || hasFallenBack || preferredImpl !== 'emitter' || params.model !== 'bookApp') {
      return false
    }

    console.warn('⚠️ Emitter 接口失败，尝试降级到基础流式接口...')

    // 标记已尝试降级，避免重复降级
    hasFallenBack = true

    // 清理旧连接
    if (connectionRef) {
      connectionRef.close()
    }

    // 创建新的连接，使用基础接口
    const basicEndpoint = CHAT_API_ENDPOINTS.bookApp.streamBasic
    const fallbackConnection = this.sseManager.connect(`${requestId}_fallback`, {
      url: `${this.config.baseURL}${basicEndpoint}`,
      params: this.buildQueryParams(params),
      headers: this.buildHeaders(params),
      handlers: { /* ... */ },
    })

    // 更新连接引用
    connectionRef = fallbackConnection

    console.log('✅ 已成功降级到基础流式接口')
    return true
  }

  // ... 连接创建，使用 tryFallback 在 onError 时
}
```

## 使用场景

### 场景 1: 使用默认配置（推荐）

```typescript
const stream = client.stream({
  message: '你好',
  model: 'bookApp',
})
```

**行为**:
- 使用 `emitter` 接口
- 如果 `emitter` 失败，自动降级到 `basic` 接口
- 适合大部分场景

### 场景 2: 显式使用增强接口

```typescript
const stream = client.stream({
  message: '你好',
  model: 'bookApp',
  streamImplementation: 'emitter',
})
```

**行为**:
- 明确使用 `emitter` 接口
- 保持自动降级启用
- 适合需要明确指定接口的场景

### 场景 3: 直接使用基础接口

```typescript
const stream = client.stream({
  message: '你好',
  model: 'bookApp',
  streamImplementation: 'basic',
})
```

**行为**:
- 跳过 `emitter` 接口，直接使用 `basic` 接口
- 保持自动降级启用（虽然实际上没有降级空间）
- 适合已知环境对 `emitter` 支持不佳的情况

### 场景 4: 禁用自动降级

```typescript
const stream = client.stream({
  message: '你好',
  model: 'bookApp',
  enableFallback: false,
})
```

**行为**:
- 使用 `emitter` 接口
- 如果失败，直接抛出错误，不尝试降级
- 适合需要严格错误处理的场景

### 场景 5: 组合配置

```typescript
const stream = client.stream({
  message: '你好',
  model: 'bookApp',
  streamImplementation: 'basic',
  enableFallback: false,
})
```

**行为**:
- 直接使用 `basic` 接口
- 禁用降级（实际上没有降级空间）
- 适合需要严格控制的场景

### 场景 6: RonManus 模型

```typescript
const stream = client.stream({
  message: 'Hello',
  model: 'ronManus',
  streamImplementation: 'basic',  // 无效
  enableFallback: true,            // 无效
})
```

**行为**:
- RonManus 只有一个流式接口
- `streamImplementation` 和 `enableFallback` 设置无效
- 降级机制仅对 `bookApp` 模型生效

## 降级触发条件

降级机制仅在以下所有条件满足时触发：

1. `enableFallback` 为 `true`（默认）
2. 尚未尝试过降级（`hasFallenBack` 为 `false`）
3. 首选实现为 `emitter`
4. 模型为 `bookApp`
5. 首选接口连接失败（触发 `onError`）

## 日志输出

当降级发生时，会在控制台输出以下信息：

```javascript
// 尝试降级时
console.warn('⚠️ Emitter 接口失败，尝试降级到基础流式接口...')

// 降级成功后
console.log('✅ 已成功降级到基础流式接口')
```

## 错误处理

### 降级成功

- 自动切换到基础接口
- 继续接收流式数据
- 用户无感知

### 降级失败

- 如果基础接口也失败，抛出原始错误
- 错误信息包含失败原因
- 开发者可以在 `catch` 块中处理

### 禁用降级时失败

- 直接抛出错误
- 不尝试任何降级
- 错误信息清晰明确

## 向后兼容性

所有新功能都保持向后兼容：

- 默认行为不变（使用 `emitter` 接口）
- 新增参数为可选参数
- 现有代码无需修改即可继续使用
- 只有显式设置新参数才会改变行为

## 最佳实践

### 1. 生产环境

```typescript
// 推荐配置：使用默认
const stream = client.stream({
  message: '你好',
  model: 'bookApp',
})
```

### 2. 开发环境

```typescript
// 可以明确指定接口进行测试
const stream = client.stream({
  message: '你好',
  model: 'bookApp',
  streamImplementation: 'basic',
})
```

### 3. 关键业务

```typescript
// 禁用降级，明确错误
const stream = client.stream({
  message: '关键消息',
  model: 'bookApp',
  enableFallback: false,
})

try {
  for await (const chunk of stream) {
    // ...
  }
} catch (error) {
  // 明确的错误处理
  console.error('发送失败，请检查网络')
}
```

### 4. 监控降级事件

```typescript
// 监听控制台输出
const originalWarn = console.warn
console.warn = (...args) => {
  if (args[0]?.includes('降级')) {
    // 发送到监控服务
    trackEvent('stream_fallback', { message: args[0] })
  }
  originalWarn.apply(console, args)
}
```

## 性能考虑

1. **降级开销**: 降级会创建新的 SSE 连接，有轻微延迟
2. **避免重复降级**: 使用 `hasFallenBack` 标志避免无限降级
3. **连接清理**: 降级前正确清理旧连接，避免资源泄漏
4. **错误传播**: 降级失败时正确传播错误信息

## 测试

详细的测试用例请参考：
- `src/services/__tests__/chat-client-fallback.test.ts`

使用示例请参考：
- `src/services/examples/chat-client-fallback-examples.ts`

## 未来改进

1. **智能降级策略**: 根据历史成功率自动选择接口
2. **降级统计**: 记录降级次数和成功率
3. **健康检查**: 定期检查接口可用性
4. **降级事件**: 提供更完善的降级事件监听机制
5. **配置持久化**: 记住用户的接口选择偏好

## 总结

流式聊天接口降级机制提供了：

- ✅ 灵活的接口选择
- ✅ 自动故障转移
- ✅ 向后兼容
- ✅ 清晰的日志
- ✅ 完善的类型安全
- ✅ 详细的文档和示例

该机制确保了在各种网络环境和后端配置下，前端都能正常工作，提供最佳的用户体验。
