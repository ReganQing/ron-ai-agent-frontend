import './assets/main.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { gsap } from 'gsap'

import App from './App.vue'
import router from './router'

// Initialize stores
import { useChatStore, useSettingsStore, useUIStore } from '@/stores'

// 旧架构的 request-manager 已在 Phase 1 中移除
// 新架构使用 ChatClient + SSEManager + HttpClient

const app = createApp(App)

// Create Pinia instance once
const pinia = createPinia()

// Plugins
app.use(pinia)
app.use(router)

// Global properties
app.config.globalProperties.$gsap = gsap

// Add global error handler for unhandled promise rejections
app.config.errorHandler = (error, instance, info) => {
  console.error('Global error handler:', error, info)
}

// Add unhandled promise rejection handler
window.addEventListener('unhandledrejection', (event) => {
  console.error('Unhandled promise rejection:', event.reason)
  event.preventDefault()
})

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
  console.log('Cleaning up before page unload...')
  // 新架构中，ChatClient 会自动管理连接清理
})

// Development: expose app instance for debugging
if (import.meta.env.DEV) {
  (window as any).app = app
  (window as any).pinia = pinia
}
