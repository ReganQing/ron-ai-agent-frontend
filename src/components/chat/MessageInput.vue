<script setup lang="ts">
import { ref, computed, nextTick, onMounted, onUnmounted } from 'vue'
import { useChatStore, useSettingsStore, useUIStore } from '@/stores'
import { BaseButton, BaseInput, BaseIcon } from '@/components/ui'
import { voiceService } from '@/services'
import { useGsapAnimations } from '@/composables/useGsapAnimations'

interface Props {
  disabled?: boolean
  placeholder?: string
  maxLength?: number
  autoFocus?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  disabled: false,
  placeholder: 'Type your message...',
  maxLength: 4000,
  autoFocus: false,
})

const emit = defineEmits<{
  send: [message: string]
  typing: [isTyping: boolean]
}>()

const chatStore = useChatStore()
const settingsStore = useSettingsStore()
const uiStore = useUIStore()

// GSAP animations
const { scaleIn, fadeIn, slideIn } = useGsapAnimations()

const message = ref('')
const textareaRef = ref<HTMLTextAreaElement>()
const isComposing = ref(false)
const isRecording = ref(false)
const isVoiceSupported = ref(false)
const isVoiceListening = ref(false)

const isSendDisabled = computed(() => {
  return (
    isInputDisabled.value ||
    !message.value.trim() ||
    chatStore.isLoading === 'loading' ||
    (isRecording.value && !isVoiceListening.value)
  )
})

const isInputDisabled = computed(() => {
  return props.disabled
})

const canSend = computed(() => {
  return message.value.trim().length > 0 && !props.disabled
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

// Handle input changes
const handleInput = (event: Event) => {
  const target = event.target as HTMLTextAreaElement
  message.value = target.value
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
    sendMessage()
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

// Send message
const sendMessage = async () => {
  if (isSendDisabled.value) return

  const trimmedMessage = message.value.trim()
  if (!trimmedMessage) return

  // Animate send button if enabled
  if (settingsStore.animationsEnabled && textareaRef.value) {
    scaleIn(textareaRef.value, { duration: 0.2, scale: 0.95 })
  }

  emit('send', trimmedMessage)
  clearMessage()
}

// Clear message
const clearMessage = () => {
  message.value = ''
  resizeTextarea()
  emit('typing', false)
}

// Voice recording
const startVoiceRecording = async () => {
  if (!isVoiceSupported.value) {
    uiStore.showError(
      'Voice recording not supported',
      'Your browser does not support voice recording.',
    )
    return
  }

  try {
    isRecording.value = true
    isVoiceListening.value = true

    await voiceService.startListening(
      settingsStore.voiceSettings.language,
      (result) => {
        if (result.isFinal) {
          message.value = result.transcript
          resizeTextarea()

          // Emit voice command event
          const event = new CustomEvent('voice-result', {
            detail: { text: result.transcript, confidence: result.confidence },
          })
          window.dispatchEvent(event)
        }
      },
      (error) => {
        uiStore.showError('Voice recording failed', error)
        stopVoiceRecording()
      },
      () => {
        // Recording started
        console.log('Voice recording started')
      },
      () => {
        // Recording ended
        stopVoiceRecording()
      },
    )
  } catch (error) {
    console.error('Failed to start voice recording:', error)
    uiStore.showError(
      'Voice recording failed',
      error instanceof Error ? error.message : 'Unknown error',
    )
    stopVoiceRecording()
  }
}

const stopVoiceRecording = () => {
  isRecording.value = false
  isVoiceListening.value = false
  voiceService.stopListening()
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

// Handle paste events
const handlePaste = (event: ClipboardEvent) => {
  const text = event.clipboardData?.getData('text/plain')
  if (text) {
    const maxLength = props.maxLength
    const currentLength = message.value.length
    const availableSpace = maxLength - currentLength

    if (text.length > availableSpace) {
      event.preventDefault()
      message.value += text.substring(0, availableSpace)
      uiStore.showWarning('Message truncated', `Maximum length is ${maxLength} characters.`)
    }
  }
}

// Lifecycle
onMounted(() => {
  // Check voice support
  isVoiceSupported.value = voiceService.isVoiceSupported()

  // Auto-focus if requested
  if (props.autoFocus && textareaRef.value) {
    textareaRef.value.focus()
  }

  // Animate input entrance if enabled
  if (settingsStore.animationsEnabled && textareaRef.value) {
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
  <div class="message-input-container bg-secondary-800 border-t border-secondary-700 p-4">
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
          class="w-full min-h-[44px] max-h-[200px] px-4 py-3 pr-12 bg-secondary-700 border border-secondary-600 rounded-lg text-secondary-100 placeholder-secondary-400 resize-none focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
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
          <span class="text-xs text-red-400">Recording...</span>
        </div>

        <!-- Character Count (always visible) -->
        <div
          v-if="maxLength"
          class="absolute bottom-3 right-3 text-xs text-secondary-500"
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
          v-if="settingsStore.voiceSettings.enabled && isVoiceSupported"
          variant="ghost"
          size="sm"
          :disabled="isInputDisabled"
          :class="{
            'text-red-400 hover:text-red-300': isRecording,
            'text-secondary-400 hover:text-secondary-300': !isRecording,
          }"
          @click="isRecording ? stopVoiceRecording() : startVoiceRecording()"
          :aria-label="isRecording ? 'Stop recording' : 'Start voice recording'"
        >
          <BaseIcon :name="isRecording ? 'mic-off' : 'mic'" class="w-5 h-5" />
        </BaseButton>

        <!-- Clear Button -->
        <BaseButton
          v-if="message.length > 0"
          variant="ghost"
          size="sm"
          @click="clearMessage"
          aria-label="Clear message"
        >
          <BaseIcon name="x" class="w-5 h-5" />
        </BaseButton>

        <!-- Send Button -->
        <BaseButton
          variant="primary"
          size="sm"
          :disabled="isSendDisabled"
          @click="sendMessage"
          aria-label="Send message"
        >
          <BaseIcon
            :name="chatStore.isLoading === 'loading' ? 'loader' : 'send'"
            :class="{
              'animate-spin': chatStore.isLoading === 'loading',
            }"
            class="w-5 h-5"
          />
        </BaseButton>
      </div>
    </div>

    <!-- Voice Settings Hint -->
    <div
      v-if="settingsStore.voiceSettings.enabled && !isVoiceSupported"
      class="mt-2 text-xs text-yellow-400"
    >
      <BaseIcon name="info" class="w-3 h-3 inline mr-1" />
      Voice recording is not supported in your browser
    </div>

    <!-- Keyboard Shortcuts Hint -->
    <div class="mt-2 text-xs text-secondary-500 flex items-center space-x-4">
      <span><kbd class="px-1 py-0.5 bg-secondary-700 rounded">Enter</kbd> to send</span>
      <span
        ><kbd class="px-1 py-0.5 bg-secondary-700 rounded">Shift</kbd> +
        <kbd class="px-1 py-0.5 bg-secondary-700 rounded">Enter</kbd> for new line</span
      >
      <span v-if="settingsStore.voiceSettings.enabled">
        <kbd class="px-1 py-0.5 bg-secondary-700 rounded">Ctrl</kbd> +
        <kbd class="px-1 py-0.5 bg-secondary-700 rounded">Shift</kbd> +
        <kbd class="px-1 py-0.5 bg-secondary-700 rounded">V</kbd> for voice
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
