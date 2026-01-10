<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useSettingsStore, useUIStore } from '@/stores'
import { voiceService } from '@/services'
import { BaseButton, BaseInput } from '@/components/ui'
import type { VoiceSettings } from '@/types'

interface Props {
  show?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  show: true
})

const emit = defineEmits<{
  close: []
}>()

const settingsStore = useSettingsStore()
const uiStore = useUIStore()

// Local state
const isLoading = ref(false)
const isTesting = ref(false)
const availableVoices = ref<SpeechSynthesisVoice[]>([])
const selectedVoiceIndex = ref(0)

// Form data
const formData = ref<VoiceSettings>({
  enabled: settingsStore.voiceSettings.enabled,
  language: settingsStore.voiceSettings.language,
  voice: settingsStore.voiceSettings.voice ?? null,
  rate: settingsStore.voiceSettings.rate,
  pitch: settingsStore.voiceSettings.pitch,
  volume: settingsStore.voiceSettings.volume
})

// Computed properties
const isSupported = computed(() => voiceService.isVoiceSupported())
const hasPermission = computed(() => {
  // Check permission status asynchronously
  return true // Simplified for now
})

const languageOptions = [
  { value: 'en-US', label: 'English (US)' },
  { value: 'en-GB', label: 'English (UK)' },
  { value: 'zh-CN', label: 'Chinese (Simplified)' },
  { value: 'zh-TW', label: 'Chinese (Traditional)' },
  { value: 'ja-JP', label: 'Japanese' },
  { value: 'ko-KR', label: 'Korean' },
  { value: 'es-ES', label: 'Spanish' },
  { value: 'fr-FR', label: 'French' },
  { value: 'de-DE', label: 'German' },
  { value: 'it-IT', label: 'Italian' },
  { value: 'pt-BR', label: 'Portuguese (Brazil)' },
  { value: 'ru-RU', label: 'Russian' }
]

const rateLabel = computed(() => {
  if (formData.value.rate < 0.8) return 'Slow'
  if (formData.value.rate > 1.2) return 'Fast'
  return 'Normal'
})

const pitchLabel = computed(() => {
  if (formData.value.pitch < 0.8) return 'Low'
  if (formData.value.pitch > 1.2) return 'High'
  return 'Normal'
})

const volumeLabel = computed(() => {
  if (formData.value.volume < 0.3) return 'Quiet'
  if (formData.value.volume > 0.8) return 'Loud'
  return 'Normal'
})

// Methods
const loadVoices = () => {
  if (!isSupported.value) return

  const voices = voiceService.getAvailableVoices()
  const filteredVoices = voices.filter(voice =>
    voice.lang.startsWith(formData.value.language.split('-')[0])
  )

  availableVoices.value = filteredVoices

  // Set selected voice index
  if (formData.value.voice && filteredVoices.length > 0) {
    const index = filteredVoices.findIndex(voice => voice.name === formData.value.voice?.name)
    selectedVoiceIndex.value = Math.max(0, index)
  } else if (filteredVoices.length > 0) {
    formData.value.voice = filteredVoices[0] || null
    selectedVoiceIndex.value = 0
  }
}

const handleLanguageChange = (language: string) => {
  formData.value.language = language
  loadVoices()
  updateSettings()
}

const handleVoiceChange = (index: number) => {
  selectedVoiceIndex.value = index
  formData.value.voice = availableVoices.value[index] || null
  updateSettings()
}

const handleRateChange = (rate: number) => {
  formData.value.rate = rate
  updateSettings()
}

const handlePitchChange = (pitch: number) => {
  formData.value.pitch = pitch
  updateSettings()
}

const handleVolumeChange = (volume: number) => {
  formData.value.volume = volume
  updateSettings()
}

const handleEnabledChange = (enabled: boolean) => {
  formData.value.enabled = enabled
  updateSettings()
}

const updateSettings = () => {
  settingsStore.updateVoiceSettings(formData.value)
}

const testVoice = async () => {
  if (!isSupported.value) return

  try {
    isTesting.value = true
    await voiceService.testVoice('This is a test of the voice settings. You can adjust the rate, pitch, and volume to your preference.')
  } catch (error) {
    uiStore.showError('Voice test failed', error instanceof Error ? error.message : 'Unknown error')
  } finally {
    isTesting.value = false
  }
}

const requestMicrophonePermission = async () => {
  try {
    isLoading.value = true
    const granted = await voiceService.requestMicrophonePermission()

    if (granted) {
      uiStore.showSuccess('Microphone permission granted', 'You can now use voice commands.')
    } else {
      uiStore.showError('Permission denied', 'Microphone permission is required for voice commands.')
    }
  } catch (error) {
    uiStore.showError('Permission request failed', error instanceof Error ? error.message : 'Unknown error')
  } finally {
    isLoading.value = false
  }
}

const resetToDefaults = () => {
  formData.value = {
    enabled: true,
    language: 'en-US',
    voice: null,
    rate: 1.0,
    pitch: 1.0,
    volume: 1.0
  }
  updateSettings()
  loadVoices()
}

// Watch for voice changes to reload voices
watch(() => formData.value.language, () => {
  loadVoices()
})

// Initialize
onMounted(() => {
  if (isSupported.value) {
    loadVoices()
  }
})
</script>

<template>
  <div v-if="show" class="voice-settings bg-secondary-800 rounded-lg p-6 border border-secondary-700">
    <div class="flex items-center justify-between mb-6">
      <h3 class="text-lg font-semibold text-secondary-100">Voice Settings</h3>
      <BaseButton
        variant="ghost"
        size="xs"
        @click="emit('close')"
        aria-label="Close settings"
      >
        ×
      </BaseButton>
    </div>

    <!-- Voice Support Status -->
    <div class="mb-6 p-4 rounded-lg" :class="[
      isSupported ? 'bg-green-500/10 border border-green-500/30' : 'bg-red-500/10 border border-red-500/30'
    ]">
      <div class="flex items-center space-x-3">
        <div class="w-2 h-2 rounded-full" :class="[
          isSupported ? 'bg-green-500' : 'bg-red-500'
        ]" />
        <div>
          <p class="text-sm font-medium" :class="[
            isSupported ? 'text-green-400' : 'text-red-400'
          ]">
            {{ isSupported ? 'Voice features available' : 'Voice features not supported' }}
          </p>
          <p class="text-xs text-secondary-400">
            {{ isSupported ? 'Your browser supports speech synthesis and recognition' : 'Your browser does not support voice features' }}
          </p>
        </div>
      </div>
    </div>

    <div v-if="!isSupported" class="mb-6">
      <div class="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4">
        <p class="text-sm text-yellow-400">
          Voice features require a modern browser with Web Speech API support.
        </p>
      </div>
    </div>

    <div v-else class="space-y-6">
      <!-- Enable Voice -->
      <div class="flex items-center justify-between">
        <div>
          <label class="text-sm font-medium text-secondary-100">Enable Voice Features</label>
          <p class="text-xs text-secondary-400">Use speech-to-text and text-to-speech</p>
        </div>
        <label class="relative inline-flex items-center cursor-pointer">
        <input
            type="checkbox"
          :checked="formData.enabled"
            class="sr-only peer"
          @change="handleEnabledChange(($event.target as HTMLInputElement).checked)"
          />
          <div class="w-11 h-6 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
        </label>
      </div>

      <!-- Language Selection -->
      <div>
        <label class="block text-sm font-medium text-secondary-100 mb-2">Language</label>
        <select
          :value="formData.language"
          @change="handleLanguageChange(($event.target as HTMLSelectElement).value)"
          class="w-full px-3 py-2 bg-secondary-700 border border-secondary-600 rounded-md text-secondary-100 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
        >
          <option v-for="option in languageOptions" :key="option.value" :value="option.value">
            {{ option.label }}
          </option>
        </select>
      </div>

      <!-- Voice Selection -->
      <div>
        <label class="block text-sm font-medium text-secondary-100 mb-2">Voice</label>
        <select
          :value="selectedVoiceIndex"
          @change="handleVoiceChange(Number(($event.target as HTMLSelectElement).value))"
          :disabled="availableVoices.length === 0"
          class="w-full px-3 py-2 bg-secondary-700 border border-secondary-600 rounded-md text-secondary-100 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <option v-if="availableVoices.length === 0" value="">No voices available</option>
          <option
            v-for="(voice, index) in availableVoices"
            :key="index"
            :value="index"
          >
            {{ voice.name }} ({{ voice.lang }})
          </option>
        </select>
        <p v-if="availableVoices.length === 0" class="text-xs text-yellow-400 mt-1">
          No voices available for the selected language
        </p>
      </div>

      <!-- Rate Control -->
      <div>
        <div class="flex items-center justify-between mb-2">
          <label class="text-sm font-medium text-secondary-100">Speaking Rate</label>
          <span class="text-xs text-secondary-400">{{ rateLabel }}</span>
        </div>
        <input
          type="range"
          min="0.5"
          max="2.0"
          step="0.1"
          :value="formData.rate"
          @input="handleRateChange(Number(($event.target as HTMLInputElement).value))"
          class="w-full h-2 bg-secondary-700 rounded-lg appearance-none cursor-pointer"
        >
        <div class="flex justify-between text-xs text-secondary-500 mt-1">
          <span>Slow</span>
          <span>Normal</span>
          <span>Fast</span>
        </div>
      </div>

      <!-- Pitch Control -->
      <div>
        <div class="flex items-center justify-between mb-2">
          <label class="text-sm font-medium text-secondary-100">Pitch</label>
          <span class="text-xs text-secondary-400">{{ pitchLabel }}</span>
        </div>
        <input
          type="range"
          min="0.5"
          max="2.0"
          step="0.1"
          :value="formData.pitch"
          @input="handlePitchChange(Number(($event.target as HTMLInputElement).value))"
          class="w-full h-2 bg-secondary-700 rounded-lg appearance-none cursor-pointer"
        >
        <div class="flex justify-between text-xs text-secondary-500 mt-1">
          <span>Low</span>
          <span>Normal</span>
          <span>High</span>
        </div>
      </div>

      <!-- Volume Control -->
      <div>
        <div class="flex items-center justify-between mb-2">
          <label class="text-sm font-medium text-secondary-100">Volume</label>
          <span class="text-xs text-secondary-400">{{ volumeLabel }}</span>
        </div>
        <input
          type="range"
          min="0"
          max="1"
          step="0.1"
          :value="formData.volume"
          @input="handleVolumeChange(Number(($event.target as HTMLInputElement).value))"
          class="w-full h-2 bg-secondary-700 rounded-lg appearance-none cursor-pointer"
        >
        <div class="flex justify-between text-xs text-secondary-500 mt-1">
          <span>Quiet</span>
          <span>Normal</span>
          <span>Loud</span>
        </div>
      </div>

      <!-- Action Buttons -->
      <div class="flex flex-wrap gap-3 pt-4 border-t border-secondary-700">
        <BaseButton
          variant="primary"
          size="sm"
          :loading="isTesting"
          :disabled="!formData.enabled || !isSupported"
          @click="testVoice"
        >
          <BaseIcon name="volume-2" class="w-4 h-4 mr-2" />
          Test Voice
        </BaseButton>

        <BaseButton
          variant="secondary"
          size="sm"
          :loading="isLoading"
          :disabled="!isSupported"
          @click="requestMicrophonePermission"
        >
          <BaseIcon name="mic" class="w-4 h-4 mr-2" />
          Microphone Permission
        </BaseButton>

        <BaseButton
          variant="ghost"
          size="sm"
          @click="resetToDefaults"
        >
          Reset to Defaults
        </BaseButton>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Range input styling */
input[type="range"] {
  background: linear-gradient(to right, #3b82f6 0%, #3b82f6 var(--value), #374151 var(--value), #374151 100%);
}

input[type="range"]::-webkit-slider-thumb {
  appearance: none;
  width: 16px;
  height: 16px;
  background: #3b82f6;
  border-radius: 50%;
  cursor: pointer;
}

input[type="range"]::-moz-range-thumb {
  width: 16px;
  height: 16px;
  background: #3b82f6;
  border-radius: 50%;
  cursor: pointer;
  border: none;
}

/* Toggle switch */
input[type="checkbox"]:checked + div {
  background-color: #3b82f6;
}

/* Focus styles */
select:focus,
input[type="range"]:focus {
  outline: 2px solid #3b82f6;
  outline-offset: 2px;
}

/* Reduced motion */
@media (prefers-reduced-motion: reduce) {
  * {
    transition-duration: 0.01ms !important;
  }
}
</style>