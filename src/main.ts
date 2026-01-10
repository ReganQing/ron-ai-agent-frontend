import './assets/main.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { gsap } from 'gsap'

import App from './App.vue'
import router from './router'

// Initialize stores
import { useChatStore, useSettingsStore, useUIStore } from '@/stores'

// Request management imports
import { globalRequestManager } from '@/utils/request-manager'
import { requestDeduplicationManager } from '@/utils/request-deduplication'

const app = createApp(App)

// Plugins
app.use(createPinia())
app.use(router)

// Global properties
app.config.globalProperties.$gsap = gsap

// Add global error handler for unhandled promise rejections
app.config.errorHandler = (error, instance, info) => {
  console.error('Global error handler:', error, info)

  // Cancel all active requests on unhandled errors
  globalRequestManager.cancelAllRequests()
}

// Add unhandled promise rejection handler
window.addEventListener('unhandledrejection', (event) => {
  console.error('Unhandled promise rejection:', event.reason)
  event.preventDefault()
})

// Initialize stores
const pinia = createPinia()
app.use(pinia)

// Initialize stores after plugin installation
const chatStore = useChatStore()
const settingsStore = useSettingsStore()
const uiStore = useUIStore()

// Wait for stores to initialize before mounting
app.mount('#app')

// Initialize stores after app is mounted
setTimeout(() => {
  chatStore.initialize()
  settingsStore.initialize()
  uiStore.initialize()
}, 100)

// Set up cleanup on page unload
window.addEventListener('beforeunload', () => {
  console.log('Cleaning up requests before page unload...')
  globalRequestManager.cancelAllRequests()
})

// Set up visibility change handler to pause/resume requests when tab becomes hidden/visible
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    console.log('Page hidden, pausing health checks...')
  } else {
    console.log('Page visible, resuming health checks...')
    globalRequestManager.healthCheck()
  }
})

// Development: expose request managers to window for debugging
if (import.meta.env.DEV) {
  (window as any).requestManager = globalRequestManager
  (window as any).deduplicationManager = requestDeduplicationManager

  // Import test functions in development
  import('./utils/test-request-optimization').then(tests => {
    (window as any).requestOptimizationTests = tests
  })
}
