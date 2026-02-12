<script setup lang="ts">
/**
 * ChatMessages 组件
 *
 * @description
 * 聊天消息列表容器，管理消息显示、滚动和动画。
 * 支持自动滚动、手动滚动、流式消息显示、工具调用展示等功能。
 *
 * @features
 * - 自动滚动：新消息到达时自动滚动到底部
 * - 手动滚动检测：检测用户手动滚动，暂停自动滚动
 * - 消息动画：使用GSAP实现消息进入动画
 * - 流式显示：支持打字机效果的流式消息
 * - 工具调用：显示AI工具调用的实时状态
 * - 滚动控制：提供"滚动到底部"按钮
 * - 虚拟滚动优化：仅渲染可见消息（待实现）
 *
 * @example
 * ```vue
 * <ChatMessages
 *   :messages="messages"
 *   :is-loading="isLoading"
 *   :auto-scroll="true"
 *   :streaming-message="streamingText"
 *   :active-tool-calls="toolCalls"
 *   @copy="handleCopy"
 *   @retry="handleRetry"
 *   @delete="handleDelete"
 * />
 * ```
 */
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { debounce } from '@/utils/helpers'
import MessageBubble from './MessageBubble.vue'
import TypewriterMessage from './TypewriterMessage.vue'
import { BaseIcon } from '@/components/ui'
import { useGsapAnimations } from '@/composables/useGsapAnimations'
import type { ChatMessage, ToolCall } from '@/types'

/**
 * 组件Props
 */
interface Props {
  /** 消息列表 */
  messages?: ChatMessage[]
  /** 是否正在加载 */
  isLoading?: boolean
  /** 是否自动滚动到底部 */
  autoScroll?: boolean
  /** 是否显示时间戳 */
  showTimestamps?: boolean
  /** 流式消息内容 */
  streamingMessage?: string
  /** 是否正在流式输出 */
  isStreaming?: boolean
  /** 活动的工具调用 */
  activeToolCalls?: Map<string, ToolCall>
  /** 是否启用动画 */
  animationsEnabled?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  autoScroll: true,
  showTimestamps: true,
  streamingMessage: '',
  isStreaming: false,
  activeToolCalls: () => new Map(),
  animationsEnabled: true,
})

/**
 * 组件事件
 */
const emit = defineEmits<{
  /** 复制消息 */
  copy: [content: string]
  /** 重试消息 */
  retry: [messageId: string]
  /** 删除消息 */
  delete: [messageId: string]
  /** 滚动到底部事件 */
  scrollToBottom: []
}>()

// GSAP animations
const { fadeIn, slideIn, staggerIn } = useGsapAnimations()

const messagesContainerRef = ref<HTMLElement>()
const scrollButtonRef = ref<HTMLElement>()
const messageElementsRef = ref<Set<HTMLElement>>(new Set())
const showScrollToBottom = ref(false)
const isUserScrolling = ref(false)
let scrollTimeout: number | null = null

// Computed properties
const displayMessages = computed(() => {
  const msgs = props.messages || []
  return msgs.filter((msg) => {
    // Include messages with content OR messages that are tool calls
    const hasContent = msg.content && msg.content.trim().length > 0
    const hasToolCalls = msg.metadata?.toolCalls && msg.metadata.toolCalls.length > 0
    const isStreaming = msg.isStreaming
    return hasContent || hasToolCalls || isStreaming
  })
})

const hasMessages = computed(() => {
  return displayMessages.value.length > 0
})

// Scroll to bottom
const scrollToBottom = (smooth: boolean = true) => {
  if (!messagesContainerRef.value) return

  const container = messagesContainerRef.value
  if (smooth) {
    container.scrollTo({
      top: container.scrollHeight,
      behavior: 'smooth',
    })
  } else {
    container.scrollTop = container.scrollHeight
  }

  showScrollToBottom.value = false
}

// Check if user is near bottom
const checkIfNearBottom = () => {
  if (!messagesContainerRef.value) return

  const container = messagesContainerRef.value
  const threshold = 100 // pixels from bottom
  const isNearBottom =
    container.scrollHeight - container.scrollTop - container.clientHeight <= threshold

  showScrollToBottom.value = !isNearBottom && hasMessages.value
}

// Handle scroll events
const handleScroll = () => {
  checkIfNearBottom()

  // Set user scrolling state
  isUserScrolling.value = true

  // Clear existing timeout
  if (scrollTimeout) {
    clearTimeout(scrollTimeout)
  }

  // Reset user scrolling state after scrolling stops
  scrollTimeout = window.setTimeout(() => {
    isUserScrolling.value = false
  }, 1000)
}

// Auto-scroll when new messages arrive (debounced for performance)
const debouncedAutoScroll = debounce(() => {
  if (!props.autoScroll || isUserScrolling.value) return

  if (!showScrollToBottom.value) {
    scrollToBottom()
  }
}, 100)

const autoScrollIfNeeded = async () => {
  if (!props.autoScroll || isUserScrolling.value) return

  await nextTick()
  debouncedAutoScroll()
}

// Animation methods
const animateNewMessage = (element: Element) => {
  const el = element as HTMLElement
  if (!props.animationsEnabled) return

  // Store element reference for cleanup
  messageElementsRef.value.add(el)

  // Animate message entrance
  slideIn(el, 'up', {
    duration: 0.6,
    delay: 0.1,
    ease: 'power2.out',
  })
}

// Utility: set element invisible before enter (for type-safe hooks)
const setElementInvisible = (element: Element) => {
  ;(element as HTMLElement).style.opacity = '0'
}

const animateMessages = () => {
  if (!props.animationsEnabled) return

  const elements = Array.from(messageElementsRef.value)
  if (elements.length > 0) {
    staggerIn(elements, {
      duration: 0.5,
      stagger: 0.1,
      ease: 'power2.out',
    })
  }
}

// Watch for new messages
watch(
  () => displayMessages.value.length,
  async (newLength, oldLength) => {
    await autoScrollIfNeeded()

    // Animate new messages
    if (newLength > oldLength && props.animationsEnabled) {
      await nextTick()
      setTimeout(animateMessages, 100)
    }
  },
)

// Watch for streaming updates
watch(
  () => props.streamingMessage,
  async () => {
    if (props.isStreaming) {
      await autoScrollIfNeeded()
    }
  },
)

// Copy message to clipboard
const copyMessage = async (content: string) => {
  try {
    await navigator.clipboard.writeText(content)
    emit('copy', content)
  } catch (error) {
    console.error('Failed to copy message:', error)
  }
}

// Retry message
const retryMessage = (messageId: string) => {
  emit('retry', messageId)
}

// Delete message
const deleteMessage = (messageId: string) => {
  emit('delete', messageId)
}

// Keyboard shortcuts
const handleKeydown = (event: KeyboardEvent) => {
  // Ctrl/Cmd + End to scroll to bottom
  if ((event.ctrlKey || event.metaKey) && event.key === 'End') {
    event.preventDefault()
    scrollToBottom()
  }

  // Escape to clear scrolling state
  if (event.key === 'Escape') {
    isUserScrolling.value = false
    scrollToBottom()
  }
}

// Typewriter finished callback
const onTypewriterFinished = () => {
  console.log('Typewriter effect finished')
  // 可以在这里添加额外的完成逻辑
  if (props.animationsEnabled) {
    // 添加完成动画效果
    setTimeout(() => {
      autoScrollIfNeeded()
    }, 100)
  }
}

// Lifecycle
onMounted(() => {
  // Add event listeners
  document.addEventListener('keydown', handleKeydown)

  // Initial scroll check
  nextTick(() => {
    checkIfNearBottom()
    if (hasMessages.value && !showScrollToBottom.value) {
      scrollToBottom()
    }

    // Animate initial messages if any exist
    if (hasMessages.value && props.animationsEnabled) {
      setTimeout(animateMessages, 200)
    }
  })
})

onUnmounted(() => {
  document.removeEventListener('keydown', handleKeydown)
  if (scrollTimeout) {
    clearTimeout(scrollTimeout)
  }

  // Clear message element references and remove any attached data
  messageElementsRef.value.forEach((el) => {
    // Remove any attached event listeners or data
    el.removeEventListener('animationend', null as any)
    el.removeEventListener('transitionend', null as any)
  })
  messageElementsRef.value.clear()
})

// Expose methods for parent component
defineExpose({
  scrollToBottom,
  checkIfNearBottom,
})
</script>

<template>
  <div ref="messagesContainerRef" class="chat-messages-container" @scroll="handleScroll">
    <!-- Welcome message when no messages -->
    <div v-if="!hasMessages && !isLoading" class="welcome-container">
      <div class="welcome-content">
        <div class="welcome-icon">
          <BaseIcon name="sparkles" class="w-10 h-10" />
        </div>
        <h3 class="welcome-title">欢迎使用 Ron AI 智能助手</h3>
        <p class="welcome-desc">开始与我们的智能助手对话，我将帮助您解答问题并完成各种任务。</p>
        <div class="welcome-features">
          <div class="feature-item">
            <BaseIcon name="message-circle" class="w-5 h-5" />
            <span>询问任何话题的问题</span>
          </div>
          <div class="feature-item">
            <BaseIcon name="wrench" class="w-5 h-5" />
            <span>获取任务和问题解决帮助</span>
          </div>
          <div class="feature-item">
            <BaseIcon name="book-open" class="w-5 h-5" />
            <span>接收个性化书籍推荐</span>
          </div>
          <div class="feature-item">
            <BaseIcon name="mic" class="w-5 h-5" />
            <span>使用语音命令免提交互</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Messages -->
    <div v-if="hasMessages" class="messages-list">
      <!-- User and Assistant Messages -->
      <TransitionGroup
        name="message"
        tag="div"
        appear
        @before-enter="setElementInvisible"
        @enter="animateNewMessage"
      >
        <MessageBubble
          v-for="message in displayMessages"
          :key="message.id"
          :message="message"
          :is-streaming="false"
          :show-timestamp="showTimestamps"
          :show-actions="true"
          @copy="copyMessage"
          @retry="retryMessage"
          @delete="deleteMessage"
        />
      </TransitionGroup>

      <!-- Active Tool Calls -->
      <div v-if="activeToolCalls.size > 0" class="tool-calls-container">
        <div class="tool-calls-header">
          <BaseIcon name="loader" class="w-4 h-4 animate-spin" />
          <span>执行进度</span>
        </div>
        <TransitionGroup name="tool-call" tag="div" class="tool-calls-list">
          <div
            v-for="toolCall in Array.from(activeToolCalls.values())"
            :key="toolCall.id"
            class="tool-call-card"
          >
            <div class="tool-call-info">
              <div class="tool-status-dot" :class="toolCall.status"></div>
              <span class="tool-name">{{ toolCall.name }}</span>
              <span class="tool-status">{{ toolCall.status }}</span>
            </div>
            <div
              v-if="toolCall.arguments && Object.keys(toolCall.arguments).length > 0"
              class="tool-args"
            >
              <pre>{{ JSON.stringify(toolCall.arguments, null, 2) }}</pre>
            </div>
            <div v-if="toolCall.result" class="tool-result">
              <pre>{{
                typeof toolCall.result === 'string'
                  ? toolCall.result
                  : JSON.stringify(toolCall.result, null, 2)
              }}</pre>
            </div>
          </div>
        </TransitionGroup>
      </div>

      <!-- Streaming Message with Typewriter Effect -->
      <Transition
        name="streaming"
        appear
        @enter="
          (el) => {
            if (props.animationsEnabled) {
              fadeIn(el as HTMLElement, { duration: 0.3 })
            }
          }
        "
      >
        <div v-if="isStreaming && streamingMessage" class="streaming-message">
          <div class="streaming-avatar">
            <BaseIcon name="bot" class="w-4 h-4" />
          </div>
          <div class="streaming-content">
            <TypewriterMessage
              :content="streamingMessage"
              :is-typing="isStreaming"
              :speed="25"
              :auto-scroll="true"
              :show-controls="true"
              @finished="onTypewriterFinished"
            />
          </div>
        </div>
      </Transition>
    </div>

    <!-- Loading Indicator -->
    <div v-if="isLoading" class="loading-indicator">
      <div class="loading-dots">
        <div class="dot"></div>
        <div class="dot"></div>
        <div class="dot"></div>
      </div>
      <span>AI 正在思考...</span>
    </div>

    <!-- Scroll to Bottom Button -->
    <Transition
      name="scroll-button"
      enter-active-class="transition-all duration-200 ease-out"
      enter-from-class="opacity-0 translate-y-2"
      enter-to-class="opacity-100 translate-y-0"
      leave-active-class="transition-all duration-200 ease-in"
      leave-from-class="opacity-100 translate-y-0"
      leave-to-class="opacity-0 translate-y-2"
    >
      <button
        v-if="showScrollToBottom"
        ref="scrollButtonRef"
        @click="() => scrollToBottom()"
        class="scroll-to-bottom-btn"
        aria-label="滚动到底部"
      >
        <BaseIcon name="arrow-down" class="w-5 h-5" />
        <span v-if="hasMessages" class="unread-badge">
          {{ displayMessages.length }}
        </span>
      </button>
    </Transition>
  </div>
</template>

<style scoped>
.chat-messages-container {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
  position: relative;
  scrollbar-width: thin;
  scrollbar-color: rgba(255, 255, 255, 0.1) transparent;
}

.chat-messages-container::-webkit-scrollbar {
  width: 6px;
}

.chat-messages-container::-webkit-scrollbar-track {
  background: transparent;
}

.chat-messages-container::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 3px;
}

.chat-messages-container::-webkit-scrollbar-thumb:hover {
  background: rgba(255, 255, 255, 0.2);
}

/* Welcome Container */
.welcome-container {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 20px;
}

.welcome-content {
  text-align: center;
  max-width: 480px;
}

.welcome-icon {
  width: 80px;
  height: 80px;
  margin: 0 auto 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, rgba(59, 130, 246, 0.2) 0%, rgba(139, 92, 246, 0.2) 100%);
  border-radius: 24px;
  color: rgba(59, 130, 246, 0.9);
}

.welcome-title {
  font-size: 24px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.95);
  margin-bottom: 12px;
}

.welcome-desc {
  font-size: 15px;
  color: rgba(255, 255, 255, 0.6);
  line-height: 1.6;
  margin-bottom: 32px;
}

.welcome-features {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
}

.feature-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 12px;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.7);
  transition: all 0.2s ease;
}

.feature-item:hover {
  background: rgba(255, 255, 255, 0.06);
  border-color: rgba(255, 255, 255, 0.1);
}

/* Messages List */
.messages-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* Tool Calls Container */
.tool-calls-container {
  margin-top: 16px;
  padding: 16px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 12px;
}

.tool-calls-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 500;
  color: rgba(255, 255, 255, 0.7);
  margin-bottom: 12px;
}

.tool-calls-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.tool-call-card {
  padding: 12px;
  background: rgba(0, 0, 0, 0.2);
  border-radius: 8px;
  font-size: 13px;
}

.tool-call-info {
  display: flex;
  align-items: center;
  gap: 8px;
}

.tool-status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.tool-status-dot.pending {
  background: #eab308;
  animation: pulse 1.5s ease-in-out infinite;
}

.tool-status-dot.running {
  background: #3b82f6;
  animation: pulse 1.5s ease-in-out infinite;
}

.tool-status-dot.completed {
  background: #22c55e;
}

.tool-status-dot.error {
  background: #ef4444;
}

.tool-name {
  font-weight: 500;
  color: rgba(255, 255, 255, 0.9);
}

.tool-status {
  font-size: 11px;
  padding: 2px 8px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 10px;
  color: rgba(255, 255, 255, 0.5);
  text-transform: capitalize;
}

.tool-args,
.tool-result {
  margin-top: 8px;
  padding: 8px;
  background: rgba(0, 0, 0, 0.3);
  border-radius: 6px;
  font-family: 'JetBrains Mono', monospace;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.7);
  overflow-x: auto;
}

.tool-args pre,
.tool-result pre {
  margin: 0;
  white-space: pre-wrap;
  word-break: break-all;
}

/* Streaming Message */
.streaming-message {
  display: flex;
  gap: 12px;
  animation: pulse-streaming 2s ease-in-out infinite;
}

.streaming-avatar {
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0.05) 100%);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 50%;
  color: rgba(255, 255, 255, 0.8);
}

.streaming-content {
  flex: 1;
  min-width: 0;
  padding: 12px 16px;
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.08) 0%, rgba(255, 255, 255, 0.04) 100%);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 16px;
  border-bottom-left-radius: 4px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.2);
}

/* Loading Indicator */
.loading-indicator {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  color: rgba(255, 255, 255, 0.6);
  font-size: 14px;
}

.loading-dots {
  display: flex;
  gap: 4px;
}

.loading-dots .dot {
  width: 8px;
  height: 8px;
  background: #3b82f6;
  border-radius: 50%;
  animation: bounce 1.4s ease-in-out infinite;
}

.loading-dots .dot:nth-child(1) {
  animation-delay: 0s;
}

.loading-dots .dot:nth-child(2) {
  animation-delay: 0.15s;
}

.loading-dots .dot:nth-child(3) {
  animation-delay: 0.3s;
}

/* Scroll to Bottom Button */
.scroll-to-bottom-btn {
  position: fixed;
  bottom: 100px;
  right: 24px;
  width: 44px;
  height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
  border: none;
  border-radius: 50%;
  color: white;
  cursor: pointer;
  box-shadow: 0 4px 16px rgba(59, 130, 246, 0.3);
  transition: all 0.2s ease;
  z-index: 10;
}

.scroll-to-bottom-btn:hover {
  transform: scale(1.1);
  box-shadow: 0 6px 20px rgba(59, 130, 246, 0.4);
}

.unread-badge {
  position: absolute;
  top: -4px;
  right: -4px;
  min-width: 20px;
  height: 20px;
  padding: 0 6px;
  background: #ef4444;
  border-radius: 10px;
  font-size: 11px;
  font-weight: 600;
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* Animations */
@keyframes pulse {
  0%,
  100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.5;
    transform: scale(1.2);
  }
}

@keyframes pulse-streaming {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.7;
  }
}

@keyframes bounce {
  0%,
  80%,
  100% {
    transform: scale(0.8);
    opacity: 0.5;
  }
  40% {
    transform: scale(1);
    opacity: 1;
  }
}

/* Message Transitions */
.message-enter-active,
.message-leave-active {
  transition: all 0.3s ease;
}

.message-enter-from {
  opacity: 0;
  transform: translateY(10px);
}

.message-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}

/* Responsive */
@media (max-width: 768px) {
  .chat-messages-container {
    padding: 16px;
  }

  .welcome-features {
    grid-template-columns: 1fr;
  }

  .scroll-to-bottom-btn {
    bottom: 90px;
    right: 16px;
    width: 40px;
    height: 40px;
  }
}

/* Reduced Motion */
@media (prefers-reduced-motion: reduce) {
  .chat-messages-container {
    scroll-behavior: auto;
  }

  .loading-dots .dot,
  .tool-status-dot.pending,
  .tool-status-dot.running,
  .streaming-message {
    animation: none;
  }
}
</style>
