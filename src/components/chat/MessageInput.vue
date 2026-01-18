<script setup lang="ts">
import { ref, computed, nextTick, onMounted, onUnmounted } from 'vue'
import { BaseButton, BaseIcon } from '@/components/ui'
import { useGsapAnimations } from '@/composables/useGsapAnimations'

/**
 * MessageInput 组件
 * 支持输入验证、自动调整大小、语音输入等功能的聊天输入框
 */
interface Props {
  disabled?: boolean
  placeholder?: string
  maxLength?: number
  autoFocus?: boolean
  isLoading?: boolean
  voiceEnabled?: boolean
  isVoiceSupported?: boolean
  animationsEnabled?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  disabled: false,
  placeholder: '输入您的消息…',
  maxLength: 4000,
  autoFocus: false,
  isLoading: false,
  voiceEnabled: false,
  isVoiceSupported: false,
  animationsEnabled: true
})

const emit = defineEmits<{
  send: [message: string]
  typing: [isTyping: boolean]
  startVoiceRecording: []
  stopVoiceRecording: []
  paste: [text: string]
  validationError: [error: string]
}>()

// GSAP animations
const { scaleIn, slideIn } = useGsapAnimations()

const message = ref('')
const textareaRef = ref<HTMLTextAreaElement>()
const isComposing = ref(false)
const isRecording = ref(false)
const isVoiceListening = ref(false)
const validationError = ref<string | null>(null)

// 输入验证规则
const validationRules = {
  minLength: 1,
  maxLength: 4000,
  maxRepeatedChars: 10, // 防止重复字符
  maxLines: 50, // 最大行数
  forbiddenPatterns: [
    // 可以添加禁止的模式（如恶意脚本）
  ]
}

// 验证输入内容
const validateInput = (input: string): { valid: boolean; error?: string } => {
  // 检查最小长度
  if (input.trim().length < validationRules.minLength) {
    return { valid: false, error: '消息不能为空' }
  }

  // 检查最大长度
  if (input.length > validationRules.maxLength) {
    return { valid: false, error: `消息不能超过 ${validationRules.maxLength} 个字符` }
  }

  // 检查重复字符
  const repeatedCharMatch = input.match(/(.)\1{10,}/g)
  if (repeatedCharMatch) {
    return { valid: false, error: '消息包含过多重复字符' }
  }

  // 检查行数
  const lines = input.split('\n')
  if (lines.length > validationRules.maxLines) {
    return { valid: false, error: `消息不能超过 ${validationRules.maxLines} 行` }
  }

  // 检查是否只包含空格和换行
  if (!input.trim()) {
    return { valid: false, error: '消息不能只包含空格' }
  }

  return { valid: true }
}

const isSendDisabled = computed(() => {
  return (
    props.disabled ||
    !message.value.trim() ||
    props.isLoading ||
    (isRecording.value && !isVoiceListening.value)
  )
})

const isInputDisabled = computed(() => {
  return props.disabled || props.isLoading
})

const canSend = computed(() => {
  return message.value.trim().length > 0 && !props.disabled && !validationError.value
})

const characterCount = computed(() => {
  return message.value.length
})

const remainingCharacters = computed(() => {
  return props.maxLength - characterCount.value
})

const isNearLimit = computed(() => {
  return remainingCharacters.value <= 100
})

const isAtLimit = computed(() => {
  return remainingCharacters.value <= 0
})

// Auto-resize textarea
const resizeTextarea = () => {
  const textarea = textareaRef.value
  if (!textarea) return

  textarea.style.height = 'auto'
  textarea.style.height = Math.min(textarea.scrollHeight, 200) + 'px'
}

// Handle input changes with validation
const handleInput = (event: Event) => {
  const target = event.target as HTMLTextAreaElement
  message.value = target.value

  // 实时验证
  if (message.value.trim().length > 0) {
    const validation = validateInput(message.value)
    if (!validation.valid) {
      validationError.value = validation.error || '输入无效'
      emit('validationError', validationError.value)
    } else {
      validationError.value = null
    }
  } else {
    validationError.value = null
  }

  resizeTextarea()
  emit('typing', message.value.trim().length > 0)
}

// Handle keydown events (local scope only)
const handleKeydown = (event: KeyboardEvent) => {
  // Only handle events when textarea is focused to avoid conflicts
  if (document.activeElement !== textareaRef.value) return

  // Enter to send message
  if (event.key === 'Enter' && !event.shiftKey && !isComposing.value) {
    event.preventDefault()
    event.stopPropagation()
    event.stopImmediatePropagation()
    sendMessage(event)
    return
  }

  // Escape to clear message
  if (event.key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    clearMessage()
    return
  }

  // Ctrl/Cmd + K to clear (avoid conflict with browser shortcuts)
  if ((event.ctrlKey || event.metaKey) && event.key === 'k') {
    event.preventDefault()
    event.stopPropagation()
    clearMessage()
    return
  }

  // Ctrl/Cmd + Shift + V for voice (avoid conflict with browser paste)
  if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key === 'V') {
    event.preventDefault()
    event.stopPropagation()
    if (!isRecording.value) {
      startVoiceRecording()
    } else {
      stopVoiceRecording()
    }
    return
  }
}

// Handle composition events (for IME input)
const handleCompositionStart = () => {
  isComposing.value = true
}

const handleCompositionEnd = () => {
  isComposing.value = false
}

// Send message with validation
const sendMessage = async (event?: Event) => {
  if (isSendDisabled.value || validationError.value) return

  const trimmedMessage = message.value.trim()
  if (!trimmedMessage) return

  // 验证消息
  const validation = validateInput(trimmedMessage)
  if (!validation.valid) {
    validationError.value = validation.error || '输入无效'
    emit('validationError', validationError.value)

    // 抖动动画提示错误
    if (props.animationsEnabled && textareaRef.value) {
      const textarea = textareaRef.value
      textarea.animate([
        { transform: 'translateX(0)' },
        { transform: 'translateX(-5px)' },
        { transform: 'translateX(5px)' },
        { transform: 'translateX(-5px)' },
        { transform: 'translateX(0)' }
      ], {
        duration: 300,
        easing: 'ease-in-out'
      })
    }

    return
  }

  // 防止事件冒泡和默认行为
  if (event) {
    event.preventDefault()
    event.stopPropagation()
  }

  // Animate send button if enabled
  if (props.animationsEnabled && textareaRef.value) {
    scaleIn(textareaRef.value, { duration: 0.2, scale: 0.95 })
  }

  emit('send', trimmedMessage)
  clearMessage()
  validationError.value = null
}

// Clear message
const clearMessage = () => {
  message.value = ''
  resizeTextarea()
  emit('typing', false)
}

// Voice recording
const startVoiceRecording = async () => {
  if (!props.isVoiceSupported) {
    console.warn('Voice recording not supported')
    return
  }

  isRecording.value = true
  isVoiceListening.value = true
  emit('startVoiceRecording')
}

const stopVoiceRecording = () => {
  isRecording.value = false
  isVoiceListening.value = false
  emit('stopVoiceRecording')
}

// Insert emoji (placeholder for future emoji picker)
const insertEmoji = (emoji: string) => {
  const textarea = textareaRef.value
  if (!textarea) return

  const start = textarea.selectionStart
  const end = textarea.selectionEnd
  const text = message.value

  message.value = text.substring(0, start) + emoji + text.substring(end)

  nextTick(() => {
    textarea.selectionStart = textarea.selectionEnd = start + emoji.length
    textarea.focus()
    resizeTextarea()
  })
}

// Handle paste events with validation and sanitization
const handlePaste = (event: ClipboardEvent) => {
  event.preventDefault()

  const text = event.clipboardData?.getData('text/plain')
  if (!text) return

  // 清理和验证粘贴的文本
  const cleanText = text
    .replace(/\r\n/g, '\n') // 统一换行符
    .replace(/\t/g, '  ') // 将制表符转换为2个空格
    .trim()

  // 计算粘贴后的总长度
  const newMessage = message.value + cleanText

  // 验证：检查是否会超过最大长度
  if (newMessage.length > props.maxLength) {
    // 截断超长的内容
    const remaining = props.maxLength - message.value.length
    const truncatedText = cleanText.substring(0, Math.max(0, remaining))
    message.value += truncatedText

    // 显示警告
    const warning = `内容已截断至${props.maxLength}个字符（最大长度限制）`
    validationError.value = warning
    emit('validationError', warning)

    // 确保最终长度不超过限制
    if (message.value.length > props.maxLength) {
      message.value = message.value.substring(0, props.maxLength)
    }
  } else {
    message.value += cleanText

    // 清除之前的验证错误（如果有）
    if (validationError.value) {
      validationError.value = null
    }
  }

  resizeTextarea()
  emit('paste', cleanText)

  // 触发严格验证
  const validation = validateInput(message.value)
  if (!validation.valid) {
    validationError.value = validation.error || '输入无效'
    emit('validationError', validationError.value)
  }
}

// Lifecycle
onMounted(() => {
  // Auto-focus if requested
  if (props.autoFocus && textareaRef.value) {
    textareaRef.value.focus()
  }

  // Animate input entrance if enabled
  if (props.animationsEnabled && textareaRef.value) {
    nextTick(() => {
      slideIn(textareaRef.value!, 'up', { duration: 0.6, delay: 0.3 })
    })
  }
})

onUnmounted(() => {
  if (isRecording.value) {
    stopVoiceRecording()
  }
})
</script>

<template>
  <div class="message-input-container bg-gray-900 border-t border-gray-800 p-4">
    <!-- Character Counter (shown when near limit) -->
    <div
      v-if="isNearLimit"
      class="mb-2 text-xs text-right"
      :class="[isAtLimit ? 'text-red-400' : 'text-yellow-400']"
    >
      {{ remainingCharacters }} characters remaining
    </div>

    <!-- Input Container -->
    <div class="relative flex items-end space-x-2">
      <!-- Textarea -->
      <div class="flex-1 relative">
        <textarea
          ref="textareaRef"
          :value="message"
          :placeholder="placeholder"
          :disabled="isInputDisabled"
          :maxlength="maxLength"
          name="message-input"
          autocomplete="off"
          spellcheck="false"
          data-testid="message-input"
          aria-label="输入聊天消息"
          class="w-full min-h-[44px] max-h-[200px] px-4 py-3 pr-12 bg-gray-800 border border-gray-700 rounded-lg text-gray-100 placeholder-gray-400 resize-none focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
          :class="{
            'border-primary-500 ring-1 ring-primary-500': isRecording,
            'border-yellow-500': isNearLimit && !isAtLimit,
            'border-red-500': isAtLimit,
          }"
          rows="1"
          @input="handleInput"
          @keydown="handleKeydown"
          @compositionstart="handleCompositionStart"
          @compositionend="handleCompositionEnd"
          @paste="handlePaste"
        />

        <!-- Voice Recording Indicator -->
        <div v-if="isRecording" class="absolute bottom-3 right-3 flex items-center space-x-1">
          <div class="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
          <span class="text-xs text-red-400">Recording…</span>
        </div>

        <!-- Character Count (always visible) -->
        <div
          v-if="maxLength"
          class="absolute bottom-3 right-3 text-xs text-gray-500"
          :class="{
            'text-yellow-400': isNearLimit && !isAtLimit,
            'text-red-400': isAtLimit,
            hidden: isRecording,
          }"
        >
          {{ characterCount }}/{{ maxLength }}
        </div>
      </div>

      <!-- Action Buttons -->
      <div class="flex items-center space-x-2">
        <!-- Voice Button -->
        <BaseButton
          v-if="voiceEnabled && isVoiceSupported"
          variant="ghost"
          size="sm"
          :disabled="disabled"
          :class="{
            'text-red-400 hover:text-red-300': isRecording,
            'text-gray-400 hover:text-gray-300': !isRecording,
          }"
          @click="isRecording ? stopVoiceRecording() : startVoiceRecording()"
          :aria-label="isRecording ? '停止录音' : '开始语音录音'"
          data-testid="voice-button"
        >
          <BaseIcon :name="isRecording ? 'mic-off' : 'mic'" class="w-5 h-5" />
        </BaseButton>

        <!-- Clear Button -->
        <BaseButton
          v-if="message.length > 0"
          variant="ghost"
          size="sm"
          @click="clearMessage"
          aria-label="清除消息"
          data-testid="clear-button"
        >
          <BaseIcon name="x" class="w-5 h-5" />
        </BaseButton>

        <!-- Send Button -->
        <BaseButton
          variant="primary"
          size="sm"
          :disabled="isSendDisabled"
          @click.stop="sendMessage($event)"
          :aria-label="isSendDisabled ? '加载中无法发送' : '发送消息'"
          data-testid="send-button"
        >
          <BaseIcon
            :name="isLoading ? 'loader' : 'send'"
            :class="{
              'animate-spin': isLoading,
            }"
            class="w-5 h-5"
          />
        </BaseButton>
      </div>
    </div>

    <!-- Voice Settings Hint -->
    <div
      v-if="voiceEnabled && !isVoiceSupported"
      class="mt-2 text-xs text-yellow-400"
    >
      <BaseIcon name="info" class="w-3 h-3 inline mr-1" />
      Voice recording is not supported in your browser
    </div>

    <!-- Keyboard Shortcuts Hint -->
    <div class="mt-2 text-xs text-gray-500 flex items-center space-x-4">
      <span><kbd class="px-1 py-0.5 bg-gray-800 rounded">Enter</kbd> to send</span>
      <span
        ><kbd class="px-1 py-0.5 bg-gray-800 rounded">Shift</kbd> +
        <kbd class="px-1 py-0.5 bg-gray-800 rounded">Enter</kbd> for new line</span
      >
      <span v-if="voiceEnabled">
        <kbd class="px-1 py-0.5 bg-gray-800 rounded">Ctrl</kbd> +
        <kbd class="px-1 py-0.5 bg-gray-800 rounded">Shift</kbd> +
        <kbd class="px-1 py-0.5 bg-gray-800 rounded">V</kbd> for voice
      </span>
    </div>
  </div>
</template>

<style scoped>
.message-input-container {
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}

/* Custom scrollbar for textarea */
textarea::-webkit-scrollbar {
  width: 6px;
}

textarea::-webkit-scrollbar-track {
  background: transparent;
}

textarea::-webkit-scrollbar-thumb {
  background: #475569;
  border-radius: 3px;
}

textarea::-webkit-scrollbar-thumb:hover {
  background: #64748b;
}

/* Voice recording animation */
@keyframes pulse-red {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.5;
  }
}

.animate-pulse-red {
  animation: pulse-red 1.5s ease-in-out infinite;
}

/* Focus styles */
textarea:focus {
  outline: none;
}

/* Disabled styles */
textarea:disabled {
  cursor: not-allowed;
}
</style>
