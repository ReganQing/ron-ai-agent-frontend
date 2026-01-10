<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useUIStore, useSettingsStore, useChatStore } from '@/stores'
import { BaseButton, BaseIcon, BaseTooltip } from '@/components/ui'

const router = useRouter()
const route = useRoute()
const uiStore = useUIStore()
const settingsStore = useSettingsStore()
const chatStore = useChatStore()

const userMenuOpen = ref(false)

const isChatPage = computed(() => route.path.startsWith('/chat'))
const canGoBack = computed(() => window.history.length > 1)

const newConversation = () => {
  chatStore.createConversation()
  if (!isChatPage.value) {
    router.push('/chat')
  }
  uiStore.setSidebarOpen(false)
}

const toggleSidebar = () => {
  uiStore.toggleSidebar()
}

const toggleTheme = () => {
  const newTheme = settingsStore.theme === 'dark' ? 'light' :
                   settingsStore.theme === 'light' ? 'auto' : 'dark'
  settingsStore.setTheme(newTheme)
}

const toggleFullscreen = () => {
  uiStore.setFullscreenMode(!uiStore.fullscreenMode)
}

const goBack = () => {
  router.back()
}

const navigateTo = (path: string) => {
  router.push(path)
  uiStore.setSidebarOpen(false)
}

// Keyboard shortcuts
const keyboardShortcuts = [
  { key: 'Ctrl+K', description: 'Command palette' },
  { key: 'Ctrl+/', description: 'Toggle sidebar' },
  { key: 'Ctrl+,', description: 'Settings' },
  { key: 'Esc', description: 'Close modals' },
  { key: 'F11', description: 'Fullscreen' }
]
</script>

<template>
  <header class="header fixed top-0 left-0 right-0 h-16 bg-secondary-800/90 backdrop-blur-md border-b border-secondary-700 z-40 transition-all duration-300">
    <div class="flex items-center justify-between h-full px-4 lg:px-6">
      <!-- Left Section -->
      <div class="flex items-center space-x-3">
        <!-- Mobile Menu Toggle -->
        <BaseButton
          v-if="uiStore.isMobile"
          variant="ghost"
          size="sm"
          @click="toggleSidebar"
          aria-label="Toggle sidebar"
        >
          <BaseIcon name="menu" class="w-5 h-5" />
        </BaseButton>

        <!-- Back Button (Mobile) -->
        <BaseButton
          v-if="uiStore.isMobile && canGoBack && route.path !== '/'"
          variant="ghost"
          size="sm"
          @click="goBack"
          aria-label="Go back"
        >
          <BaseIcon name="arrow-left" class="w-5 h-5" />
        </BaseButton>

        <!-- Logo -->
        <div class="flex items-center space-x-2 cursor-pointer" @click="navigateTo('/')">
          <div class="w-8 h-8 bg-gradient-to-br from-primary-500 to-accent-500 rounded-lg flex items-center justify-center">
            <BaseIcon name="brain" class="w-5 h-5 text-white" />
          </div>
          <span class="font-bold text-lg gradient-text hidden sm:block">Ron AI</span>
        </div>

        <!-- Navigation (Desktop) -->
        <nav v-if="!uiStore.isMobile" class="flex items-center space-x-1 ml-8">
          <BaseButton
            variant="ghost"
            size="sm"
            :class="{ 'bg-primary-600/20 text-primary-400': route.path === '/' }"
            @click="navigateTo('/')"
          >
            Home
          </BaseButton>
          <BaseButton
            variant="ghost"
            size="sm"
            :class="{ 'bg-primary-600/20 text-primary-400': isChatPage }"
            @click="navigateTo('/chat')"
          >
            Chat
          </BaseButton>
          <BaseButton
            variant="ghost"
            size="sm"
            :class="{ 'bg-primary-600/20 text-primary-400': route.path === '/settings' }"
            @click="navigateTo('/settings')"
          >
            Settings
          </BaseButton>
        </nav>
      </div>

      <!-- Center Section (Page Title) -->
      <div v-if="!uiStore.isMobile" class="absolute left-1/2 transform -translate-x-1/2">
        <h1 class="text-lg font-semibold text-secondary-200 truncate max-w-md">
          {{ route.meta.title || 'Ron AI Agent' }}
        </h1>
      </div>

      <!-- Right Section -->
      <div class="flex items-center space-x-2">
        <!-- New Conversation Button (Chat Page) -->
        <BaseTooltip content="New conversation (Ctrl+N)">
          <BaseButton
            v-if="isChatPage"
            variant="ghost"
            size="sm"
            @click="newConversation"
            aria-label="New conversation"
          >
            <BaseIcon name="plus" class="w-5 h-5" />
          </BaseButton>
        </BaseTooltip>

        <!-- Focus Mode Toggle -->
        <BaseTooltip :content="uiStore.focusMode ? 'Exit focus mode' : 'Focus mode'">
          <BaseButton
            variant="ghost"
            size="sm"
            @click="uiStore.setFocusMode(!uiStore.focusMode)"
            :class="{ 'text-primary-400': uiStore.focusMode }"
            aria-label="Toggle focus mode"
          >
            <BaseIcon :name="uiStore.focusMode ? 'target' : 'target'" class="w-5 h-5" />
          </BaseButton>
        </BaseTooltip>

        <!-- Theme Toggle -->
        <BaseTooltip content="Toggle theme">
          <BaseButton
            variant="ghost"
            size="sm"
            @click="toggleTheme"
            aria-label="Toggle theme"
          >
            <BaseIcon
              :name="settingsStore.theme === 'dark' ? 'moon' : settingsStore.theme === 'light' ? 'sun' : 'monitor'"
              class="w-5 h-5"
            />
          </BaseButton>
        </BaseTooltip>

        <!-- Notifications -->
        <BaseTooltip content="Notifications">
          <BaseButton
            variant="ghost"
            size="sm"
            @click="uiStore.showInfo('Notifications coming soon!')"
            class="relative"
            aria-label="Notifications"
          >
            <BaseIcon name="bell" class="w-5 h-5" />
            <span
              v-if="uiStore.hasUnreadNotifications"
              class="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full"
            />
          </BaseButton>
        </BaseTooltip>

        <!-- Fullscreen Toggle -->
        <BaseTooltip content="Toggle fullscreen (F11)">
          <BaseButton
            variant="ghost"
            size="sm"
            @click="toggleFullscreen"
            aria-label="Toggle fullscreen"
          >
            <BaseIcon :name="uiStore.fullscreenMode ? 'minimize' : 'maximize'" class="w-5 h-5" />
          </BaseButton>
        </BaseTooltip>

        <!-- User Menu -->
        <div class="relative">
          <BaseButton
            variant="ghost"
            size="sm"
            @click="userMenuOpen = !userMenuOpen"
            class="flex items-center space-x-2"
            aria-label="User menu"
          >
            <div class="w-8 h-8 bg-gradient-to-br from-primary-500 to-accent-500 rounded-full flex items-center justify-center">
              <BaseIcon name="user" class="w-4 h-4 text-white" />
            </div>
            <BaseIcon name="chevron-down" class="w-4 h-4" />
          </BaseButton>

          <!-- User Dropdown -->
          <Transition
            name="dropdown"
            enter-active-class="transition duration-200 ease-out"
            enter-from-class="transform scale-95 opacity-0"
            enter-to-class="transform scale-100 opacity-100"
            leave-active-class="transition duration-75 ease-in"
            leave-from-class="transform scale-100 opacity-100"
            leave-to-class="transform scale-95 opacity-0"
          >
            <div
              v-if="userMenuOpen"
              class="absolute right-0 mt-2 w-48 bg-secondary-800 border border-secondary-700 rounded-lg shadow-lg z-50"
              @click.stop
            >
              <div class="p-3 border-b border-secondary-700">
                <p class="text-sm font-medium text-secondary-200">Guest User</p>
                <p class="text-xs text-secondary-400">Not signed in</p>
              </div>

              <div class="p-1">
                <BaseButton
                  variant="ghost"
                  size="sm"
                  class="w-full justify-start"
                  @click="navigateTo('/settings')"
                >
                  <BaseIcon name="settings" class="w-4 h-4 mr-2" />
                  Settings
                </BaseButton>

                <BaseButton
                  variant="ghost"
                  size="sm"
                  class="w-full justify-start"
                  @click="uiStore.showInfo('Help documentation coming soon!')"
                >
                  <BaseIcon name="help-circle" class="w-4 h-4 mr-2" />
                  Help
                </BaseButton>

                <BaseButton
                  variant="ghost"
                  size="sm"
                  class="w-full justify-start"
                  @click="uiStore.showInfo('Keyboard shortcuts', `Shortcuts:\n${keyboardShortcuts.map(s => `${s.key} - ${s.description}`).join('\n')}`, 8000)"
                >
                  <BaseIcon name="keyboard" class="w-4 h-4 mr-2" />
                  Keyboard Shortcuts
                </BaseButton>
              </div>
            </div>
          </Transition>
        </div>
      </div>
    </div>

    <!-- Online Status Indicator (Mobile) -->
    <div
      v-if="uiStore.isMobile && !uiStore.isOnline"
      class="absolute bottom-0 left-0 right-0 h-0.5 bg-red-500"
    />
  </header>
</template>

<style scoped>
.header {
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}

/* Dropdown animation */
.dropdown-enter-active,
.dropdown-leave-active {
  transform-origin: top right;
}

/* Hide user menu when clicking outside */
@media (hover: hover) {
  .header:has(.user-menu:hover) .user-dropdown {
    @apply block;
  }
}

/* Mobile optimizations */
@media (max-width: 768px) {
  .header {
    @apply px-4;
  }
}
</style>