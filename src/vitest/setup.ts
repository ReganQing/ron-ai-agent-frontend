import { vi } from 'vitest'

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {}

  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => {
      store[key] = value.toString()
    },
    removeItem: (key: string) => {
      delete store[key]
    },
    clear: () => {
      store = {}
    },
    get length() {
      return Object.keys(store).length
    },
    key: (index: number) => {
      const keys = Object.keys(store)
      return keys[index] || null
    },
  }
})()

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
})

// Mock navigator.onLine
Object.defineProperty(window.navigator, 'onLine', {
  value: true,
  writable: true,
})

// Mock EventSource
class MockEventSource {
  private url: string
  private listeners: Map<string, Set<Function>> = new Map()

  constructor(url: string) {
    this.url = url
    setTimeout(() => {
      this.dispatchEvent(new Event('open'))
    }, 0)
  }

  addEventListener(type: string, listener: Function) {
    if (!this.listeners.has(type)) {
      this.listeners.set(type, new Set())
    }
    this.listeners.get(type)!.add(listener)
  }

  removeEventListener(type: string, listener: Function) {
    const listeners = this.listeners.get(type)
    if (listeners) {
      listeners.delete(listener)
    }
  }

  dispatchEvent(event: Event) {
    const listeners = this.listeners.get(event.type)
    if (listeners) {
      listeners.forEach(listener => listener(event))
    }
  }

  close() {
    this.listeners.clear()
    this.dispatchEvent(new Event('close'))
  }

  get readyState() {
    return 1 // OPEN
  }
}

vi.stubGlobal('EventSource', MockEventSource)

// Mock AbortController
class MockAbortController {
  private signal: any
  private _aborted = false

  constructor() {
    this.signal = {
      aborted: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }
  }

  abort() {
    this._aborted = true
    this.signal.aborted = true
  }

  get aborted() {
    return this._aborted
  }
}

vi.stubGlobal('AbortController', MockAbortController)

// Mock requestAnimationFrame
global.requestAnimationFrame = vi.fn((callback) => {
  return setTimeout(callback, 16) as any
})

global.cancelAnimationFrame = vi.fn((id) => {
  clearTimeout(id)
})

// Mock Element.scrollIntoView
Element.prototype.scrollIntoView = vi.fn()

// Mock window.matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
})
