<script setup lang="ts">
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { useChatStore, useSettingsStore } from '@/stores'
import { debounce } from '@/utils/helpers'
import MessageBubble from './MessageBubble.vue'
import TypewriterMessage from './TypewriterMessage.vue'
import { BaseIcon } from '@/components/ui'
import { useGsapAnimations } from '@/composables/useGsapAnimations'

interface Props {
  messages?: Array<any>
  isLoading?: boolean
  autoScroll?: boolean
  showTimestamps?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  autoScroll: true,
  showTimestamps: true
})

const chatStore = useChatStore()
const settingsStore = useSettingsStore()

// GSAP animations
const { fadeIn, slideIn, staggerIn, animateOnScroll } = useGsapAnimations()

const messagesContainerRef = ref<HTMLElement>()
const scrollButtonRef = ref<HTMLElement>()
const messageElementsRef = ref<Set<HTMLElement>>(new Set())
const showScrollToBottom = ref(false)
const isUserScrolling = ref(false)
let scrollTimeout: number | null = null

// Computed properties
const displayMessages = computed(() => {
  const msgs = props.messages || chatStore.currentMessages
  return msgs.filter(msg => {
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

const isStreaming = computed(() => {
  return chatStore.hasActiveStreaming
})

const streamingMessage = computed(() => {
  return chatStore.streamingMessage
})

// Scroll to bottom
const scrollToBottom = (smooth: boolean = true) => {
  if (!messagesContainerRef.value) return

  const container = messagesContainerRef.value
  if (smooth) {
    container.scrollTo({
      top: container.scrollHeight,
      behavior: 'smooth'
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
  const isNearBottom = container.scrollHeight - container.scrollTop - container.clientHeight <= threshold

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
  if (!settingsStore.animationsEnabled) return

  // Store element reference for cleanup
  messageElementsRef.value.add(el)

  // Animate message entrance
  slideIn(el, 'up', {
    duration: 0.6,
    delay: 0.1,
    ease: 'power2.out'
  })
}

// Utility: set element invisible before enter (for type-safe hooks)
const setElementInvisible = (element: Element) => {
  (element as HTMLElement).style.opacity = '0'
}

const animateMessages = () => {
  if (!settingsStore.animationsEnabled) return

  const elements = Array.from(messageElementsRef.value)
  if (elements.length > 0) {
    staggerIn(elements, {
      duration: 0.5,
      stagger: 0.1,
      ease: 'power2.out'
    })
  }
}

// Watch for new messages
watch(
  () => displayMessages.value.length,
  async (newLength, oldLength) => {
    await autoScrollIfNeeded()

    // Animate new messages
    if (newLength > oldLength && settingsStore.animationsEnabled) {
      await nextTick()
      setTimeout(animateMessages, 100)
    }
  }
)

// Watch for streaming updates
watch(
  () => streamingMessage.value,
  async () => {
    if (isStreaming.value) {
      await autoScrollIfNeeded()
    }
  }
)

// Copy message to clipboard
const copyMessage = async (content: string) => {
  try {
    await navigator.clipboard.writeText(content)
    // You could emit an event or use a notification system here
    console.log('Message copied to clipboard')
  } catch (error) {
    console.error('Failed to copy message:', error)
  }
}

// Retry message
const retryMessage = (messageId: string) => {
  // Implement retry logic
  console.log('Retry message:', messageId)
}

// Delete message
const deleteMessage = (messageId: string) => {
  // Implement delete logic
  console.log('Delete message:', messageId)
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
  if (settingsStore.animationsEnabled) {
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
    if (hasMessages.value && settingsStore.animationsEnabled) {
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
  messageElementsRef.value.forEach(el => {
    // Remove any attached event listeners or data
    el.removeEventListener('animationend', null as any)
    el.removeEventListener('transitionend', null as any)
  })
  messageElementsRef.value.clear()
})

// Expose methods for parent component
defineExpose({
  scrollToBottom,
  checkIfNearBottom
})
</script>

<template>
  <div
    ref="messagesContainerRef"
    class="chat-messages-container flex-1 overflow-y-auto p-4 space-y-4 relative"
    @scroll="handleScroll"
  >
    <!-- Welcome message when no messages -->
    <div v-if="!hasMessages && !isLoading" class="flex items-center justify-center h-full">
      <div class="text-center max-w-md">
        <div class="mb-6">
          <BaseIcon name="message-circle" class="w-16 h-16 mx-auto text-secondary-600 mb-4" />
        </div>
        <h3 class="text-xl font-semibold text-secondary-200 mb-2">
          Welcome to Ron AI Agent
        </h3>
        <p class="text-secondary-400 mb-6">
          Start a conversation with our intelligent assistant. I'm here to help with your questions and tasks.
        </p>
        <div class="space-y-2 text-sm text-secondary-500">
          <p>💬 Ask me anything about various topics</p>
          <p>🔧 Get help with tasks and problem-solving</p>
          <p>📚 Receive book recommendations</p>
          <p>🎯 Use voice commands for hands-free interaction</p>
        </div>
      </div>
    </div>

    <!-- Messages -->
    <div v-if="hasMessages" class="space-y-4">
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
      <div v-if="chatStore.activeToolCalls.size > 0" class="space-y-2 mb-4">
        <div class="text-sm text-secondary-400 font-medium mb-2">🔧 执行进度:</div>
        <TransitionGroup
          name="tool-call"
          tag="div"
          class="space-y-2"
        >
          <div
            v-for="toolCall in Array.from(chatStore.activeToolCalls.values())"
            :key="toolCall.id"
            class="bg-secondary-800/50 border border-secondary-700 rounded-lg p-3 text-sm"
          >
            <div class="flex items-center justify-between">
              <div class="flex items-center space-x-2">
                <div class="w-2 h-2 rounded-full"
                  :class="{
                    'bg-yellow-500 animate-pulse': toolCall.status === 'pending',
                    'bg-blue-500 animate-pulse': toolCall.status === 'running',
                    'bg-green-500': toolCall.status === 'completed',
                    'bg-red-500': toolCall.status === 'error'
                  }"
                />
                <span class="font-medium text-secondary-200">{{ toolCall.name }}</span>
              </div>
              <span class="text-xs text-secondary-500 capitalize">{{ toolCall.status }}</span>
            </div>
            <div v-if="toolCall.arguments && Object.keys(toolCall.arguments).length > 0" class="mt-2 text-xs text-secondary-400">
              <div class="font-mono bg-secondary-900/50 rounded p-2">
                {{ JSON.stringify(toolCall.arguments, null, 2) }}
              </div>
            </div>
            <div v-if="toolCall.result" class="mt-2 text-xs text-secondary-300">
              <div class="bg-secondary-900/50 rounded p-2 max-h-32 overflow-y-auto">
                <pre class="whitespace-pre-wrap">{{ typeof toolCall.result === 'string' ? toolCall.result : JSON.stringify(toolCall.result, null, 2) }}</pre>
              </div>
            </div>
          </div>
        </TransitionGroup>
      </div>

      <!-- Streaming Message with Typewriter Effect -->
      <Transition
        name="streaming"
        appear
        @enter="(el) => {
          if (settingsStore.animationsEnabled) {
            fadeIn(el as HTMLElement, { duration: 0.3 })
          }
        }"
      >
        <div v-if="isStreaming && streamingMessage" class="streaming-message">
          <div class="flex items-start space-x-3 max-w-4xl mr-auto">
            <!-- AI Avatar -->
            <div class="flex-shrink-0 w-8 h-8 bg-gradient-to-br from-primary-500 to-accent-500 rounded-full flex items-center justify-center text-white font-semibold text-sm shadow-lg">
              AI
            </div>

            <!-- Message Content -->
            <div class="flex-1 bg-secondary-800/50 backdrop-blur-sm border border-secondary-700 rounded-lg shadow-lg overflow-hidden">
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
        </div>
      </Transition>
    </div>

      <!-- Loading Indicator -->
      <div v-if="isLoading" class="flex items-center space-x-2 text-secondary-400">
        <div class="flex space-x-1">
          <div class="w-2 h-2 bg-primary-500 rounded-full animate-bounce" style="animation-delay: 0ms;"></div>
          <div class="w-2 h-2 bg-primary-500 rounded-full animate-bounce" style="animation-delay: 150ms;"></div>
          <div class="w-2 h-2 bg-primary-500 rounded-full animate-bounce" style="animation-delay: 300ms;"></div>
        </div>
        <span class="text-sm">AI is thinking...</span>
      </div>
    </div>

  

  <!-- Scroll to Bottom Button -->
  <Transition
    name="scroll-button"
    enter-active-class="transition-all duration-200 ease-out"
    enter-from-class="opacity-0 transform translate-y-2"
    enter-to-class="opacity-100 transform translate-y-0"
    leave-active-class="transition-all duration-200 ease-in"
    leave-from-class="opacity-100 transform translate-y-0"
    leave-to-class="opacity-0 transform translate-y-2"
  >
    <button
      v-if="showScrollToBottom"
      ref="scrollButtonRef"
      @click="() => scrollToBottom()"
      class="fixed bottom-24 right-8 bg-primary-600 hover:bg-primary-700 text-white p-3 rounded-full shadow-lg z-10 transition-all duration-200 hover:scale-110 focus:outline-none focus:ring-2 focus:ring-primary-500"
      aria-label="Scroll to bottom"
    >
      <BaseIcon name="arrow-down" class="w-5 h-5" />
      <span
        v-if="hasMessages"
        class="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center"
      >
        {{ displayMessages.length }}
      </span>
    </button>
  </Transition>
</template>

<style scoped>
.chat-messages-container {
  /* Custom scrollbar */
  scrollbar-width: thin;
  scrollbar-color: #475569 #1e293b;
}

.chat-messages-container::-webkit-scrollbar {
  width: 6px;
}

.chat-messages-container::-webkit-scrollbar-track {
  background: #1e293b;
}

.chat-messages-container::-webkit-scrollbar-thumb {
  background: #475569;
  border-radius: 3px;
}

.chat-messages-container::-webkit-scrollbar-thumb:hover {
  background: #64748b;
}

/* Streaming message animation */
@keyframes pulse-streaming {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.7;
  }
}

.streaming-message {
  animation: pulse-streaming 2s ease-in-out infinite;
}

/* Scroll button animation */
.scroll-button-enter-active,
.scroll-button-leave-active {
  transition: all 0.2s ease;
}

/* Loading dots animation */
@keyframes bounce-dot {
  0%, 80%, 100% {
    transform: scale(0.8);
    opacity: 0.5;
  }
  40% {
    transform: scale(1);
    opacity: 1;
  }
}

.animate-bounce {
  animation: bounce-dot 1.4s infinite ease-in-out both;
}

/* Message transitions */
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

/* Reduced motion support */
@media (prefers-reduced-motion: reduce) {
  .chat-messages-container {
    scroll-behavior: auto;
  }

  .animate-bounce,
  .animate-pulse,
  .streaming-message {
    animation: none;
  }
}
</style>