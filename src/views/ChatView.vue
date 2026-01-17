<script setup lang="ts">
import { ref, computed } from 'vue'
import { useResponsive } from '@/composables/useResponsive'
import { useChatStore, useUIStore, useSettingsStore } from '@/stores'
import { ChatMessages, MessageInput, VoiceControls } from '@/components/chat'
import { BaseButton, BaseIcon } from '@/components/ui'

// 使用 Store 替代 Props - 消除 Props drilling
const chatStore = useChatStore()
const uiStore = useUIStore()
const settingsStore = useSettingsStore()
const responsive = useResponsive()

const chatContainerRef = ref<HTMLElement>()
const showVoiceControls = ref(false)

// Computed properties - 从 Store 获取数据
const currentMessages = computed(() => chatStore.currentMessages)
const conversationTitle = computed(() => chatStore.conversationTitle)
const isLoading = computed(() => chatStore.isLoading === 'loading')
const voiceEnabled = computed(() => settingsStore.voiceSettings.enabled)
const isMobile = computed(() => responsive.isMobile.value)

// 当前模型（从当前会话获取，默认为 ronManus）
const currentModel = computed(() => {
  return chatStore.currentConversation?.model || 'ronManus'
})

// Send message - 直接调用 Store
const sendMessage = async (message: string) => {
  if (!message.trim()) return
  try {
    await chatStore.sendMessage(message, currentModel.value)
  } catch (error) {
    console.error('发送消息失败:', error)
  }
}

// Handle typing events
const handleTyping = (isTyping: boolean) => {
  // 可以用于显示"正在输入…"状态
  console.log('Typing:', isTyping)
}

// Model selection - 创建新会话并切换模型
const switchModel = async (model: 'ronManus' | 'bookApp') => {
  const newConversationId = chatStore.createConversation(model)
  chatStore.setCurrentConversation(newConversationId)
}

// Create new conversation - 直接调用 Store
const createNewConversation = () => {
  switchModel(currentModel.value)
}

// Toggle voice controls
const toggleVoiceControls = () => {
  showVoiceControls.value = !showVoiceControls.value
}

// Toggle voice - 直接更新 Settings Store
const toggleVoice = () => {
  settingsStore.setVoiceEnabled(!voiceEnabled.value)
}

// Computed responsive styles
const chatContainerClasses = computed(() => {
  return {
    'h-full flex flex-col bg-gray-950': true,
    'pb-16': responsive.isMobile.value && showVoiceControls.value
  }
})

const headerClasses = computed(() => {
  return {
    'flex items-center justify-between p-4 border-b border-gray-800 bg-gray-900/50 backdrop-blur-sm': true,
    'p-3': responsive.isMobile.value,
    'px-4 py-3': responsive.isMobile.value
  }
})
</script>

<template>
  <div ref="chatContainerRef" :class="chatContainerClasses">
    <!-- Chat Header -->
    <header :class="headerClasses">
      <div class="flex items-center space-x-4">
        <!-- Back Button (Mobile) -->
        <BaseButton
          v-if="isMobile"
          variant="ghost"
          size="sm"
          @click="() => {}"
          aria-label="返回"
        >
          <BaseIcon name="arrow-left" class="w-5 h-5" />
        </BaseButton>

        <!-- Conversation Title -->
        <div class="flex items-center space-x-2">
          <BaseIcon name="message-circle" class="w-5 h-5 text-primary-400" />
          <h1 class="text-lg font-semibold text-gray-100">
            {{ conversationTitle }}
          </h1>
        </div>
      </div>

      <div class="flex items-center space-x-2">
        <!-- Model Selector -->
        <div class="flex items-center space-x-1 bg-gray-800 rounded-lg p-1">
          <BaseButton
            variant="ghost"
            size="xs"
            :class="{
              'bg-primary-600 text-white': currentModel === 'ronManus',
              'text-gray-300': currentModel !== 'ronManus'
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
              'text-gray-300': currentModel !== 'bookApp'
            }"
            @click="switchModel('bookApp')"
          >
            BookApp
          </BaseButton>
        </div>

        <!-- Voice Toggle (Mobile) -->
        <BaseButton
          v-if="isMobile"
          variant="ghost"
          size="sm"
          :class="{
            'text-primary-400': voiceEnabled,
            'text-gray-400': !voiceEnabled
          }"
          @click="toggleVoiceControls"
          aria-label="切换语音控制"
        >
          <BaseIcon name="mic" class="w-5 h-5" />
        </BaseButton>

        <!-- Voice Toggle (Desktop) -->
        <BaseButton
          v-else
          variant="ghost"
          size="sm"
          :class="{
            'text-primary-400': voiceEnabled,
            'text-gray-400': !voiceEnabled
          }"
          @click="toggleVoice"
          aria-label="切换语音"
        >
          <BaseIcon name="mic" class="w-5 h-5" />
        </BaseButton>

        <!-- New Conversation -->
        <BaseButton
          variant="ghost"
          size="sm"
          @click="createNewConversation"
          aria-label="新建对话"
        >
          <BaseIcon name="plus" class="w-5 h-5" />
        </BaseButton>
      </div>
    </header>

    <!-- Chat Messages -->
    <main class="flex-1 relative overflow-hidden">
      <ChatMessages
        :messages="currentMessages"
        :is-loading="isLoading"
        :auto-scroll="true"
        :show-timestamps="true"
      />
    </main>

    <!-- Chat Input -->
    <footer class="bg-gray-900 border-t border-gray-800">
      <MessageInput
        :disabled="isLoading"
        :placeholder="`向 ${currentModel === 'ronManus' ? 'RonManus' : 'BookApp'} 发送消息…`"
        :max-length="4000"
        :auto-focus="true"
        @send="sendMessage"
        @typing="handleTyping"
      />

      <!-- Model Info Footer -->
      <div class="px-4 pb-2 text-xs text-gray-500 text-center">
        <span v-if="currentModel === 'ronManus'">
          RonManus AI Assistant • 工具调用已启用 • 流式响应
        </span>
        <span v-else>
          BookApp AI • 图书推荐 • 流式响应
        </span>
      </div>
    </footer>

    <!-- Mobile Voice Controls Overlay -->
    <Transition
      v-if="isMobile"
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
        class="fixed bottom-0 left-0 right-0 bg-gray-900 border-t border-gray-800 p-4 z-50"
      >
        <div class="flex items-center justify-between mb-3">
          <h3 class="text-sm font-medium text-gray-200">语音控制</h3>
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

    <!-- Voice Status Indicator -->
    <div
      v-if="voiceEnabled && !isMobile"
      class="fixed bottom-20 left-4 text-xs text-gray-500"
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