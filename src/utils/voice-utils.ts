/**
 * 语音工具函数（临时实现，替代已删除的voice-service）
 * TODO: 实现完整的语音功能
 */

import type { VoiceSettings } from '@/types'

export const voiceUtils = {
  /**
   * 获取指定语言的语音
   */
  getVoiceForLanguage(language: string): SpeechSynthesisVoice | null {
    if (!window.speechSynthesis) return null

    const voices = window.speechSynthesis.getVoices()
    return voices.find(voice => voice.lang.startsWith(language)) || null
  },

  /**
   * 获取指定语言的所有可用语音
   */
  getVoicesForLanguage(language: string): SpeechSynthesisVoice[] {
    if (!window.speechSynthesis) return []

    const voices = window.speechSynthesis.getVoices()
    return voices.filter(voice => voice.lang.startsWith(language))
  },

  /**
   * 检查是否支持语音合成
   */
  isVoiceSupported(): boolean {
    return 'speechSynthesis' in window
  },

  /**
   * 检查是否支持语音识别
   */
  isRecognitionSupported(): boolean {
    return 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window
  },

  /**
   * 检查是否支持语音合成
   */
  isSynthesisSupported(): boolean {
    return 'speechSynthesis' in window
  },

  /**
   * 获取所有可用语音
   */
  getAvailableVoices(): SpeechSynthesisVoice[] {
    if (!window.speechSynthesis) return []
    return window.speechSynthesis.getVoices()
  },

  /**
   * 停止语音播放
   */
  stopSpeaking(): void {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel()
    }
  },

  /**
   * 停止语音识别
   */
  stopListening(): void {
    // TODO: 实现语音识别停止逻辑
    // 触发自定义事件通知组件停止识别
    window.dispatchEvent(new CustomEvent('voice-stop'))
  },

  /**
   * 开始语音识别
   */
  async startListening(
    language: string,
    onResult: (result: { transcript: string; isFinal: boolean }) => void,
    onError?: (error: string) => void
  ): Promise<void> {
    // TODO: 实现完整的语音识别逻辑
    // 这是一个简化的实现，仅用于占位
    console.warn('Voice recognition not fully implemented')
  },

  /**
   * 请求麦克风权限
   */
  async requestMicrophonePermission(): Promise<boolean> {
    try {
      if ('permissions' in navigator) {
        const result = await navigator.permissions.query({ name: 'microphone' as PermissionName })
        return result.state === 'granted'
      }
      return false
    } catch (error) {
      console.error('Failed to request microphone permission:', error)
      return false
    }
  },

  /**
   * 获取麦克风权限状态
   */
  async getMicrophonePermissionStatus(): Promise<'granted' | 'denied' | 'prompt'> {
    try {
      if ('permissions' in navigator) {
        const result = await navigator.permissions.query({ name: 'microphone' as PermissionName })
        return result.state as 'granted' | 'denied' | 'prompt'
      }
      return 'prompt'
    } catch (error) {
      console.error('Failed to get microphone permission status:', error)
      return 'prompt'
    }
  },

  /**
   * 朗读文本
   */
  async speak(text: string, settings: VoiceSettings): Promise<void> {
    if (!window.speechSynthesis || !settings.enabled) {
      return
    }

    return new Promise((resolve, reject) => {
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.lang = settings.language
      utterance.rate = settings.rate
      utterance.pitch = settings.pitch
      utterance.volume = settings.volume

      if (settings.voice) {
        utterance.voice = settings.voice
      }

      utterance.onend = () => resolve()
      utterance.onerror = (error) => reject(error)

      window.speechSynthesis.speak(utterance)
    })
  },

  /**
   * 测试语音
   */
  async testVoice(text: string): Promise<void> {
    // TODO: 实现完整的测试逻辑
    console.log('Voice test:', text)
  },
}
