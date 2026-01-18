<script setup lang="ts">
import { onMounted, onUnmounted, nextTick, ref, computed } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import { useUIStore, useSettingsStore } from '@/stores'
import { AppHeader } from '@/components/ui'
import { AppSidebar } from '@/components/ui'
import { NotificationContainer } from '@/components/ui'
import { LoadingOverlay } from '@/components/ui'
import { ModalContainer } from '@/components/ui'
import { KeyboardShortcuts } from '@/components/ui'
import { ThreeBackground } from '@/components/3d'
import { AnimatedBackground } from '@/components/ui'
import { SessionManager } from '@/components/chat'
import { useGsapAnimations } from '@/composables/useGsapAnimations'

const uiStore = useUIStore()
const settingsStore = useSettingsStore()
const appRef = ref<HTMLElement>()
const route = useRoute()

const showAppHeader = computed(() => !route.path.startsWith('/chat'))

// GSAP animations
const { fadeIn, fadeOut, slideIn } = useGsapAnimations()

// Session manager state
const showSessionManager = ref(false)

// Handle keyboard shortcuts
const handleGlobalKeydown = (event: KeyboardEvent) => {
  // Focus mode with Ctrl/Cmd + Shift + F
  if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key === 'F') {
    event.preventDefault()
    uiStore.setFocusMode(!uiStore.focusMode)
  }

  // Settings with Ctrl/Cmd + ,
  if ((event.ctrlKey || event.metaKey) && event.key === ',') {
    event.preventDefault()
    // Navigate to settings
  }

  // Session Manager with Ctrl/Cmd + Shift + S
  if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key === 'S') {
    event.preventDefault()
    showSessionManager.value = !showSessionManager.value
  }

  // Session Manager with Ctrl/Cmd + J (for "journal" or "history")
  if ((event.ctrlKey || event.metaKey) && event.key === 'j') {
    event.preventDefault()
    showSessionManager.value = !showSessionManager.value
  }
}

// Handle connection status
const handleConnectionChange = () => {
  uiStore.setOnlineStatus(navigator.onLine)
}

// Handle route transitions
const onRouteEnter = (el: Element) => {
  if (settingsStore.animationsEnabled) {
    fadeIn(el as HTMLElement, { duration: 0.5, delay: 0.1 })
  }
}

const onRouteLeave = (el: Element, done: () => void) => {
  if (settingsStore.animationsEnabled) {
    const animation = fadeOut(el as HTMLElement, { duration: 0.3 })
    animation.eventCallback('onComplete', done)
  } else {
    done()
  }
}

onMounted(async () => {
  await nextTick()

  // Add global event listeners
  document.addEventListener('keydown', handleGlobalKeydown)
  window.addEventListener('online', handleConnectionChange)
  window.addEventListener('offline', handleConnectionChange)

  // Set initial connection status
  uiStore.setOnlineStatus(navigator.onLine)

  // Add global styles for transitions
  document.documentElement.style.setProperty('--transition-duration', '300ms')

  // Animate app entry if animations are enabled
  if (settingsStore.animationsEnabled && appRef.value) {
    slideIn(appRef.value, 'up', { duration: 0.8, delay: 0.2 })
  }
})

onUnmounted(() => {
  // Clean up event listeners
  document.removeEventListener('keydown', handleGlobalKeydown)
  window.removeEventListener('online', handleConnectionChange)
  window.removeEventListener('offline', handleConnectionChange)
})
</script>

<template>
  <div ref="appRef" id="app" :class="[
    'min-h-screen bg-gray-950 text-gray-100 transition-colors duration-300',
    {
      'focus-mode': uiStore.focusMode,
      'fullscreen-mode': uiStore.fullscreenMode,
      'mobile': uiStore.isMobile,
      'tablet': uiStore.isTablet,
      'desktop': uiStore.isDesktop,
      'dark': settingsStore.isDarkTheme,
      'animations-disabled': !settingsStore.animationsEnabled
    }
  ]">
    <!-- Skip to main content for accessibility -->
    <a
      href="#main-content"
      class="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 bg-primary-600 text-white px-4 py-2 rounded-lg z-50 focus:ring-2 focus:ring-offset-2 focus:ring-offset-dark-bg focus:ring-primary-500 font-medium"
    >
      跳转到主内容
    </a>

    <!-- Connection Status Indicator -->
    <div
      v-if="!uiStore.isOnline"
      class="fixed top-0 left-0 right-0 bg-red-500 text-white text-center py-2 z-50 text-sm"
    >
      ⚠️ You are currently offline. Some features may not be available.
    </div>

    <!-- Header -->
    <AppHeader v-if="showAppHeader" />

    <!-- Main Layout -->
    <div class="flex h-[calc(100vh-4rem)]">
      <!-- Sidebar -->
      <AppSidebar />

      <!-- Main Content -->
      <main
        id="main-content"
        class="flex-1 overflow-hidden relative"
        :class="{
          'ml-0 lg:ml-64': !uiStore.isMobile,
          'ml-0': uiStore.isMobile
        }"
      >
        <!-- Router View -->
        <RouterView v-slot="{ Component, route }">
          <Transition
            name="page"
            mode="out-in"
            appear
            @enter="onRouteEnter"
            @leave="onRouteLeave"
          >
            <component
              :is="Component"
              :key="route.path"
              class="h-full"
            />
          </Transition>
        </RouterView>

        <!-- Loading Overlay -->
        <LoadingOverlay />

        <!-- Modal Container -->
        <ModalContainer />

        <!-- Notification Container -->
        <NotificationContainer />

        <!-- Keyboard Shortcuts Help -->
        <KeyboardShortcuts v-if="settingsStore.keyboardShortcutsEnabled" />
      </main>
    </div>

    <!-- Three.js Background (if enabled) -->
    <ThreeBackground
      :enabled="settingsStore.threeDEnabled"
      :interactive="true"
      :particle-count="150"
    />

    <!-- GSAP Animated Background (if enabled and 3D is disabled) -->
    <AnimatedBackground
      v-if="!settingsStore.threeDEnabled && settingsStore.animationsEnabled"
      variant="particles"
      :intensity="settingsStore.animationsEnabled ? 'normal' : 'subtle'"
      :interactive="true"
    />

    <!-- Session Manager Modal -->
    <SessionManager
      :is-open="showSessionManager"
      @close="showSessionManager = false"
    />
  </div>
</template>

<style scoped>
/* Page transitions */
.page-enter-active,
.page-leave-active {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.page-enter-from {
  opacity: 0;
  transform: translateX(20px);
}

.page-leave-to {
  opacity: 0;
  transform: translateX(-20px);
}

/* Focus mode styles */
.focus-mode {
  @apply overflow-hidden;
}

.focus-mode::before {
  content: '';
  @apply fixed inset-0 bg-black/80 z-40 pointer-events-none;
}

.focus-mode main {
  @apply z-50 relative;
}

/* Fullscreen mode styles */
.fullscreen-mode {
  @apply h-screen overflow-hidden;
}

.fullscreen-mode .header,
.fullscreen-mode .sidebar {
  @apply hidden;
}

/* Animation disabled styles */
.animations-disabled * {
  animation-duration: 0.01ms !important;
  animation-iteration-count: 1 !important;
  transition-duration: 0.01ms !important;
}

/* Smooth scroll behavior */
html {
  scroll-behavior: smooth;
}

/* Custom scrollbar */
::-webkit-scrollbar {
  @apply w-2;
}

::-webkit-scrollbar-track {
  @apply bg-gray-900;
}

::-webkit-scrollbar-thumb {
  @apply bg-gray-700 rounded-full;
}

::-webkit-scrollbar-thumb:hover {
  @apply bg-gray-600;
}

/* Selection styles */
::selection {
  @apply bg-primary-600/30;
}

/* High contrast mode support */
@media (prefers-contrast: high) {
  .chat-bubble {
    @apply border-2 border-current;
  }
}

/* Reduced motion support */
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
</style>
