<script setup lang="ts">
import { computed, ref, nextTick, onMounted } from 'vue'
import type { ChatMessage, ToolCall } from '@/types'
import { BaseButton, BaseIcon } from '@/components/ui'
import { timeAgo, truncateText } from '@/utils'

interface Props {
  message: ChatMessage
  isStreaming?: boolean
  showTimestamp?: boolean
  showActions?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  isStreaming: false,
  showTimestamp: true,
  showActions: true
})

const emit = defineEmits<{
  copy: [content: string]
  retry: [messageId: string]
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
  content = content.replace(/`(.*?)`/g, '<code class="bg-secondary-700 px-1 py-0.5 rounded text-sm">$1</code>')

  // Handle newlines
  content = content.replace(/\n/g, '<br>')

  return content
})

const displayedContent = computed(() => {
  const content = formattedContent.value
  if (!isExpanded.value && content.length > 500) {
    return truncateText(content.replace(/<[^>]*>/g, ''), 500)
  }
  return content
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
    messageRef.value.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }
})
</script>

<template>
  <div ref="messageRef" :class="bubbleClass">
    <!-- Message Header -->
    <div v-if="showTimestamp || hasToolCalls" class="flex items-center justify-between mb-2 text-xs text-secondary-500">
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
          aria-label="Copy message"
        >
          <BaseIcon name="copy" class="w-3 h-3" />
        </BaseButton>

        <BaseButton
          v-if="isAssistant"
          variant="ghost"
          size="xs"
          @click="retryMessage"
          class="p-1"
          aria-label="Retry message"
        >
          <BaseIcon name="refresh-cw" class="w-3 h-3" />
        </BaseButton>

        <BaseButton
          variant="ghost"
          size="xs"
          @click="deleteMessage"
          class="p-1"
          aria-label="Delete message"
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
          <div v-html="displayedContent" />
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
        class="bg-secondary-700/50 rounded-lg p-3 border border-secondary-600"
      >
        <div class="flex items-center justify-between mb-2">
          <div class="flex items-center space-x-2">
            <BaseIcon name="tool" class="w-4 h-4 text-accent-400" />
            <span class="text-sm font-medium text-secondary-200">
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

        <div v-if="toolCall.arguments && Object.keys(toolCall.arguments).length > 0" class="text-xs text-secondary-400">
          <div class="font-mono bg-secondary-800 rounded p-2 mt-1">
            <pre>{{ JSON.stringify(toolCall.arguments, null, 2) }}</pre>
          </div>
        </div>

        <div v-if="toolCall.result" class="text-xs text-secondary-300 mt-2">
          <div class="font-medium mb-1">Result:</div>
          <div class="bg-secondary-800 rounded p-2">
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
  @apply bg-secondary-700 px-1 py-0.5 rounded text-sm font-mono;
}

.prose :deep(pre) {
  @apply bg-secondary-800 rounded p-3 overflow-x-auto text-sm;
}

.prose :deep(pre code) {
  @apply bg-transparent p-0;
}

.prose :deep(blockquote) {
  @apply border-l-4 border-primary-500 pl-4 italic text-secondary-300;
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