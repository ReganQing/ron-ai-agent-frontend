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
  animationsEnabled: true,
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
  ],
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
      textarea.animate(
        [
          { transform: 'translateX(0)' },
          { transform: 'translateX(-5px)' },
          { transform: 'translateX(5px)' },
          { transform: 'translateX(-5px)' },
          { transform: 'translateX(0)' },
        ],
        {
          duration: 300,
          easing: 'ease-in-out',
        },
      )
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
  <div class="message-input-container">
    <!-- Character Counter -->
    <Transition name="fade">
      <div v-if="isNearLimit" class="character-counter" :class="{ 'at-limit': isAtLimit }">
        {{ remainingCharacters }} 字符剩余
      </div>
    </Transition>

    <!-- Input Container -->
    <div class="input-wrapper">
      <!-- Textarea -->
      <div class="textarea-container">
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
          class="message-textarea"
          :class="{
            recording: isRecording,
            'near-limit': isNearLimit && !isAtLimit,
            'at-limit': isAtLimit,
          }"
          rows="1"
          @input="handleInput"
          @keydown="handleKeydown"
          @compositionstart="handleCompositionStart"
          @compositionend="handleCompositionEnd"
          @paste="handlePaste"
        />

        <!-- Voice Recording Indicator -->
        <Transition name="fade">
          <div v-if="isRecording" class="recording-indicator">
            <div class="recording-dot"></div>
            <span>录音中...</span>
          </div>
        </Transition>

        <!-- Character Count -->
        <Transition name="fade">
          <div
            v-if="maxLength && !isRecording"
            class="character-count"
            :class="{
              'near-limit': isNearLimit && !isAtLimit,
              'at-limit': isAtLimit,
            }"
          >
            {{ characterCount }}/{{ maxLength }}
          </div>
        </Transition>
      </div>

      <!-- Action Buttons -->
      <div class="action-buttons">
        <!-- Voice Button -->
        <Transition name="fade">
          <button
            v-if="voiceEnabled && isVoiceSupported"
            class="action-btn"
            :class="{ recording: isRecording }"
            :disabled="disabled"
            @click="isRecording ? stopVoiceRecording() : startVoiceRecording()"
            :aria-label="isRecording ? '停止录音' : '开始语音录音'"
            data-testid="voice-button"
          >
            <BaseIcon :name="isRecording ? 'mic-off' : 'mic'" class="w-5 h-5" />
          </button>
        </Transition>

        <!-- Clear Button -->
        <Transition name="fade">
          <button
            v-if="message.length > 0"
            class="action-btn"
            @click="clearMessage"
            aria-label="清除消息"
            data-testid="clear-button"
          >
            <BaseIcon name="x" class="w-5 h-5" />
          </button>
        </Transition>

        <!-- Send Button -->
        <button
          class="send-btn"
          :disabled="isSendDisabled"
          @click.stop="sendMessage($event)"
          :aria-label="isSendDisabled ? '加载中无法发送' : '发送消息'"
          data-testid="send-button"
        >
          <BaseIcon
            :name="isLoading ? 'loader' : 'send'"
            :class="{ 'animate-spin': isLoading }"
            class="w-5 h-5"
          />
        </button>
      </div>
    </div>

    <!-- Voice Settings Hint -->
    <Transition name="fade">
      <div v-if="voiceEnabled && !isVoiceSupported" class="voice-hint">
        <BaseIcon name="info" class="w-3 h-3" />
        <span>您的浏览器不支持语音录制</span>
      </div>
    </Transition>

    <!-- Keyboard Shortcuts Hint -->
    <div class="shortcuts-hint">
      <span><kbd>Enter</kbd> 发送</span>
      <span><kbd>Shift</kbd> + <kbd>Enter</kbd> 换行</span>
      <span v-if="voiceEnabled"> <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>V</kbd> 语音 </span>
    </div>
  </div>
</template>

<style scoped>
.message-input-container {
  padding: 16px 20px;
}

/* Character Counter */
.character-counter {
  text-align: right;
  font-size: 12px;
  color: rgba(234, 179, 8, 0.8);
  margin-bottom: 8px;
  transition: color 0.2s ease;
}

.character-counter.at-limit {
  color: rgba(239, 68, 68, 0.9);
}

/* Input Wrapper */
.input-wrapper {
  display: flex;
  align-items: flex-end;
  gap: 12px;
}

/* Textarea Container */
.textarea-container {
  flex: 1;
  position: relative;
}

/* Message Textarea */
.message-textarea {
  width: 100%;
  min-height: 48px;
  max-height: 200px;
  padding: 14px 16px;
  padding-right: 80px;
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.06) 0%, rgba(255, 255, 255, 0.02) 100%);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 16px;
  color: rgba(255, 255, 255, 0.9);
  font-size: 14px;
  line-height: 1.5;
  resize: none;
  transition: all 0.2s ease;
}

.message-textarea::placeholder {
  color: rgba(255, 255, 255, 0.4);
}

.message-textarea:focus {
  outline: none;
  border-color: rgba(59, 130, 246, 0.5);
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.15);
}

.message-textarea:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.message-textarea.recording {
  border-color: rgba(239, 68, 68, 0.5);
  box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.15);
}

.message-textarea.near-limit {
  border-color: rgba(234, 179, 8, 0.5);
}

.message-textarea.at-limit {
  border-color: rgba(239, 68, 68, 0.5);
}

/* Recording Indicator */
.recording-indicator {
  position: absolute;
  bottom: 14px;
  right: 16px;
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: rgba(239, 68, 68, 0.9);
}

.recording-dot {
  width: 8px;
  height: 8px;
  background: #ef4444;
  border-radius: 50%;
  animation: pulse 1.5s ease-in-out infinite;
}

/* Character Count */
.character-count {
  position: absolute;
  bottom: 14px;
  right: 16px;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.4);
  transition: color 0.2s ease;
}

.character-count.near-limit {
  color: rgba(234, 179, 8, 0.8);
}

.character-count.at-limit {
  color: rgba(239, 68, 68, 0.9);
}

/* Action Buttons */
.action-buttons {
  display: flex;
  align-items: center;
  gap: 8px;
}

.action-btn {
  width: 44px;
  height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  color: rgba(255, 255, 255, 0.6);
  cursor: pointer;
  transition: all 0.2s ease;
}

.action-btn:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.9);
}

.action-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.action-btn.recording {
  background: rgba(239, 68, 68, 0.2);
  border-color: rgba(239, 68, 68, 0.3);
  color: #ef4444;
}

/* Send Button */
.send-btn {
  width: 44px;
  height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
  border: none;
  border-radius: 12px;
  color: white;
  cursor: pointer;
  transition: all 0.2s ease;
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3);
}

.send-btn:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 6px 16px rgba(59, 130, 246, 0.4);
}

.send-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  transform: none;
  box-shadow: none;
}

/* Voice Hint */
.voice-hint {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 10px;
  font-size: 12px;
  color: rgba(234, 179, 8, 0.8);
}

/* Shortcuts Hint */
.shortcuts-hint {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-top: 10px;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.4);
}

.shortcuts-hint kbd {
  padding: 2px 6px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 4px;
  font-family: inherit;
  font-size: 11px;
}

/* Custom Scrollbar */
.message-textarea::-webkit-scrollbar {
  width: 6px;
}

.message-textarea::-webkit-scrollbar-track {
  background: transparent;
}

.message-textarea::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 3px;
}

.message-textarea::-webkit-scrollbar-thumb:hover {
  background: rgba(255, 255, 255, 0.2);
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

.animate-spin {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

/* Fade Transition */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* Responsive */
@media (max-width: 768px) {
  .message-input-container {
    padding: 12px 16px;
  }

  .message-textarea {
    padding: 12px 14px;
    padding-right: 70px;
    font-size: 13px;
  }

  .action-btn,
  .send-btn {
    width: 40px;
    height: 40px;
  }

  .shortcuts-hint {
    display: none;
  }
}

/* Reduced Motion */
@media (prefers-reduced-motion: reduce) {
  .recording-dot {
    animation: none;
  }

  .animate-spin {
    animation: none;
  }

  .message-textarea,
  .action-btn,
  .send-btn {
    transition: none;
  }
}
</style>
