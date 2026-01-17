<script setup lang="ts">
import { computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useUIStore, useChatStore } from '@/stores'
import { BaseButton, BaseIcon } from '@/components/ui'

const router = useRouter()
const route = useRoute()
const uiStore = useUIStore()
const chatStore = useChatStore()

const isChatPage = computed(() => route.path.startsWith('/chat'))

const newConversation = () => {
  const conversationId = chatStore.createConversation()
  router.push(`/chat/${conversationId}`)
  uiStore.setSidebarOpen(false)
}

const navigateTo = (path: string) => {
  router.push(path)
  uiStore.setSidebarOpen(false)
}
</script>

<template>
  <aside
    v-show="uiStore.sidebarOpen || !uiStore.isMobile"
    data-sidebar
    class="sidebar fixed top-16 left-0 z-30 w-64 h-[calc(100vh-4rem)] bg-gray-900 border-r border-gray-800 transition-transform duration-300 ease-in-out"
    :class="{
      'translate-x-0': uiStore.sidebarOpen || !uiStore.isMobile,
      '-translate-x-full': !uiStore.sidebarOpen && uiStore.isMobile
    }"
  >
    <!-- Mobile Overlay -->
    <div
      v-if="uiStore.isMobile && uiStore.sidebarOpen"
      class="fixed inset-0 bg-black/50 z-20"
      @click="uiStore.setSidebarOpen(false)"
    />

    <!-- Sidebar Content -->
    <div class="relative h-full flex flex-col">
      <!-- New Conversation Button -->
      <div class="p-4 border-b border-gray-800">
        <BaseButton
          variant="primary"
          size="sm"
          class="w-full justify-start"
          @click="newConversation"
        >
          <BaseIcon name="plus" class="w-4 h-4 mr-2" />
          新建对话
        </BaseButton>
      </div>

      <!-- Conversation List -->
      <div class="flex-1 overflow-y-auto p-4">
        <h3 class="text-sm font-medium text-gray-400 mb-3">最近对话</h3>
        <div v-if="chatStore.allConversations.length === 0" class="text-sm text-gray-500 text-center py-8">
          还没有对话。开始一个新对话吧！
        </div>
        <!-- Conversation items will be added here -->
      </div>

      <!-- Bottom Navigation -->
      <div class="p-4 border-t border-gray-800 space-y-2">
        <BaseButton
          variant="ghost"
          size="sm"
          class="w-full justify-start"
          @click="navigateTo('/')"
          :class="{ 'bg-primary-600/20 text-primary-400': route.path === '/' }"
        >
          <BaseIcon name="home" class="w-4 h-4 mr-2" />
          首页
        </BaseButton>
        <BaseButton
          variant="ghost"
          size="sm"
          class="w-full justify-start"
          @click="navigateTo('/chat')"
          :class="{ 'bg-primary-600/20 text-primary-400': isChatPage }"
        >
          <BaseIcon name="message-circle" class="w-4 h-4 mr-2" />
          所有聊天
        </BaseButton>
        <BaseButton
          variant="ghost"
          size="sm"
          class="w-full justify-start"
          @click="navigateTo('/settings')"
          :class="{ 'bg-primary-600/20 text-primary-400': route.path === '/settings' }"
        >
          <BaseIcon name="settings" class="w-4 h-4 mr-2" />
          设置
        </BaseButton>
      </div>
    </div>
  </aside>
</template>

<style scoped>
.sidebar {
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}

/* Custom scrollbar for conversation list */
.overflow-y-auto::-webkit-scrollbar {
  @apply w-1;
}

.overflow-y-auto::-webkit-scrollbar-track {
  @apply bg-transparent;
}

.overflow-y-auto::-webkit-scrollbar-thumb {
  @apply bg-gray-700 rounded-full;
}

.overflow-y-auto::-webkit-scrollbar-thumb:hover {
  @apply bg-gray-600;
}
</style>