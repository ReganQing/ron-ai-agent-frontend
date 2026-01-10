// Minimal Web Speech API type declarations for browser
declare global {
  interface SpeechRecognitionResult {
    readonly length: number
    item(index: number): SpeechRecognitionAlternative
    [index: number]: SpeechRecognitionAlternative
    isFinal: boolean
  }

  interface SpeechRecognitionAlternative {
    transcript: string
    confidence: number
  }

  interface SpeechRecognitionEvent extends Event {
    resultIndex: number
    results: SpeechRecognitionResultList
  }

  interface SpeechRecognitionErrorEvent extends Event {
    error: string
    message?: string
  }

  interface SpeechRecognitionResultList {
    readonly length: number
    item(index: number): SpeechRecognitionResult
    [index: number]: SpeechRecognitionResult
  }

  interface SpeechRecognition extends EventTarget {
    lang: string
    continuous: boolean
    interimResults: boolean
    maxAlternatives: number
    onaudioend?: ((this: SpeechRecognition, ev: Event) => any) | null
    onaudiostart?: ((this: SpeechRecognition, ev: Event) => any) | null
    onend?: ((this: SpeechRecognition, ev: Event) => any) | null
    onerror?: ((this: SpeechRecognition, ev: SpeechRecognitionErrorEvent) => any) | null
    onnomatch?: ((this: SpeechRecognition, ev: Event) => any) | null
    onresult?: ((this: SpeechRecognition, ev: SpeechRecognitionEvent) => any) | null
    onsoundend?: ((this: SpeechRecognition, ev: Event) => any) | null
    onsoundstart?: ((this: SpeechRecognition, ev: Event) => any) | null
    onspeechend?: ((this: SpeechRecognition, ev: Event) => any) | null
    onspeechstart?: ((this: SpeechRecognition, ev: Event) => any) | null
    onstart?: ((this: SpeechRecognition, ev: Event) => any) | null
    abort(): void
    start(): void
    stop(): void
  }

  interface Window {
    SpeechRecognition?: {
      new (): SpeechRecognition
    }
    webkitSpeechRecognition?: {
      new (): SpeechRecognition
    }
  }
}

export {}


