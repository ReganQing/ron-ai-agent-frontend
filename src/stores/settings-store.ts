import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Theme, VoiceSettings } from '@/types'
import { voiceService } from '@/services'
import { storage } from '@/utils'
import { STORAGE, VOICE } from '@/utils/constants'

export const useSettingsStore = defineStore('settings', () => {
  // State
  const theme = ref<Theme>('dark')
  const language = ref<string>('en-US')
  const voiceSettings = ref<VoiceSettings>({
    enabled: true,
    language: VOICE.LANGUAGES.EN,
    voice: null,
    rate: VOICE.DEFAULT_SETTINGS.RATE,
    pitch: VOICE.DEFAULT_SETTINGS.PITCH,
    volume: VOICE.DEFAULT_SETTINGS.VOLUME
  })
  const animationsEnabled = ref(true)
  const threeDEnabled = ref(true)
  const notificationsEnabled = ref(true)
  const autoPlayVoice = ref(false)
  const fontSize = ref<'small' | 'medium' | 'large'>('medium')
  const messageSoundEnabled = ref(false)
  const keyboardShortcutsEnabled = ref(true)
  const debugMode = ref(import.meta.env.DEV)

  // Getters
  const isDarkTheme = computed(() => {
    if (theme.value === 'auto') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches
    }
    return theme.value === 'dark'
  })

  const currentVoice = computed(() => {
    return voiceSettings.value.voice || voiceService.getVoiceForLanguage(voiceSettings.value.language) || null
  })

  const availableVoices = computed(() => {
    if (!voiceSettings.value.language) return []
    return voiceService.getVoicesForLanguage(voiceSettings.value.language)
  })

  const isVoiceSupported = computed(() => {
    return voiceService.isVoiceSupported()
  })

  const settingsSummary = computed(() => {
    return {
      theme: theme.value,
      language: language.value,
      voiceEnabled: voiceSettings.value.enabled,
      animationsEnabled: animationsEnabled.value,
      threeDEnabled: threeDEnabled.value,
      notificationsEnabled: notificationsEnabled.value
    }
  })

  // Actions
  const setTheme = (newTheme: Theme) => {
    theme.value = newTheme
    applyTheme()
    saveToLocalStorage()
  }

  const setLanguage = (newLanguage: string) => {
    language.value = newLanguage
    voiceSettings.value.language = newLanguage

    // Update voice for new language
    const voiceForLanguage = voiceService.getVoiceForLanguage(newLanguage)
    if (voiceForLanguage) {
      voiceSettings.value.voice = voiceForLanguage
    }

    saveToLocalStorage()
  }

  const updateVoiceSettings = (newSettings: Partial<VoiceSettings>) => {
    voiceSettings.value = { ...voiceSettings.value, ...newSettings }
    saveToLocalStorage()
  }

  const setVoiceEnabled = (enabled: boolean) => {
    voiceSettings.value.enabled = enabled
    if (!enabled) {
      voiceService.stopSpeaking()
      voiceService.stopListening()
    }
    saveToLocalStorage()
  }

  const setAutoPlayVoice = (enabled: boolean) => {
    autoPlayVoice.value = enabled
    saveToLocalStorage()
  }

  const setAnimationsEnabled = (enabled: boolean) => {
    animationsEnabled.value = enabled
    saveToLocalStorage()
  }

  const setThreeDEnabled = (enabled: boolean) => {
    threeDEnabled.value = enabled
    saveToLocalStorage()
  }

  const setNotificationsEnabled = (enabled: boolean) => {
    notificationsEnabled.value = enabled
    saveToLocalStorage()
  }

  const setFontSize = (size: 'small' | 'medium' | 'large') => {
    fontSize.value = size
    applyFontSize()
    saveToLocalStorage()
  }

  const setMessageSoundEnabled = (enabled: boolean) => {
    messageSoundEnabled.value = enabled
    saveToLocalStorage()
  }

  const setKeyboardShortcutsEnabled = (enabled: boolean) => {
    keyboardShortcutsEnabled.value = enabled
    saveToLocalStorage()
  }

  const setDebugMode = (enabled: boolean) => {
    debugMode.value = enabled
    saveToLocalStorage()
  }

  // Voice actions
  const testVoice = async (text: string = 'This is a test of the voice synthesis system.') => {
    if (!voiceSettings.value.enabled || !isVoiceSupported.value) {
      throw new Error('Voice is not supported or enabled')
    }

    try {
      await voiceService.speak(text, voiceSettings.value)
    } catch (error) {
      throw new Error(`Voice test failed: ${error}`)
    }
  }

  const updateVoiceFromList = (voiceIndex: number) => {
    const voices = availableVoices.value
    if (voiceIndex >= 0 && voiceIndex < voices.length) {
      voiceSettings.value.voice = voices[voiceIndex]
      saveToLocalStorage()
    }
  }

  // Theme application
  const applyTheme = () => {
    const html = document.documentElement

    // Remove existing theme classes
    html.classList.remove('light', 'dark')

    // Apply new theme
    if (theme.value === 'auto') {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)')
      html.classList.add(prefersDark.matches ? 'dark' : 'light')

      // Listen for system theme changes
      prefersDark.addEventListener('change', (e) => {
        html.classList.remove('light', 'dark')
        html.classList.add(e.matches ? 'dark' : 'light')
      })
    } else {
      html.classList.add(theme.value)
    }

    // Update meta theme-color for mobile browsers
    updateMetaThemeColor()
  }

  const updateMetaThemeColor = () => {
    const themeColor = isDarkTheme.value ? '#0f172a' : '#ffffff'
    let metaThemeColor = document.querySelector('meta[name="theme-color"]') as HTMLMetaElement

    if (!metaThemeColor) {
      metaThemeColor = document.createElement('meta')
      metaThemeColor.name = 'theme-color'
      document.head.appendChild(metaThemeColor)
    }

    metaThemeColor.content = themeColor
  }

  // Font size application
  const applyFontSize = () => {
    const root = document.documentElement
    const fontSizes = {
      small: '14px',
      medium: '16px',
      large: '18px'
    }

    root.style.setProperty('--font-size-base', fontSizes[fontSize.value])
  }

  // Storage
  const saveToLocalStorage = () => {
    try {
      const settings = {
        theme: theme.value,
        language: language.value,
        voiceSettings: voiceSettings.value,
        animationsEnabled: animationsEnabled.value,
        threeDEnabled: threeDEnabled.value,
        notificationsEnabled: notificationsEnabled.value,
        autoPlayVoice: autoPlayVoice.value,
        fontSize: fontSize.value,
        messageSoundEnabled: messageSoundEnabled.value,
        keyboardShortcutsEnabled: keyboardShortcutsEnabled.value,
        debugMode: debugMode.value
      }

      storage.set(STORAGE.KEYS.SETTINGS, settings)
    } catch (error) {
      console.warn('Failed to save settings to localStorage:', error)
    }
  }

  const loadFromLocalStorage = () => {
    try {
      const settings = storage.get(STORAGE.KEYS.SETTINGS)

      if (settings) {
        theme.value = settings.theme ?? 'dark'
        language.value = settings.language ?? 'en-US'
        voiceSettings.value = { ...voiceSettings.value, ...settings.voiceSettings }
        animationsEnabled.value = settings.animationsEnabled ?? true
        threeDEnabled.value = settings.threeDEnabled ?? true
        notificationsEnabled.value = settings.notificationsEnabled ?? true
        autoPlayVoice.value = settings.autoPlayVoice ?? false
        fontSize.value = settings.fontSize ?? 'medium'
        messageSoundEnabled.value = settings.messageSoundEnabled ?? false
        keyboardShortcutsEnabled.value = settings.keyboardShortcutsEnabled ?? true
        debugMode.value = settings.debugMode ?? import.meta.env.DEV
      }
    } catch (error) {
      console.warn('Failed to load settings from localStorage:', error)
    }
  }

  // Reset settings
  const resetSettings = () => {
    theme.value = 'dark'
    language.value = 'en-US'
    voiceSettings.value = {
      enabled: true,
      language: VOICE.LANGUAGES.EN,
      voice: null,
      rate: VOICE.DEFAULT_SETTINGS.RATE,
      pitch: VOICE.DEFAULT_SETTINGS.PITCH,
      volume: VOICE.DEFAULT_SETTINGS.VOLUME
    }
    animationsEnabled.value = true
    threeDEnabled.value = true
    notificationsEnabled.value = true
    autoPlayVoice.value = false
    fontSize.value = 'medium'
    messageSoundEnabled.value = false
    keyboardShortcutsEnabled.value = true
    debugMode.value = import.meta.env.DEV

    applyTheme()
    applyFontSize()
    saveToLocalStorage()
  }

  // Export/Import settings
  const exportSettings = () => {
    const settingsData = {
      settings: settingsSummary.value,
      voiceSettings: voiceSettings.value,
      exportDate: new Date(),
      version: '1.0.0'
    }

    const blob = new Blob([JSON.stringify(settingsData, null, 2)], {
      type: 'application/json'
    })

    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `ron-ai-settings-${new Date().toISOString().split('T')[0]}.json`
    a.click()

    URL.revokeObjectURL(url)
  }

  const importSettings = (file: File) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()

      reader.onload = (e) => {
        try {
          const data = JSON.parse(e.target?.result as string)

          if (data.settings && data.voiceSettings) {
            // Apply imported settings
            if (data.settings.theme) theme.value = data.settings.theme
            if (data.settings.language) language.value = data.settings.language
            if (data.voiceSettings) voiceSettings.value = { ...voiceSettings.value, ...data.voiceSettings }
            if (data.settings.animationsEnabled !== undefined) animationsEnabled.value = data.settings.animationsEnabled
            if (data.settings.threeDEnabled !== undefined) threeDEnabled.value = data.settings.threeDEnabled
            if (data.settings.notificationsEnabled !== undefined) notificationsEnabled.value = data.settings.notificationsEnabled
            if (data.settings.autoPlayVoice !== undefined) autoPlayVoice.value = data.settings.autoPlayVoice
            if (data.settings.fontSize) fontSize.value = data.settings.fontSize
            if (data.settings.messageSoundEnabled !== undefined) messageSoundEnabled.value = data.settings.messageSoundEnabled
            if (data.settings.keyboardShortcutsEnabled !== undefined) keyboardShortcutsEnabled.value = data.settings.keyboardShortcutsEnabled

            applyTheme()
            applyFontSize()
            saveToLocalStorage()

            resolve('Settings imported successfully')
          } else {
            reject(new Error('Invalid settings file format'))
          }
        } catch (error) {
          reject(error)
        }
      }

      reader.onerror = () => reject(new Error('Failed to read settings file'))
      reader.readAsText(file)
    })
  }

  // Initialize store
  const initialize = () => {
    loadFromLocalStorage()
    applyTheme()
    applyFontSize()

    // Listen for system theme changes if auto mode
    if (theme.value === 'auto') {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme)
    }

    // Load voices when they become available
    if (voiceService.isSynthesisSupported()) {
      const loadVoices = () => {
        const voices = voiceService.getAvailableVoices()
        if (voices.length > 0 && !voiceSettings.value.voice) {
          const defaultVoice = voiceService.getVoiceForLanguage(voiceSettings.value.language)
          if (defaultVoice) {
            voiceSettings.value.voice = defaultVoice
            saveToLocalStorage()
          }
        }
      }

      // Voices might not be loaded immediately
      if (voiceService.getAvailableVoices().length > 0) {
        loadVoices()
      } else {
        voiceService.getAvailableVoices()
        setTimeout(loadVoices, 100)
        window.speechSynthesis.addEventListener('voiceschanged', loadVoices)
      }
    }
  }

  return {
    // State
    theme,
    language,
    voiceSettings,
    animationsEnabled,
    threeDEnabled,
    notificationsEnabled,
    autoPlayVoice,
    fontSize,
    messageSoundEnabled,
    keyboardShortcutsEnabled,
    debugMode,

    // Getters
    isDarkTheme,
    currentVoice,
    availableVoices,
    isVoiceSupported,
    settingsSummary,

    // Actions
    setTheme,
    setLanguage,
    updateVoiceSettings,
    setVoiceEnabled,
    setAutoPlayVoice,
    setAnimationsEnabled,
    setThreeDEnabled,
    setNotificationsEnabled,
    setFontSize,
    setMessageSoundEnabled,
    setKeyboardShortcutsEnabled,
    setDebugMode,
    testVoice,
    updateVoiceFromList,
    resetSettings,
    exportSettings,
    importSettings,
    initialize
  }
})