<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useChatStore, useSettingsStore, useUIStore } from '@/stores'
import { useResponsive } from '@/composables/useResponsive'
import { ChatMessages, MessageInput, VoiceControls } from '@/components/chat'
import { BaseButton, BaseIcon } from '@/components/ui'

const route = useRoute()
const router = useRouter()
const chatStore = useChatStore()
const settingsStore = useSettingsStore()
const uiStore = useUIStore()
const responsive = useResponsive()

const currentModel = ref<'ronManus' | 'bookApp'>('ronManus')
const isLoading = ref(false)
const chatContainerRef = ref<HTMLElement>()
const showVoiceControls = ref(false)

// Computed properties
const currentConversation = computed(() => chatStore.currentConversation)
const conversationTitle = computed(() => chatStore.conversationTitle)
// Input should always be enabled for better UX
// Send button will be disabled when appropriate
const canEdit = computed(() => {
  return true
})

// Send message
const sendMessage = async (message: string) => {
  if (!message.trim()) return

  try {
    isLoading.value = true
    await chatStore.sendMessage(message, currentModel.value)
  } catch (error) {
    uiStore.showError('Failed to send message', error instanceof Error ? error.message : 'Unknown error')
  } finally {
    isLoading.value = false
  }
}

// Handle typing events
const handleTyping = (isTyping: boolean) => {
  // You could emit typing indicators to other users if needed
  console.log('User typing:', isTyping)
}

// Switch conversation
const switchConversation = (conversationId: string) => {
  chatStore.setCurrentConversation(conversationId)
  router.push(`/chat/${conversationId}`)
}

// Create new conversation
const createNewConversation = () => {
  const conversationId = chatStore.createConversation(currentModel.value)
  router.push(`/chat/${conversationId}`)
}

// Model selection
const switchModel = (model: 'ronManus' | 'bookApp') => {
  currentModel.value = model
  if (!chatStore.currentConversationId) {
    createNewConversation()
  }
}

// Watch route changes
watch(
  () => route.params.conversationId,
  (conversationId) => {
    if (conversationId) {
      chatStore.setCurrentConversation(conversationId as string)
    }
  },
  { immediate: true }
)

// Touch event handlers for mobile gestures
const handleTouchStart = (event: TouchEvent) => {
  if (responsive.isTouchDevice.value) {
    uiStore.handleTouchStart(event)
  }
}

const handleTouchMove = (event: TouchEvent) => {
  if (responsive.isTouchDevice.value) {
    uiStore.handleTouchMove(event)
  }
}

const handleTouchEnd = (event: TouchEvent) => {
  if (responsive.isTouchDevice.value) {
    uiStore.handleTouchEnd(event)
  }
}

// Handle swipe events from UI store
const handleSwipe = (event: CustomEvent) => {
  const { direction } = event.detail

  if (direction === 'right' && responsive.isMobile.value) {
    // Open sidebar on right swipe
    uiStore.setSidebarOpen(true)
  } else if (direction === 'left' && responsive.isMobile.value) {
    // Close sidebar on left swipe
    uiStore.setSidebarOpen(false)
  }
}

// Handle pull-to-refresh
const handlePullToRefresh = async (event: CustomEvent) => {
  if (responsive.isMobile.value) {
    // Refresh conversation or create new conversation
    if (chatStore.currentConversationId) {
      await chatStore.loadConversation(chatStore.currentConversationId)
    } else {
      createNewConversation()
    }
  }
}

// Toggle voice controls on mobile
const toggleVoiceControls = () => {
  showVoiceControls.value = !showVoiceControls.value
}

// Computed responsive styles
const chatContainerClasses = computed(() => {
  return {
    'h-full flex flex-col bg-secondary-900': true,
    'pb-16': responsive.isMobile.value && showVoiceControls.value, // Add padding for voice controls
    'pt-safe-area-inset-top': responsive.isMobile.value,
    'pb-safe-area-inset-bottom': responsive.isMobile.value
  }
})

const headerClasses = computed(() => {
  return {
    'flex items-center justify-between p-4 border-b border-secondary-700 bg-secondary-800/50 backdrop-blur-sm': true,
    'p-3': responsive.isMobile.value, // Smaller padding on mobile
    'px-4 py-3': responsive.isMobile.value
  }
})

// Initialize
onMounted(() => {
  // Set conversation from route params if available
  const conversationId = route.params.conversationId as string
  if (conversationId) {
    chatStore.setCurrentConversation(conversationId)
  } else if (!chatStore.currentConversationId) {
    // Create new conversation if none exists
    createNewConversation()
  }

  // Add mobile touch event listeners
  if (responsive.isTouchDevice.value && chatContainerRef.value) {
    const container = chatContainerRef.value
    container.addEventListener('touchstart', handleTouchStart, { passive: true })
    container.addEventListener('touchmove', handleTouchMove, { passive: true })
    container.addEventListener('touchend', handleTouchEnd, { passive: true })
  }

  // Add custom event listeners
  window.addEventListener('swipe', handleSwipe as EventListener)
  window.addEventListener('pull-to-refresh', handlePullToRefresh as EventListener)
})

onUnmounted(() => {
  // Remove mobile touch event listeners
  if (chatContainerRef.value) {
    const container = chatContainerRef.value
    container.removeEventListener('touchstart', handleTouchStart)
    container.removeEventListener('touchmove', handleTouchMove)
    container.removeEventListener('touchend', handleTouchEnd)
  }

  // Remove custom event listeners
  window.removeEventListener('swipe', handleSwipe as EventListener)
  window.removeEventListener('pull-to-refresh', handlePullToRefresh as EventListener)
})
</script>

<template>
  <div ref="chatContainerRef" :class="chatContainerClasses">
    <!-- Chat Header -->
    <header :class="headerClasses">
      <div class="flex items-center space-x-4">
        <!-- Back Button (Mobile) -->
        <BaseButton
          v-if="uiStore.isMobile"
          variant="ghost"
          size="sm"
          @click="router.back()"
          aria-label="Go back"
        >
          <BaseIcon name="arrow-left" class="w-5 h-5" />
        </BaseButton>

        <!-- Conversation Title -->
        <div class="flex items-center space-x-2">
          <BaseIcon name="message-circle" class="w-5 h-5 text-primary-400" />
          <h1 class="text-lg font-semibold text-secondary-100">
            {{ conversationTitle }}
          </h1>
        </div>
      </div>

      <div class="flex items-center space-x-2">
        <!-- Model Selector -->
        <div class="flex items-center space-x-1 bg-secondary-700 rounded-lg p-1">
          <BaseButton
            variant="ghost"
            size="xs"
            :class="{
              'bg-primary-600 text-white': currentModel === 'ronManus',
              'text-secondary-300': currentModel !== 'ronManus'
            }"
            @click="switchModel('ronManus')"
          >
            RonManus
          </BaseButton>
          <BaseButton
            variant="ghost"
            size="xs"
            :class="{
              'bg-primary-600 text-white': currentModel === 'bookApp',
              'text-secondary-300': currentModel !== 'bookApp'
            }"
            @click="switchModel('bookApp')"
          >
            BookApp
          </BaseButton>
        </div>

        <!-- Voice Toggle (Mobile) -->
        <BaseButton
          v-if="responsive.isMobile"
          variant="ghost"
          size="sm"
          :class="{
            'text-primary-400': settingsStore.voiceSettings.enabled,
            'text-secondary-400': !settingsStore.voiceSettings.enabled
          }"
          @click="toggleVoiceControls"
          aria-label="Toggle voice controls"
        >
          <BaseIcon name="mic" class="w-5 h-5" />
        </BaseButton>

        <!-- Voice Toggle (Desktop) -->
        <BaseButton
          v-else
          variant="ghost"
          size="sm"
          :class="{
            'text-primary-400': settingsStore.voiceSettings.enabled,
            'text-secondary-400': !settingsStore.voiceSettings.enabled
          }"
          @click="settingsStore.setVoiceEnabled(!settingsStore.voiceSettings.enabled)"
          aria-label="Toggle voice"
        >
          <BaseIcon name="mic" class="w-5 h-5" />
        </BaseButton>

        <!-- New Conversation -->
        <BaseButton
          variant="ghost"
          size="sm"
          @click="createNewConversation"
          aria-label="New conversation"
        >
          <BaseIcon name="plus" class="w-5 h-5" />
        </BaseButton>
      </div>
    </header>

    <!-- Chat Messages -->
    <main class="flex-1 relative overflow-hidden">
      <ChatMessages
        :messages="currentConversation?.messages"
        :is-loading="chatStore.isLoading === 'loading'"
        :auto-scroll="true"
        :show-timestamps="true"
      />

      <!-- Loading Overlay for Initial Load -->
      <div
        v-if="!currentConversation && chatStore.isLoading === 'loading'"
        class="absolute inset-0 bg-secondary-900/80 backdrop-blur-sm flex items-center justify-center z-10"
      >
        <div class="text-center">
          <div class="animate-spin w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full mx-auto mb-4"></div>
          <p class="text-secondary-300">Loading conversation...</p>
        </div>
      </div>
    </main>

    <!-- Chat Input -->
    <footer class="bg-secondary-800 border-t border-secondary-700">
      <MessageInput
        :disabled="false"
        :placeholder="`Type your message to ${currentModel === 'ronManus' ? 'RonManus' : 'BookApp'}...`"
        :max-length="4000"
        :auto-focus="true"
        @send="sendMessage"
        @typing="handleTyping"
      />

      <!-- Model Info Footer -->
      <div class="px-4 pb-2 text-xs text-secondary-500 text-center">
        <span v-if="currentModel === 'ronManus'">
          RonManus AI Assistant • Tool-calling enabled • Streaming responses
        </span>
        <span v-else>
          BookApp AI • Book recommendations • Streaming responses
        </span>
      </div>
    </footer>

    <!-- Mobile Voice Controls Overlay -->
    <Transition
      v-if="responsive.isMobile"
      name="voice-controls"
      enter-active-class="transition-all duration-300 ease-out"
      enter-from-class="opacity-0 transform translate-y-full"
      enter-to-class="opacity-100 transform translate-y-0"
      leave-active-class="transition-all duration-300 ease-in"
      leave-from-class="opacity-100 transform translate-y-0"
      leave-to-class="opacity-0 transform translate-y-full"
    >
      <div
        v-if="showVoiceControls"
        class="fixed bottom-0 left-0 right-0 bg-secondary-800 border-t border-secondary-700 p-4 z-50"
        :class="{ 'pb-safe-area-inset-bottom': responsive.isMobile.value }"
      >
        <div class="flex items-center justify-between mb-3">
          <h3 class="text-sm font-medium text-secondary-200">Voice Controls</h3>
          <BaseButton
            variant="ghost"
            size="xs"
            @click="toggleVoiceControls"
            aria-label="Close voice controls"
          >
            <BaseIcon name="x" class="w-4 h-4" />
          </BaseButton>
        </div>

        <VoiceControls
          :compact="true"
          @close="toggleVoiceControls"
        />
      </div>
    </Transition>

    <!-- Mobile Pull-to-Refresh Indicator -->
    <div
      v-if="responsive.isMobile && uiStore.isPullToRefresh"
      class="fixed top-0 left-0 right-0 h-12 bg-primary-600/20 flex items-center justify-center z-40"
    >
      <div class="flex items-center space-x-2 text-primary-400">
        <BaseIcon name="refresh-cw" class="w-4 h-4 animate-spin" />
        <span class="text-sm">Refreshing...</span>
      </div>
    </div>

    <!-- Voice Status Indicator -->
    <div
      v-if="settingsStore.voiceSettings.enabled && !responsive.isMobile"
      class="fixed bottom-20 left-4 text-xs text-secondary-500"
    >
      <div class="flex items-center space-x-1">
        <BaseIcon name="mic" class="w-3 h-3" />
        <span>Voice enabled</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.chat-view {
  height: 100%;
  display: flex;
  flex-direction: column;
  contain: layout;
}

/* Header styles */
header {
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}

/* Model selector animations */
.model-selector {
  transition: all 0.2s ease;
}

.model-selector button {
  transition: all 0.2s ease;
}

/* Loading animation */
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.animate-spin {
  animation: spin 1s linear infinite;
}

/* Voice status indicator */
.voice-status {
  animation: pulse 2s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% {
    opacity: 0.7;
  }
  50% {
    opacity: 1;
  }
}

/* Responsive adjustments */
@media (max-width: 768px) {
  header {
    padding: 12px 16px;
  }

  h1 {
    font-size: 1rem;
  }

  .model-selector {
    flex-direction: column;
    gap: 2px;
  }
}

/* Accessibility */
@media (prefers-reduced-motion: reduce) {
  .animate-spin {
    animation: none;
  }

  .voice-status {
    animation: none;
  }

  * {
    transition-duration: 0.01ms !important;
  }
}

/* High contrast mode */
@media (prefers-contrast: high) {
  header {
    border-color: currentColor;
  }

  .model-selector {
    border: 2px solid currentColor;
  }
}
</style>