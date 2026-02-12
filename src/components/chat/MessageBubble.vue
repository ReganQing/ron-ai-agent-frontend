<script setup lang="ts">
import { computed, ref, nextTick, onMounted } from 'vue'
import type { ChatMessage, ToolCall } from '@/types'
import { BaseButton, BaseIcon } from '@/components/ui'
import { timeAgo, truncateText } from '@/utils'
import DOMPurify from 'dompurify'

interface Props {
  message: ChatMessage
  isStreaming?: boolean
  showTimestamp?: boolean
  showActions?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  isStreaming: false,
  showTimestamp: true,
  showActions: true,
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
  const base = 'message-bubble relative group'
  const roleClass = isUser.value ? 'message-bubble-user' : 'message-bubble-ai'
  const streamingClass = props.isStreaming ? 'message-bubble-streaming' : ''
  return [base, roleClass, streamingClass].filter(Boolean).join(' ')
})

const formattedContent = computed(() => {
  if (!props.message.content) return ''
  let content = props.message.content
  content = content.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
  content = content.replace(/\*(.*?)\*/g, '<em>$1</em>')
  content = content.replace(/`(.*?)`/g, '<code class="inline-code">$1</code>')
  content = content.replace(/\n/g, '<br>')
  return content
})

const sanitizedContent = computed(() => {
  const content = formattedContent.value
  const displayContent =
    !isExpanded.value && content.length > 500
      ? truncateText(content.replace(/<[^>]*>/g, ''), 500)
      : content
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

onMounted(async () => {
  await nextTick()
  if (messageRef.value) {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    messageRef.value.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
      block: 'nearest',
    })
  }
})
</script>

<template>
  <div ref="messageRef" :class="bubbleClass">
    <!-- Avatar -->
    <div class="message-avatar" :class="isUser ? 'message-avatar-user' : 'message-avatar-ai'">
      <BaseIcon v-if="isUser" name="user" class="w-4 h-4" />
      <BaseIcon v-else name="bot" class="w-4 h-4" />
    </div>

    <!-- Message Content Container -->
    <div class="message-content-wrapper">
      <!-- Message Header -->
      <div v-if="showTimestamp || hasToolCalls" class="message-header">
        <div class="message-meta">
          <span class="message-role">{{ isUser ? '你' : 'AI' }}</span>
          <span v-if="showTimestamp" class="message-time">{{ timestamp }}</span>
        </div>

        <!-- Message Actions -->
        <div v-if="showActions" class="message-actions">
          <button @click="copyToClipboard" class="action-btn" title="复制">
            <BaseIcon name="copy" class="w-3.5 h-3.5" />
          </button>
          <button v-if="isAssistant" @click="retryMessage" class="action-btn" title="重试">
            <BaseIcon name="refresh-cw" class="w-3.5 h-3.5" />
          </button>
          <button @click="deleteMessage" class="action-btn action-btn-danger" title="删除">
            <BaseIcon name="trash-2" class="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <!-- Message Body -->
      <div class="message-body">
        <!-- Streaming Indicator -->
        <div v-if="isStreaming" class="streaming-indicator">
          <div class="streaming-dot"></div>
        </div>

        <!-- Message Text -->
        <div class="message-text">
          <slot name="content">
            <div v-html="sanitizedContent" />
          </slot>
        </div>

        <!-- Expand/Collapse Button -->
        <button v-if="shouldShowExpand" @click="toggleExpand" class="expand-btn">
          {{ isExpanded ? '收起' : '展开全部' }}
        </button>
      </div>

      <!-- Tool Calls Display -->
      <div v-if="hasToolCalls" class="tool-calls">
        <div
          v-for="(toolCall, index) in message.metadata?.toolCalls"
          :key="toolCall.id || index"
          class="tool-call-item"
        >
          <div class="tool-call-header">
            <BaseIcon name="tool" class="w-4 h-4 text-primary-400" />
            <span class="tool-call-name">{{ toolCall.name }}</span>
            <span class="tool-call-status" :class="`status-${toolCall.status}`">
              {{ toolCall.status }}
            </span>
          </div>
          <div
            v-if="toolCall.arguments && Object.keys(toolCall.arguments).length > 0"
            class="tool-call-args"
          >
            <pre>{{ JSON.stringify(toolCall.arguments, null, 2) }}</pre>
          </div>
          <div v-if="toolCall.result" class="tool-call-result">
            <pre>{{
              typeof toolCall.result === 'object'
                ? JSON.stringify(toolCall.result, null, 2)
                : toolCall.result
            }}</pre>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.message-bubble {
  display: flex;
  gap: 12px;
  max-width: 85%;
  animation: messageIn 0.3s ease-out;
}

.message-bubble-user {
  flex-direction: row-reverse;
  margin-left: auto;
}

.message-bubble-ai {
  flex-direction: row;
  margin-right: auto;
}

/* Avatar Styles */
.message-avatar {
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: 600;
}

.message-avatar-user {
  background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
  color: white;
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3);
}

.message-avatar-ai {
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0.05) 100%);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.8);
}

/* Content Wrapper */
.message-content-wrapper {
  flex: 1;
  min-width: 0;
}

/* Message Header */
.message-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
  gap: 8px;
}

.message-meta {
  display: flex;
  align-items: center;
  gap: 8px;
}

.message-role {
  font-size: 13px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.9);
}

.message-time {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.4);
}

/* Message Actions */
.message-actions {
  display: flex;
  gap: 4px;
  opacity: 0;
  transition: opacity 0.2s ease;
}

.message-bubble:hover .message-actions {
  opacity: 1;
}

.action-btn {
  padding: 6px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.05);
  border: none;
  color: rgba(255, 255, 255, 0.5);
  cursor: pointer;
  transition: all 0.2s ease;
}

.action-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.8);
}

.action-btn-danger:hover {
  background: rgba(239, 68, 68, 0.2);
  color: #ef4444;
}

/* Message Body */
.message-body {
  position: relative;
  padding: 12px 16px;
  border-radius: 16px;
  font-size: 14px;
  line-height: 1.6;
  color: rgba(255, 255, 255, 0.9);
}

.message-bubble-user .message-body {
  background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
  border-bottom-right-radius: 4px;
  box-shadow: 0 4px 16px rgba(59, 130, 246, 0.25);
}

.message-bubble-ai .message-body {
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.08) 0%, rgba(255, 255, 255, 0.04) 100%);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-bottom-left-radius: 4px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.2);
}

/* Streaming Indicator */
.streaming-indicator {
  position: absolute;
  top: -4px;
  right: -4px;
}

.streaming-dot {
  width: 8px;
  height: 8px;
  background: #3b82f6;
  border-radius: 50%;
  animation: pulse 1.5s ease-in-out infinite;
}

/* Message Text */
.message-text {
  word-break: break-word;
}

.message-text :deep(strong) {
  font-weight: 600;
  color: rgba(255, 255, 255, 0.95);
}

.message-text :deep(em) {
  font-style: italic;
  color: rgba(255, 255, 255, 0.85);
}

.message-text :deep(.inline-code) {
  padding: 2px 6px;
  background: rgba(0, 0, 0, 0.2);
  border-radius: 4px;
  font-family: 'JetBrains Mono', monospace;
  font-size: 13px;
}

.message-bubble-user .message-text :deep(.inline-code) {
  background: rgba(255, 255, 255, 0.15);
}

/* Expand Button */
.expand-btn {
  margin-top: 8px;
  padding: 4px 12px;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.6);
  background: rgba(255, 255, 255, 0.05);
  border: none;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.expand-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.8);
}

/* Tool Calls */
.tool-calls {
  margin-top: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.tool-call-item {
  padding: 12px;
  background: rgba(0, 0, 0, 0.2);
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.05);
}

.tool-call-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.tool-call-name {
  font-size: 13px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.9);
}

.tool-call-status {
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 10px;
  text-transform: capitalize;
}

.status-completed {
  background: rgba(34, 197, 94, 0.2);
  color: #22c55e;
}

.status-running {
  background: rgba(59, 130, 246, 0.2);
  color: #3b82f6;
}

.status-pending {
  background: rgba(234, 179, 8, 0.2);
  color: #eab308;
}

.status-failed {
  background: rgba(239, 68, 68, 0.2);
  color: #ef4444;
}

.tool-call-args,
.tool-call-result {
  font-size: 12px;
  font-family: 'JetBrains Mono', monospace;
  color: rgba(255, 255, 255, 0.7);
  background: rgba(0, 0, 0, 0.3);
  padding: 8px;
  border-radius: 6px;
  overflow-x: auto;
  margin-top: 8px;
}

.tool-call-args pre,
.tool-call-result pre {
  margin: 0;
  white-space: pre-wrap;
  word-break: break-all;
}

/* Animations */
@keyframes messageIn {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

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

/* Streaming Animation */
.message-bubble-streaming .message-body {
  animation: glow 2s ease-in-out infinite;
}

@keyframes glow {
  0%,
  100% {
    box-shadow: 0 4px 16px rgba(59, 130, 246, 0.2);
  }
  50% {
    box-shadow: 0 4px 24px rgba(59, 130, 246, 0.4);
  }
}

/* Responsive */
@media (max-width: 768px) {
  .message-bubble {
    max-width: 90%;
  }

  .message-avatar {
    width: 32px;
    height: 32px;
  }

  .message-body {
    padding: 10px 14px;
    font-size: 13px;
  }
}

/* Reduced Motion */
@media (prefers-reduced-motion: reduce) {
  .message-bubble {
    animation: none;
  }

  .streaming-dot {
    animation: none;
  }

  .message-bubble-streaming .message-body {
    animation: none;
  }
}
</style>
