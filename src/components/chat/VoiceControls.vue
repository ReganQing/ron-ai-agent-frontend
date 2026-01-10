<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, readonly } from 'vue'
import { useSettingsStore, useUIStore } from '@/stores'
import { voiceService } from '@/services'
import { BaseButton, BaseIcon } from '@/components/ui'

interface Props {
  disabled?: boolean
  compact?: boolean
  showSettings?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  disabled: false,
  compact: false,
  showSettings: true
})

const settingsStore = useSettingsStore()
const uiStore = useUIStore()

// Voice state
const isListening = ref(false)
const isSpeaking = ref(false)
const isSupported = ref(false)
const hasPermission = ref(false)
const listeningTime = ref(0)
let listeningInterval: number | null = null

// Computed properties
const voiceStatus = computed(() => {
  if (!isSupported.value) return 'not_supported'
  if (!hasPermission.value) return 'permission_denied'
  if (isListening.value) return 'listening'
  if (isSpeaking.value) return 'speaking'
  return 'ready'
})

const statusColor = computed(() => {
  switch (voiceStatus.value) {
    case 'not_supported': return 'text-gray-500'
    case 'permission_denied': return 'text-red-500'
    case 'listening': return 'text-red-500 animate-pulse'
    case 'speaking': return 'text-green-500'
    case 'ready': return 'text-primary-400'
    default: return 'text-secondary-400'
  }
})

const statusIcon = computed(() => {
  switch (voiceStatus.value) {
    case 'not_supported': return 'mic-off'
    case 'permission_denied': return 'shield-x'
    case 'listening': return 'mic'
    case 'speaking': return 'volume-2'
    case 'ready': return 'mic'
    default: return 'mic'
  }
})

const statusText = computed(() => {
  switch (voiceStatus.value) {
    case 'not_supported': return 'Voice not supported'
    case 'permission_denied': return 'Microphone permission denied'
    case 'listening': return `Listening... ${Math.floor(listeningTime.value)}s`
    case 'speaking': return 'Speaking...'
    case 'ready': return 'Click to speak'
    default: return 'Voice ready'
  }
})

const canStartListening = computed(() => {
  return isSupported.value && hasPermission.value && !isListening.value && !props.disabled
})

const canStopListening = computed(() => {
  return isListening.value && !props.disabled
})

const canStopSpeaking = computed(() => {
  return isSpeaking.value && !props.disabled
})

// Methods
const startListening = async () => {
  if (!canStartListening.value) return

  try {
    isListening.value = true
    listeningTime.value = 0

    // Start timing
    listeningInterval = window.setInterval(() => {
      listeningTime.value += 0.1
    }, 100)

    await voiceService.startListening(
      settingsStore.voiceSettings.language,
      (result) => {
        if (result.isFinal) {
          // Emit the recognized text
          const event = new CustomEvent('voice-result', {
            detail: { text: result.transcript, confidence: result.confidence }
          })
          window.dispatchEvent(event)
        }
      },
      (error) => {
        uiStore.showError('Voice recognition failed', error)
        stopListening()
      },
      () => {
        // Listening started
        console.log('Voice listening started')
      },
      () => {
        // Listening ended
        stopListening()
      }
    )
  } catch (error) {
    console.error('Failed to start voice listening:', error)
    uiStore.showError('Voice recognition failed', error instanceof Error ? error.message : 'Unknown error')
    stopListening()
  }
}

const stopListening = () => {
  if (listeningInterval) {
    clearInterval(listeningInterval)
    listeningInterval = null
  }

  isListening.value = false
  listeningTime.value = 0
  voiceService.stopListening()
}

const stopSpeaking = () => {
  voiceService.stopSpeaking()
  isSpeaking.value = false
}

const requestPermission = async () => {
  try {
    const granted = await voiceService.requestMicrophonePermission()
    hasPermission.value = granted

    if (!granted) {
      uiStore.showError('Microphone permission denied', 'Please allow microphone access to use voice features.')
    } else {
      uiStore.showSuccess('Microphone permission granted', 'You can now use voice commands.')
    }
  } catch (error) {
    console.error('Failed to request microphone permission:', error)
    uiStore.showError('Permission request failed', error instanceof Error ? error.message : 'Unknown error')
  }
}

const speak = async (text: string) => {
  if (!settingsStore.voiceSettings.enabled || isSpeaking.value) return

  try {
    isSpeaking.value = true
    await voiceService.speak(text, settingsStore.voiceSettings)
  } catch (error) {
    console.error('Failed to speak text:', error)
    isSpeaking.value = false
  }
}

// Test voice
const testVoice = async () => {
  if (!settingsStore.voiceSettings.enabled) return

  try {
    await voiceService.testVoice('This is a test of the voice synthesis system.')
  } catch (error) {
    uiStore.showError('Voice test failed', error instanceof Error ? error.message : 'Unknown error')
  }
}

// Voice command handling
const handleVoiceResult = (event: CustomEvent) => {
  const { text, confidence } = event.detail

  // Emit event for parent component to handle
  const customEvent = new CustomEvent('voice-command', {
    detail: { text, confidence, timestamp: new Date() }
  })
  window.dispatchEvent(customEvent)

  // If auto-play voice is enabled, speak a confirmation
  if (settingsStore.autoPlayVoice && confidence > 0.7) {
    speak(`I heard: ${text}`)
  }
}

// Keyboard shortcuts
const handleKeydown = (event: KeyboardEvent) => {
  // Ctrl/Cmd + Shift + M for voice
  if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key === 'M') {
    event.preventDefault()
    if (canStartListening.value) {
      startListening()
    } else if (canStopListening.value) {
      stopListening()
    }
  }

  // Escape to stop voice
  if (event.key === 'Escape') {
    if (isListening.value) {
      stopListening()
    } else if (isSpeaking.value) {
      stopSpeaking()
    }
  }
}

// Initialize
onMounted(async () => {
  // Check voice support
  isSupported.value = voiceService.isVoiceSupported()

  if (isSupported.value) {
    // Check current permission status
    const status = await voiceService.getMicrophonePermissionStatus()
    hasPermission.value = status === 'granted'

    // Add event listeners
    window.addEventListener('voice-result', handleVoiceResult as EventListener)
    document.addEventListener('keydown', handleKeydown)
  }
})

onUnmounted(() => {
  // Cleanup
  if (listeningInterval) {
    clearInterval(listeningInterval)
  }
  stopListening()
  stopSpeaking()

  window.removeEventListener('voice-result', handleVoiceResult as EventListener)
  document.removeEventListener('keydown', handleKeydown)
})

// Expose methods
defineExpose({
  startListening,
  stopListening,
  speak,
  testVoice,
  isSupported: readonly(isSupported),
  isListening: readonly(isListening),
  isSpeaking: readonly(isSpeaking)
})
</script>

<template>
  <div :class="['voice-controls', { 'compact': compact }]">
    <!-- Main Voice Button -->
    <BaseButton
      v-if="isSupported"
      variant="ghost"
      size="sm"
      :disabled="disabled"
      :class="[
        'relative transition-all duration-200',
        {
          'text-red-500 hover:text-red-400': isListening,
          'text-green-500 hover:text-green-400': isSpeaking,
          'text-primary-400 hover:text-primary-300': canStartListening,
          'text-gray-500 hover:text-gray-400': !canStartListening && !isListening && !isSpeaking
        }
      ]"
      @click="canStartListening ? startListening() : canStopListening ? stopListening() : null"
      :aria-label="statusText"
    >
      <BaseIcon :name="statusIcon" class="w-5 h-5" />

      <!-- Voice Status Indicator -->
      <div
        v-if="isListening || isSpeaking"
        class="absolute -top-1 -right-1 w-3 h-3 rounded-full animate-pulse"
        :class="{
          'bg-red-500': isListening,
          'bg-green-500': isSpeaking
        }"
      />

      <!-- Listening Timer -->
      <div
        v-if="isListening && !compact"
        class="absolute -bottom-6 left-1/2 transform -translate-x-1/2 text-xs text-red-400 whitespace-nowrap"
      >
        {{ Math.floor(listeningTime) }}s
      </div>
    </BaseButton>

    <!-- Permission Request Button -->
    <BaseButton
      v-if="isSupported && !hasPermission"
      variant="primary"
      size="xs"
      @click="requestPermission"
      class="text-xs"
    >
      <BaseIcon name="mic" class="w-4 h-4 mr-1" />
      Enable Voice
    </BaseButton>

    <!-- Not Supported Indicator -->
    <div
      v-if="!isSupported && showSettings"
      class="text-xs text-gray-500 flex items-center space-x-1"
      :class="{ 'ml-2': !compact }"
    >
      <BaseIcon name="mic-off" class="w-4 h-4" />
      <span v-if="!compact">Voice not supported</span>
    </div>

    <!-- Settings Button (Desktop) -->
    <BaseButton
      v-if="showSettings && !compact && isSupported"
      variant="ghost"
      size="xs"
      @click="testVoice"
      class="text-secondary-400 hover:text-secondary-300"
      aria-label="Test voice"
    >
      <BaseIcon name="volume-2" class="w-4 h-4" />
    </BaseButton>

    <!-- Status Text (Compact Mode) -->
    <div
      v-if="compact && (isListening || isSpeaking)"
      class="text-xs"
      :class="statusColor"
    >
      {{ statusText }}
    </div>
  </div>
</template>

<style scoped>
.voice-controls {
  @apply flex items-center space-x-2;
}

.voice-controls.compact {
  @apply flex-col space-y-1;
}

/* Voice recording animation */
@keyframes pulse-red {
  0%, 100% {
    box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.7);
  }
  70% {
    box-shadow: 0 0 0 10px rgba(239, 68, 68, 0);
  }
}

.animate-pulse-red {
  animation: pulse-red 2s infinite;
}

/* Speaking animation */
@keyframes pulse-green {
  0%, 100% {
    box-shadow: 0 0 0 0 rgba(34, 197, 94, 0.7);
  }
  70% {
    box-shadow: 0 0 0 10px rgba(34, 197, 94, 0);
  }
}

.text-green-500 .animate-pulse {
  animation: pulse-green 2s infinite;
}

/* Accessibility */
@media (prefers-reduced-motion: reduce) {
  .animate-pulse,
  .animate-pulse-red {
    animation: none;
  }
}

/* High contrast mode */
@media (prefers-contrast: high) {
  .voice-controls button {
    border: 1px solid currentColor;
  }
}
</style>