<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useSettingsStore, useUIStore } from '@/stores'
import { voiceUtils } from '@/utils/voice-utils'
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
const isSupported = computed(() => voiceUtils.isVoiceSupported())
const hasPermission = computed(() => {
  // Check permission status asynchronously
  return true // Simplified for now
})

const languageOptions = [
  { value: 'en-US', label: '英语 (美国)' },
  { value: 'en-GB', label: '英语 (英国)' },
  { value: 'zh-CN', label: '中文 (简体)' },
  { value: 'zh-TW', label: '中文 (繁体)' },
  { value: 'ja-JP', label: '日语' },
  { value: 'ko-KR', label: '韩语' },
  { value: 'es-ES', label: '西班牙语' },
  { value: 'fr-FR', label: '法语' },
  { value: 'de-DE', label: '德语' },
  { value: 'it-IT', label: '意大利语' },
  { value: 'pt-BR', label: '葡萄牙语 (巴西)' },
  { value: 'ru-RU', label: '俄语' }
]

const rateLabel = computed(() => {
  if (formData.value.rate < 0.8) return '慢速'
  if (formData.value.rate > 1.2) return '快速'
  return '正常'
})

const pitchLabel = computed(() => {
  if (formData.value.pitch < 0.8) return '低沉'
  if (formData.value.pitch > 1.2) return '高昂'
  return '正常'
})

const volumeLabel = computed(() => {
  if (formData.value.volume < 0.3) return '安静'
  if (formData.value.volume > 0.8) return '响亮'
  return '正常'
})

// Methods
const loadVoices = () => {
  if (!isSupported.value) return

  const voices = voiceUtils.getAvailableVoices()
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
    await voiceUtils.testVoice('这是语音设置的测试。您可以调整语速、音调和音量以获得最佳体验。')
  } catch (error) {
    uiStore.showError('语音测试失败', error instanceof Error ? error.message : '未知错误')
  } finally {
    isTesting.value = false
  }
}

const requestMicrophonePermission = async () => {
  try {
    isLoading.value = true
    const granted = await voiceUtils.requestMicrophonePermission()

    if (granted) {
      uiStore.showSuccess('麦克风权限已授予', '您现在可以使用语音命令了。')
    } else {
      uiStore.showError('权限被拒绝', '使用语音命令需要麦克风权限。')
    }
  } catch (error) {
    uiStore.showError('权限请求失败', error instanceof Error ? error.message : '未知错误')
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
  <div v-if="show" class="voice-settings bg-gray-900 rounded-lg p-6 border border-gray-800">
    <div class="flex items-center justify-between mb-6">
      <h3 class="text-lg font-semibold text-gray-100">语音设置</h3>
      <BaseButton
        variant="ghost"
        size="xs"
        @click="emit('close')"
        aria-label="关闭设置"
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
            {{ isSupported ? '语音功能可用' : '语音功能不支持' }}
          </p>
          <p class="text-xs text-gray-400">
            {{ isSupported ? '您的浏览器支持语音合成和识别' : '您的浏览器不支持语音功能' }}
          </p>
        </div>
      </div>
    </div>

    <div v-if="!isSupported" class="mb-6">
      <div class="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4">
        <p class="text-sm text-yellow-400">
          语音功能需要支持 Web Speech API 的现代浏览器。
        </p>
      </div>
    </div>

    <div v-else class="space-y-6">
      <!-- Enable Voice -->
      <div class="flex items-center justify-between">
        <div>
          <label class="text-sm font-medium text-gray-100">启用语音功能</label>
          <p class="text-xs text-gray-400">使用语音转文字和文字转语音</p>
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
        <label class="block text-sm font-medium text-gray-100 mb-2">语言</label>
        <select
          :value="formData.language"
          @change="handleLanguageChange(($event.target as HTMLSelectElement).value)"
          class="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-md text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
        >
          <option v-for="option in languageOptions" :key="option.value" :value="option.value">
            {{ option.label }}
          </option>
        </select>
      </div>

      <!-- Voice Selection -->
      <div>
        <label class="block text-sm font-medium text-gray-100 mb-2">语音</label>
        <select
          :value="selectedVoiceIndex"
          @change="handleVoiceChange(Number(($event.target as HTMLSelectElement).value))"
          :disabled="availableVoices.length === 0"
          class="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-md text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <option v-if="availableVoices.length === 0" value="">无可用语音</option>
          <option
            v-for="(voice, index) in availableVoices"
            :key="index"
            :value="index"
          >
            {{ voice.name }} ({{ voice.lang }})
          </option>
        </select>
        <p v-if="availableVoices.length === 0" class="text-xs text-yellow-400 mt-1">
          所选语言没有可用语音
        </p>
      </div>

      <!-- Rate Control -->
      <div>
        <div class="flex items-center justify-between mb-2">
          <label class="text-sm font-medium text-gray-100">语速</label>
          <span class="text-xs text-gray-400">{{ rateLabel }}</span>
        </div>
        <input
          type="range"
          min="0.5"
          max="2.0"
          step="0.1"
          :value="formData.rate"
          @input="handleRateChange(Number(($event.target as HTMLInputElement).value))"
          class="w-full h-2 bg-gray-800 rounded-lg appearance-none cursor-pointer"
        >
        <div class="flex justify-between text-xs text-gray-500 mt-1">
          <span>慢</span>
          <span>正常</span>
          <span>快</span>
        </div>
      </div>

      <!-- Pitch Control -->
      <div>
        <div class="flex items-center justify-between mb-2">
          <label class="text-sm font-medium text-gray-100">音调</label>
          <span class="text-xs text-gray-400">{{ pitchLabel }}</span>
        </div>
        <input
          type="range"
          min="0.5"
          max="2.0"
          step="0.1"
          :value="formData.pitch"
          @input="handlePitchChange(Number(($event.target as HTMLInputElement).value))"
          class="w-full h-2 bg-gray-800 rounded-lg appearance-none cursor-pointer"
        >
        <div class="flex justify-between text-xs text-gray-500 mt-1">
          <span>低</span>
          <span>正常</span>
          <span>高</span>
        </div>
      </div>

      <!-- Volume Control -->
      <div>
        <div class="flex items-center justify-between mb-2">
          <label class="text-sm font-medium text-gray-100">音量</label>
          <span class="text-xs text-gray-400">{{ volumeLabel }}</span>
        </div>
        <input
          type="range"
          min="0"
          max="1"
          step="0.1"
          :value="formData.volume"
          @input="handleVolumeChange(Number(($event.target as HTMLInputElement).value))"
          class="w-full h-2 bg-gray-800 rounded-lg appearance-none cursor-pointer"
        >
        <div class="flex justify-between text-xs text-gray-500 mt-1">
          <span>安静</span>
          <span>正常</span>
          <span>响亮</span>
        </div>
      </div>

      <!-- Action Buttons -->
      <div class="flex flex-wrap gap-3 pt-4 border-t border-gray-800">
        <BaseButton
          variant="primary"
          size="sm"
          :loading="isTesting"
          :disabled="!formData.enabled || !isSupported"
          @click="testVoice"
        >
          <BaseIcon name="volume-2" class="w-4 h-4 mr-2" />
          测试语音
        </BaseButton>

        <BaseButton
          variant="secondary"
          size="sm"
          :loading="isLoading"
          :disabled="!isSupported"
          @click="requestMicrophonePermission"
        >
          <BaseIcon name="mic" class="w-4 h-4 mr-2" />
          麦克风权限
        </BaseButton>

        <BaseButton
          variant="ghost"
          size="sm"
          @click="resetToDefaults"
        >
          恢复默认设置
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