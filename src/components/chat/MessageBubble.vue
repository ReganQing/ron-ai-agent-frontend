<script setup lang="ts">
/**
 * MessageBubble 组件
 *
 * @description
 * 显示聊天消息的气泡组件，支持用户消息和AI助手消息。
 * 集成了DOMPurify进行XSS防护，支持消息展开/折叠、复制、重试和删除操作。
 *
 * @features
 * - XSS防护：使用DOMPurify过滤HTML内容
 * - 消息展开：长消息支持展开/折叠
 * - 快捷操作：复制、重试、删除消息
 * - 流式标记：显示流式响应状态
 * - 时间戳：显示消息发送时间
 * - 工具调用：显示AI工具调用信息
 *
 * @example
 * ```vue
 * <MessageBubble
 *   :message="chatMessage"
 *   :is-streaming="false"
 *   :show-timestamp="true"
 *   @copy="handleCopy"
 *   @retry="handleRetry"
 *   @delete="handleDelete"
 * />
 * ```
 */
import { computed, ref, nextTick, onMounted } from 'vue'
import type { ChatMessage, ToolCall } from '@/types'
import { BaseButton, BaseIcon } from '@/components/ui'
import { timeAgo, truncateText } from '@/utils'
import DOMPurify from 'dompurify'

/**
 * 组件Props
 */
interface Props {
  /** 聊天消息对象 */
  message: ChatMessage
  /** 是否正在流式输出 */
  isStreaming?: boolean
  /** 是否显示时间戳 */
  showTimestamp?: boolean
  /** 是否显示操作按钮 */
  showActions?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  isStreaming: false,
  showTimestamp: true,
  showActions: true
})

/**
 * 组件事件
 */
const emit = defineEmits<{
  /** 复制消息内容 */
  copy: [content: string]
  /** 重试发送消息 */
  retry: [messageId: string]
  /** 删除消息 */
  delete: [messageId: string]
}>()

const messageRef = ref<HTMLElement>()
const isExpanded = ref(false)

const isUser = computed(() => props.message.role === 'user')
const isAssistant = computed(() => props.message.role === 'assistant')

const bubbleClass = computed(() => {
  const base = 'chat-bubble relative group max-w-2xl'
  const roleClass = isUser.value ? 'chat-bubble-user ml-auto' : 'chat-bubble-ai mr-auto'
  const streamingClass = props.isStreaming ? 'border-2 border-dashed border-primary-400/50' : ''

  return [base, roleClass, streamingClass].filter(Boolean).join(' ')
})

const formattedContent = computed(() => {
  if (!props.message.content) return ''

  // Handle code blocks
  let content = props.message.content

  // Simple markdown-like formatting
  content = content.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
  content = content.replace(/\*(.*?)\*/g, '<em>$1</em>')
  content = content.replace(/`(.*?)`/g, '<code class="bg-gray-800 px-1 py-0.5 rounded text-sm">$1</code>')

  // Handle newlines
  content = content.replace(/\n/g, '<br>')

  return content
})

// 消毒 HTML 内容以防止 XSS 攻击
const sanitizedContent = computed(() => {
  const content = formattedContent.value
  const displayContent = !isExpanded.value && content.length > 500
    ? truncateText(content.replace(/<[^>]*>/g, ''), 500)
    : content

  // 配置 DOMPurify 允许的标签和属性
  return DOMPurify.sanitize(displayContent, {
    ALLOWED_TAGS: ['strong', 'em', 'code', 'br', 'p', 'ul', 'ol', 'li', 'blockquote', 'pre'],
    ALLOWED_ATTR: ['class'],
    ALLOW_DATA_ATTR: false,
  })
})

const shouldShowExpand = computed(() => {
  const plainContent = props.message.content.replace(/<[^>]*>/g, '')
  return plainContent.length > 500 && !isExpanded.value
})

const hasToolCalls = computed(() => {
  return props.message.metadata?.toolCalls && props.message.metadata.toolCalls.length > 0
})

const timestamp = computed(() => {
  return timeAgo(props.message.timestamp)
})

const copyToClipboard = async () => {
  try {
    await navigator.clipboard.writeText(props.message.content)
    emit('copy', props.message.content)
  } catch (error) {
    console.error('Failed to copy to clipboard:', error)
  }
}

const retryMessage = () => {
  emit('retry', props.message.id)
}

const deleteMessage = () => {
  emit('delete', props.message.id)
}

const toggleExpand = () => {
  isExpanded.value = !isExpanded.value
}

// Auto-scroll to message when it appears
onMounted(async () => {
  await nextTick()
  if (messageRef.value) {
    // 检查用户是否偏好减少动画
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    messageRef.value.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
      block: 'nearest'
    })
  }
})
</script>

<template>
  <div ref="messageRef" :class="bubbleClass">
    <!-- Message Header -->
    <div v-if="showTimestamp || hasToolCalls" class="flex items-center justify-between mb-2 text-xs text-gray-500">
      <div class="flex items-center space-x-2">
        <span v-if="showTimestamp" class="opacity-70">
          {{ timestamp }}
        </span>
        <span v-if="hasToolCalls" class="inline-flex items-center space-x-1">
          <BaseIcon name="tool" class="w-3 h-3" />
          <span>{{ message.metadata?.toolCalls?.length }} tool{{ message.metadata?.toolCalls?.length === 1 ? '' : 's' }}</span>
        </span>
      </div>

      <!-- Message Actions -->
      <div v-if="showActions" class="opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center space-x-1">
        <BaseButton
          variant="ghost"
          size="xs"
          @click="copyToClipboard"
          class="p-1"
          aria-label="复制消息"
        >
          <BaseIcon name="copy" class="w-3 h-3" />
        </BaseButton>

        <BaseButton
          v-if="isAssistant"
          variant="ghost"
          size="xs"
          @click="retryMessage"
          class="p-1"
          aria-label="重试消息"
        >
          <BaseIcon name="refresh-cw" class="w-3 h-3" />
        </BaseButton>

        <BaseButton
          variant="ghost"
          size="xs"
          @click="deleteMessage"
          class="p-1"
          aria-label="删除消息"
        >
          <BaseIcon name="trash-2" class="w-3 h-3" />
        </BaseButton>
      </div>
    </div>

    <!-- Message Content -->
    <div class="relative">
      <!-- Streaming Indicator -->
      <div v-if="isStreaming" class="absolute -top-2 -right-2">
        <div class="w-2 h-2 bg-primary-500 rounded-full animate-pulse"></div>
      </div>

      <!-- Message Text -->
      <div class="prose prose-sm prose-invert max-w-none">
        <!-- 使用插槽内容如果提供，否则使用默认内容 -->
        <slot name="content">
          <div v-html="sanitizedContent" />
        </slot>
      </div>

      <!-- Expand/Collapse Button -->
      <BaseButton
        v-if="shouldShowExpand"
        variant="ghost"
        size="xs"
        @click="toggleExpand"
        class="mt-2 text-primary-400 hover:text-primary-300"
      >
        {{ isExpanded ? 'Show less' : 'Show more' }}
      </BaseButton>
    </div>

    <!-- Tool Calls Display -->
    <div v-if="hasToolCalls" class="mt-3 space-y-2">
      <div
        v-for="(toolCall, index) in message.metadata?.toolCalls"
        :key="toolCall.id || index"
        class="bg-gray-800/50 rounded-lg p-3 border border-gray-700"
      >
        <div class="flex items-center justify-between mb-2">
          <div class="flex items-center space-x-2">
            <BaseIcon name="tool" class="w-4 h-4 text-accent-400" />
            <span class="text-sm font-medium text-gray-200">
              {{ toolCall.name }}
            </span>
            <span
              :class="[
                'text-xs px-2 py-1 rounded-full',
                toolCall.status === 'completed' ? 'bg-green-500/20 text-green-400' :
                toolCall.status === 'failed' ? 'bg-red-500/20 text-red-400' :
                'bg-yellow-500/20 text-yellow-400'
              ]"
            >
              {{ toolCall.status }}
            </span>
          </div>
        </div>

        <div v-if="toolCall.arguments && Object.keys(toolCall.arguments).length > 0" class="text-xs text-gray-400">
          <div class="font-mono bg-gray-900 rounded p-2 mt-1">
            <pre>{{ JSON.stringify(toolCall.arguments, null, 2) }}</pre>
          </div>
        </div>

        <div v-if="toolCall.result" class="text-xs text-gray-300 mt-2">
          <div class="font-medium mb-1">Result:</div>
          <div class="bg-gray-900 rounded p-2">
            <pre>{{ typeof toolCall.result === 'object' ? JSON.stringify(toolCall.result, null, 2) : toolCall.result }}</pre>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.chat-bubble {
  @apply break-words;
}

/* Custom styles for markdown content */
.prose :deep(code) {
  @apply bg-gray-800 px-1 py-0.5 rounded text-sm font-mono;
}

.prose :deep(pre) {
  @apply bg-gray-900 rounded p-3 overflow-x-auto text-sm;
}

.prose :deep(pre code) {
  @apply bg-transparent p-0;
}

.prose :deep(blockquote) {
  @apply border-l-4 border-primary-500 pl-4 italic text-gray-300;
}

.prose :deep(ul), .prose :deep(ol) {
  @apply space-y-1 my-2;
}

.prose :deep(li) {
  @apply ml-4;
}

/* Animation for streaming messages */
@keyframes pulse-border {
  0%, 100% {
    border-color: rgba(59, 130, 246, 0.3);
  }
  50% {
    border-color: rgba(59, 130, 246, 0.6);
  }
}

.border-dashed.border-primary-400\/50 {
  animation: pulse-border 2s ease-in-out infinite;
}
</style>