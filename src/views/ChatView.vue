<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useResponsive } from '@/composables/useResponsive'
import { useChatStore, useUIStore, useSettingsStore } from '@/stores'
import { ChatMessages, MessageInput, VoiceControls } from '@/components/chat'
import { BaseButton, BaseIcon } from '@/components/ui'

const chatStore = useChatStore()
const uiStore = useUIStore()
const settingsStore = useSettingsStore()
const responsive = useResponsive()

const chatContainerRef = ref<HTMLElement>()
const showVoiceControls = ref(false)
const sidebarCollapsed = ref(false)
const searchQuery = ref('')

const currentMessages = computed(() => chatStore.currentMessages)
const conversationTitle = computed(() => chatStore.conversationTitle)
const isLoading = computed(() => chatStore.isLoading === 'loading')
const voiceEnabled = computed(() => settingsStore.voiceSettings.enabled)
const isMobile = computed(() => responsive.isMobile.value)

const currentModel = computed(() => {
  return chatStore.currentConversation?.model || 'ronManus'
})

const allConversations = computed(() => {
  return chatStore.allConversations
})

const filteredConversations = computed(() => {
  if (!searchQuery.value) return allConversations.value
  return allConversations.value.filter((conv) =>
    conv.title?.toLowerCase().includes(searchQuery.value.toLowerCase()),
  )
})

const sendMessage = async (message: string) => {
  if (!message.trim()) return
  try {
    await chatStore.sendMessage(message, currentModel.value)
  } catch (error) {
    console.error('发送消息失败:', error)
  }
}

const handleTyping = (isTyping: boolean) => {
  console.log('Typing:', isTyping)
}

const switchModel = async (model: 'ronManus' | 'bookApp') => {
  const newConversationId = chatStore.createConversation(model)
  chatStore.setCurrentConversation(newConversationId)
}

const createNewConversation = () => {
  switchModel(currentModel.value)
}

const selectConversation = (id: string) => {
  chatStore.setCurrentConversation(id)
}

const toggleSidebar = () => {
  sidebarCollapsed.value = !sidebarCollapsed.value
}

const toggleVoiceControls = () => {
  showVoiceControls.value = !showVoiceControls.value
}

const toggleVoice = () => {
  settingsStore.setVoiceEnabled(!voiceEnabled.value)
}

const deleteConversation = (id: string, event: Event) => {
  event.stopPropagation()
  chatStore.deleteConversation(id)
}

const handleKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && !isMobile.value) {
    sidebarCollapsed.value = true
  }
  if ((e.ctrlKey || e.metaKey) && e.key === 'b') {
    e.preventDefault()
    toggleSidebar()
  }
}

onMounted(() => {
  document.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  document.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <div ref="chatContainerRef" class="chat-view-container h-full flex">
    <!-- Left Sidebar - Conversation List -->
    <aside
      class="sidebar-glass"
      :class="[
        'transition-all duration-300 ease-in-out',
        isMobile ? 'fixed inset-y-0 left-0 z-40 w-72' : '',
        sidebarCollapsed && !isMobile ? 'w-0 overflow-hidden' : 'w-72',
        isMobile && sidebarCollapsed ? '-translate-x-full' : 'translate-x-0',
      ]"
    >
      <div class="h-full flex flex-col glass-panel">
        <!-- Sidebar Header -->
        <div class="sidebar-header p-4 border-b border-white/10">
          <div class="flex items-center justify-between mb-4">
            <h2 class="text-lg font-semibold text-white/90">对话列表</h2>
            <BaseButton
              v-if="isMobile"
              variant="ghost"
              size="sm"
              @click="sidebarCollapsed = true"
              class="text-white/60 hover:text-white"
            >
              <BaseIcon name="x" class="w-5 h-5" />
            </BaseButton>
          </div>

          <!-- Search -->
          <div class="relative">
            <BaseIcon
              name="search"
              class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40"
            />
            <input
              v-model="searchQuery"
              type="text"
              placeholder="搜索对话..."
              class="w-full pl-10 pr-4 py-2 bg-white/5 border border-white/10 rounded-xl text-sm text-white/90 placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-primary-500/50 focus:border-transparent transition-all"
            />
          </div>
        </div>

        <!-- New Chat Button -->
        <div class="p-3">
          <button
            @click="createNewConversation"
            class="w-full flex items-center justify-center gap-2 py-3 px-4 bg-gradient-to-r from-primary-500/80 to-primary-600/80 hover:from-primary-500 hover:to-primary-600 text-white rounded-xl font-medium transition-all duration-200 shadow-lg shadow-primary-500/20 hover:shadow-primary-500/30"
          >
            <BaseIcon name="plus" class="w-5 h-5" />
            <span>新建对话</span>
          </button>
        </div>

        <!-- Conversation List -->
        <div class="flex-1 overflow-y-auto p-3 space-y-2">
          <div v-if="filteredConversations.length === 0" class="text-center py-8">
            <BaseIcon name="message-square" class="w-12 h-12 mx-auto text-white/20 mb-3" />
            <p class="text-white/40 text-sm">暂无对话记录</p>
          </div>

          <div
            v-for="conv in filteredConversations"
            :key="conv.id"
            @click="selectConversation(conv.id)"
            class="conversation-item group p-3 rounded-xl cursor-pointer transition-all duration-200"
            :class="[
              conv.id === chatStore.currentConversationId
                ? 'bg-primary-500/20 border border-primary-500/30'
                : 'bg-white/5 hover:bg-white/10 border border-transparent',
            ]"
          >
            <div class="flex items-start justify-between">
              <div class="flex-1 min-w-0">
                <h3 class="text-sm font-medium text-white/90 truncate">
                  {{ conv.title || '新对话' }}
                </h3>
                <p class="text-xs text-white/40 mt-1 truncate">
                  {{ conv.model === 'ronManus' ? 'RonManus' : 'BookApp' }}
                </p>
              </div>
              <button
                @click="deleteConversation(conv.id, $event)"
                class="opacity-0 group-hover:opacity-100 p-1 hover:bg-white/10 rounded transition-all"
              >
                <BaseIcon name="trash-2" class="w-4 h-4 text-white/40 hover:text-red-400" />
              </button>
            </div>
          </div>
        </div>

        <!-- Model Selector -->
        <div class="p-3 border-t border-white/10">
          <div class="flex gap-2">
            <button
              @click="switchModel('ronManus')"
              class="flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-all"
              :class="[
                currentModel === 'ronManus'
                  ? 'bg-primary-500/30 text-primary-300 border border-primary-500/50'
                  : 'bg-white/5 text-white/60 hover:bg-white/10 border border-transparent',
              ]"
            >
              RonManus
            </button>
            <button
              @click="switchModel('bookApp')"
              class="flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-all"
              :class="[
                currentModel === 'bookApp'
                  ? 'bg-primary-500/30 text-primary-300 border border-primary-500/50'
                  : 'bg-white/5 text-white/60 hover:bg-white/10 border border-transparent',
              ]"
            >
              BookApp
            </button>
          </div>
        </div>
      </div>
    </aside>

    <!-- Mobile Sidebar Overlay -->
    <Transition
      enter-active-class="transition-opacity duration-300"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition-opacity duration-300"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="isMobile && !sidebarCollapsed"
        class="fixed inset-0 bg-black/50 backdrop-blur-sm z-30"
        @click="sidebarCollapsed = true"
      />
    </Transition>

    <!-- Right Content - Chat Area -->
    <main class="flex-1 flex flex-col min-w-0 h-full">
      <!-- Chat Header -->
      <header class="chat-header-glass px-4 py-3 flex items-center justify-between">
        <div class="flex items-center gap-3">
          <!-- Toggle Sidebar Button -->
          <button
            @click="toggleSidebar"
            class="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-white/70 hover:text-white transition-all"
          >
            <BaseIcon :name="sidebarCollapsed ? 'menu' : 'x'" class="w-5 h-5" />
          </button>

          <div class="flex items-center gap-2">
            <div
              class="w-8 h-8 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center"
            >
              <BaseIcon name="bot" class="w-4 h-4 text-white" />
            </div>
            <div>
              <h1 class="text-base font-semibold text-white/90">{{ conversationTitle }}</h1>
              <p class="text-xs text-white/40">
                {{ currentModel === 'ronManus' ? 'RonManus AI' : 'BookApp AI' }}
              </p>
            </div>
          </div>
        </div>

        <div class="flex items-center gap-2">
          <!-- Voice Toggle -->
          <button
            @click="isMobile ? toggleVoiceControls() : toggleVoice()"
            class="p-2 rounded-lg transition-all"
            :class="[
              voiceEnabled
                ? 'bg-primary-500/20 text-primary-400'
                : 'bg-white/5 text-white/60 hover:bg-white/10 hover:text-white',
            ]"
          >
            <BaseIcon name="mic" class="w-5 h-5" />
          </button>
        </div>
      </header>

      <!-- Chat Messages -->
      <div class="flex-1 overflow-hidden">
        <ChatMessages
          :messages="currentMessages"
          :is-loading="isLoading"
          :auto-scroll="true"
          :show-timestamps="true"
        />
      </div>

      <!-- Chat Input -->
      <footer class="chat-footer-glass">
        <MessageInput
          :disabled="isLoading"
          :placeholder="`向 ${currentModel === 'ronManus' ? 'RonManus' : 'BookApp'} 发送消息…`"
          :max-length="4000"
          :auto-focus="true"
          @send="sendMessage"
          @typing="handleTyping"
        />
      </footer>
    </main>

    <!-- Mobile Voice Controls -->
    <Transition
      v-if="isMobile"
      name="voice-controls"
      enter-active-class="transition-all duration-300 ease-out"
      enter-from-class="opacity-0 translate-y-full"
      enter-to-class="opacity-100 translate-y-0"
      leave-active-class="transition-all duration-300 ease-in"
      leave-from-class="opacity-100 translate-y-0"
      leave-to-class="opacity-0 translate-y-full"
    >
      <div
        v-if="showVoiceControls"
        class="fixed bottom-0 left-0 right-0 glass-panel rounded-t-2xl p-4 z-50"
      >
        <div class="flex items-center justify-between mb-3">
          <h3 class="text-sm font-medium text-white/90">语音控制</h3>
          <BaseButton
            variant="ghost"
            size="xs"
            @click="toggleVoiceControls"
            class="text-white/60 hover:text-white"
          >
            <BaseIcon name="x" class="w-4 h-4" />
          </BaseButton>
        </div>
        <VoiceControls :compact="true" @close="toggleVoiceControls" />
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.chat-view-container {
  background: linear-gradient(135deg, #0f0f1a 0%, #1a1a2e 50%, #16213e 100%);
  position: relative;
}

.chat-view-container::before {
  content: '';
  position: absolute;
  inset: 0;
  background:
    radial-gradient(ellipse at 20% 20%, rgba(59, 130, 246, 0.08) 0%, transparent 50%),
    radial-gradient(ellipse at 80% 80%, rgba(139, 92, 246, 0.06) 0%, transparent 50%),
    radial-gradient(ellipse at 50% 50%, rgba(59, 130, 246, 0.04) 0%, transparent 70%);
  pointer-events: none;
}

/* Glass Panel Base */
.glass-panel {
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.08) 0%, rgba(255, 255, 255, 0.04) 100%);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  box-shadow:
    0 8px 32px rgba(0, 0, 0, 0.3),
    inset 0 1px 0 rgba(255, 255, 255, 0.1);
}

/* Sidebar Glass Effect */
.sidebar-glass {
  position: relative;
  z-index: 10;
}

.sidebar-glass .glass-panel {
  border-radius: 0;
  border-left: none;
  border-top: none;
  border-bottom: none;
}

/* Chat Header Glass Effect */
.chat-header-glass {
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.06) 0%, rgba(255, 255, 255, 0.02) 100%);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.2);
}

/* Chat Footer Glass Effect */
.chat-footer-glass {
  background: linear-gradient(0deg, rgba(255, 255, 255, 0.06) 0%, rgba(255, 255, 255, 0.02) 100%);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  box-shadow: 0 -4px 16px rgba(0, 0, 0, 0.2);
}

/* Conversation Item Hover Effect */
.conversation-item {
  position: relative;
  overflow: hidden;
}

.conversation-item::before {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, transparent 100%);
  opacity: 0;
  transition: opacity 0.2s ease;
}

.conversation-item:hover::before {
  opacity: 1;
}

/* Custom Scrollbar for Sidebar */
.sidebar-glass .overflow-y-auto::-webkit-scrollbar {
  width: 4px;
}

.sidebar-glass .overflow-y-auto::-webkit-scrollbar-track {
  background: transparent;
}

.sidebar-glass .overflow-y-auto::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 2px;
}

.sidebar-glass .overflow-y-auto::-webkit-scrollbar-thumb:hover {
  background: rgba(255, 255, 255, 0.2);
}

/* Input Focus Glow */
input:focus {
  box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.3);
}

/* Button Hover Effects */
button {
  transition: all 0.2s ease;
}

button:active {
  transform: scale(0.98);
}

/* Responsive Adjustments */
@media (max-width: 768px) {
  .sidebar-glass {
    box-shadow: 4px 0 24px rgba(0, 0, 0, 0.4);
  }

  .glass-panel {
    border-radius: 0;
  }
}

/* Animation for Sidebar */
.sidebar-glass {
  transition:
    width 0.3s cubic-bezier(0.4, 0, 0.2, 1),
    transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

/* Loading Animation */
@keyframes pulse-glow {
  0%,
  100% {
    box-shadow: 0 0 20px rgba(59, 130, 246, 0.3);
  }
  50% {
    box-shadow: 0 0 40px rgba(59, 130, 246, 0.5);
  }
}

/* Reduced Motion Support */
@media (prefers-reduced-motion: reduce) {
  .sidebar-glass,
  .glass-panel,
  .chat-header-glass,
  .chat-footer-glass,
  .conversation-item,
  button,
  input {
    transition: none;
  }

  .conversation-item::before {
    display: none;
  }
}

/* High Contrast Mode */
@media (prefers-contrast: high) {
  .glass-panel,
  .chat-header-glass,
  .chat-footer-glass {
    border-width: 2px;
    border-color: rgba(255, 255, 255, 0.3);
  }

  .conversation-item {
    border-width: 1px;
  }
}
</style>
