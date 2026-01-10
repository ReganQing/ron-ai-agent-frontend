import type { VoiceSettings, SpeechRecognitionResult } from '@/types'
import { VOICE } from '@/utils/constants'

export class VoiceService {
  private recognition: SpeechRecognition | null = null
  private synthesis: SpeechSynthesis
  private isSupported: boolean = false
  private isListening: boolean = false
  private isSpeaking: boolean = false

  constructor() {
    this.synthesis = window.speechSynthesis
    this.checkSupport()
  }

  private checkSupport(): void {
    this.isSupported = !!(window.SpeechRecognition || window.webkitSpeechRecognition) && !!window.speechSynthesis

    if (this.isSupported) {
      const SpeechRecognitionCtor = (window.SpeechRecognition || window.webkitSpeechRecognition)!
      this.recognition = new SpeechRecognitionCtor()
      this.setupRecognition()
    }
  }

  private setupRecognition(): void {
    if (!this.recognition) return

    this.recognition.continuous = VOICE.RECOGNITION.CONTINUOUS
    this.recognition.interimResults = VOICE.RECOGNITION.INTERIM_RESULTS
    this.recognition.maxAlternatives = VOICE.RECOGNITION.MAX_ALTERNATIVES
  }

  // Speech Recognition Methods
  public startListening(
    language: string = VOICE.LANGUAGES.EN,
    onResult?: (result: SpeechRecognitionResult) => void,
    onError?: (error: string) => void,
    onStart?: () => void,
    onEnd?: () => void
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.isSupported) {
        reject(new Error('Speech recognition is not supported in this browser'))
        return
      }

      if (!this.recognition) {
        reject(new Error('Speech recognition not available'))
        return
      }

      if (this.isListening) {
        reject(new Error('Speech recognition is already active'))
        return
      }

      try {
        this.recognition.lang = language

        this.recognition.onstart = () => {
          this.isListening = true
          onStart?.()
          resolve()
        }

        this.recognition.onresult = (event: SpeechRecognitionEvent) => {
          let finalTranscript = ''
          let interimTranscript = ''

          for (let i = event.resultIndex; i < event.results.length; i++) {
            const result = event.results[i]
            const transcript = result && result[0] ? result[0].transcript : ''

            if (result && (result as any).isFinal) {
              finalTranscript += transcript
            } else {
              interimTranscript += transcript
            }
          }

          const speechResult: SpeechRecognitionResult = {
            transcript: finalTranscript || interimTranscript,
            confidence: event.results.length > 0 && (event.results[event.results.length - 1] as any)[0]
              ? (event.results[event.results.length - 1] as any)[0].confidence
              : 1,
            isFinal: event.results.length > 0 && (event.results[event.results.length - 1] as any).isFinal
          }

          onResult?.(speechResult)
        }

        this.recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
          this.isListening = false
          const errorMessage = this.getRecognitionErrorMessage(event.error)
          onError?.(errorMessage)
          reject(new Error(errorMessage))
        }

        this.recognition.onend = () => {
          this.isListening = false
          onEnd?.()
        }

        this.recognition.start()
      } catch (error) {
        reject(error)
      }
    })
  }

  public stopListening(): void {
    if (this.recognition && this.isListening) {
      this.recognition.stop()
    }
  }

  public abortListening(): void {
    if (this.recognition && this.isListening) {
      this.recognition.abort()
    }
  }

  // Speech Synthesis Methods
  public speak(
    text: string,
    settings: Partial<VoiceSettings> = {},
    onStart?: () => void,
    onEnd?: () => void,
    onError?: (error: string) => void
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.isSupported) {
        reject(new Error('Speech synthesis is not supported in this browser'))
        return
      }

      if (this.isSpeaking || this.synthesis.speaking) {
        reject(new Error('Speech synthesis is already active'))
        return
      }

      // Cancel any ongoing speech
      this.synthesis.cancel()

      const utterance = new SpeechSynthesisUtterance(text)

      // Apply voice settings
      utterance.rate = settings.rate ?? VOICE.DEFAULT_SETTINGS.RATE
      utterance.pitch = settings.pitch ?? VOICE.DEFAULT_SETTINGS.PITCH
      utterance.volume = settings.volume ?? VOICE.DEFAULT_SETTINGS.VOLUME

      if (settings.voice) {
        utterance.voice = settings.voice
      } else if (settings.language) {
        // Find voice for language
        const voice = this.getVoiceForLanguage(settings.language)
        if (voice) {
          utterance.voice = voice
        }
      }

      utterance.onstart = () => {
        this.isSpeaking = true
        onStart?.()
      }

      utterance.onend = () => {
        this.isSpeaking = false
        onEnd?.()
        resolve()
      }

      utterance.onerror = (event: SpeechSynthesisErrorEvent) => {
        this.isSpeaking = false
        const errorMessage = this.getSynthesisErrorMessage(event.error)
        onError?.(errorMessage)
        reject(new Error(errorMessage))
      }

      this.synthesis.speak(utterance)
    })
  }

  public stopSpeaking(): void {
    if (this.synthesis && this.isSpeaking) {
      this.synthesis.cancel()
      this.isSpeaking = false
    }
  }

  public pauseSpeaking(): void {
    if (this.synthesis && this.isSpeaking) {
      this.synthesis.pause()
    }
  }

  public resumeSpeaking(): void {
    if (this.synthesis) {
      this.synthesis.resume()
    }
  }

  // Voice Management
  public getAvailableVoices(): SpeechSynthesisVoice[] {
    return this.synthesis.getVoices()
  }

  public getVoiceForLanguage(language: string): SpeechSynthesisVoice | null {
    const voices = this.getAvailableVoices()
    return voices.find(voice => voice.lang.startsWith(language)) || null
  }

  public getVoicesForLanguage(language: string): SpeechSynthesisVoice[] {
    const voices = this.getAvailableVoices()
    return voices.filter(voice => voice.lang.startsWith(language))
  }

  // Utility Methods
  public isRecognitionSupported(): boolean {
    return !!(window.SpeechRecognition || window.webkitSpeechRecognition)
  }

  public isSynthesisSupported(): boolean {
    return !!window.speechSynthesis
  }

  public isVoiceSupported(): boolean {
    return this.isSupported
  }

  public getIsListening(): boolean {
    return this.isListening
  }

  public getIsSpeaking(): boolean {
    return this.isSpeaking
  }

  // Request microphone permission
  public async requestMicrophonePermission(): Promise<boolean> {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      stream.getTracks().forEach(track => track.stop())
      return true
    } catch (error) {
      console.error('Microphone permission denied:', error)
      return false
    }
  }

  // Check microphone permission status
  public async getMicrophonePermissionStatus(): Promise<'granted' | 'denied' | 'prompt'> {
    try {
      const status = await navigator.permissions.query({ name: 'microphone' as PermissionName })
      return status.state as any
    } catch (error) {
      console.warn('Cannot check microphone permission status:', error)
      return 'prompt'
    }
  }

  // Speech Recognition with timeout
  public listenWithTimeout(
    timeoutMs: number = 10000,
    language: string = VOICE.LANGUAGES.EN,
    onResult?: (result: SpeechRecognitionResult) => void,
    onError?: (error: string) => void
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      let timeoutId: ReturnType<typeof setTimeout>
      let finalTranscript = ''

      this.startListening(
        language,
        (result) => {
          if (result.isFinal) {
            finalTranscript += result.transcript + ' '

            // Reset timeout on each final result
            if (timeoutId) {
              clearTimeout(timeoutId as any)
            }
            timeoutId = setTimeout(() => {
              this.stopListening()
              resolve(finalTranscript.trim())
            }, timeoutMs)
          }
          onResult?.(result)
        },
        (error) => {
          if (timeoutId) clearTimeout(timeoutId as any)
          onError?.(error)
          reject(new Error(error))
        },
        () => {
          // Start timeout when listening begins
          timeoutId = setTimeout(() => {
            this.stopListening()
            resolve(finalTranscript.trim())
          }, timeoutMs)
        }
      ).then(() => {
        // Listening started successfully
      }).catch((error) => {
        reject(error)
      })
    })
  }

  // Simple voice test helper
  public async testVoice(text: string = 'Testing voice', settings: Partial<VoiceSettings> = {}): Promise<void> {
    await this.speak(text, settings)
  }

  // Text-to-speech with queue management
  public speakQueue(
    texts: string[],
    settings: Partial<VoiceSettings> = {},
    onTextStart?: (text: string, index: number) => void,
    onTextEnd?: (text: string, index: number) => void
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      let currentIndex = 0

      const speakNext = () => {
        if (currentIndex >= texts.length) {
          resolve()
          return
        }

        const text = texts[currentIndex]
        onTextStart?.(text, currentIndex)

        this.speak(
          text,
          settings,
          undefined,
          () => {
            onTextEnd?.(text, currentIndex)
            currentIndex++
            speakNext()
          },
          (error) => {
            reject(new Error(error))
          }
        )
      }

      speakNext()
    })
  }

  // Error message helpers
  private getRecognitionErrorMessage(error: string): string {
    const errorMessages: Record<string, string> = {
      'no-speech': 'No speech was detected.',
      'audio-capture': 'Microphone is not available or permission denied.',
      'not-allowed': 'Microphone permission was denied.',
      'network': 'Network error occurred.',
      'aborted': 'Speech recognition was aborted.',
      'service-not-allowed': 'Speech recognition service is not allowed.'
    }

    return errorMessages[error] || `Speech recognition error: ${error}`
  }

  private getSynthesisErrorMessage(error: string): string {
    const errorMessages: Record<string, string> = {
      'network': 'Network error occurred.',
      'synthesis-unavailable': 'Speech synthesis is unavailable.',
      'synthesis-failed': 'Speech synthesis failed.',
      'language-unavailable': 'The specified language is not available.',
      'voice-unavailable': 'The specified voice is not available.',
      'text-too-long': 'The text is too long to synthesize.'
    }

    return errorMessages[error] || `Speech synthesis error: ${error}`
  }

  // Cleanup method
  public destroy(): void {
    this.stopListening()
    this.stopSpeaking()
    this.recognition = null
  }
}

// Create singleton instance
export const voiceService = new VoiceService()

// Export types for external use
export type { VoiceSettings, SpeechRecognitionResult }