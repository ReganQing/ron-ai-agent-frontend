<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useUIStore } from '@/stores'
import { BaseButton, BaseIcon } from '@/components/ui'

const uiStore = useUIStore()
const visible = ref(false)

const shortcuts = [
  { key: 'Ctrl+K', description: 'Open command palette' },
  { key: 'Ctrl+/', description: 'Toggle sidebar' },
  { key: 'Ctrl+N', description: 'New conversation' },
  { key: 'Ctrl+,', description: 'Open settings' },
  { key: 'Esc', description: 'Close modals/popups' },
  { key: 'F11', description: 'Toggle fullscreen' },
  { key: 'Ctrl+Shift+F', description: 'Toggle focus mode' }
]

const handleKeydown = (event: KeyboardEvent) => {
  // Show help with Ctrl+?
  if ((event.ctrlKey || event.metaKey) && event.key === '?') {
    event.preventDefault()
    visible.value = !visible.value
  }

  // Hide with Escape
  if (event.key === 'Escape') {
    visible.value = false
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
  <Teleport to="body">
    <Transition
      name="shortcuts"
      enter-active-class="transition-all duration-300 ease-out"
      enter-from-class="opacity-0 scale-95"
      enter-to-class="opacity-100 scale-100"
      leave-active-class="transition-all duration-200 ease-in"
      leave-from-class="opacity-100 scale-100"
      leave-to-class="opacity-0 scale-95"
    >
      <div
        v-if="visible"
        class="fixed inset-0 z-50 flex items-center justify-center p-4"
        @click.self="visible = false"
      >
        <!-- Backdrop -->
        <div class="absolute inset-0 bg-black/50 backdrop-blur-sm" />

        <!-- Modal -->
        <div class="relative bg-secondary-800 border border-secondary-700 rounded-lg shadow-xl max-w-md w-full max-h-[80vh] overflow-hidden">
          <!-- Header -->
          <div class="flex items-center justify-between p-6 border-b border-secondary-700">
            <h2 class="text-xl font-semibold text-secondary-100">
              Keyboard Shortcuts
            </h2>
            <BaseButton
              variant="ghost"
              size="sm"
              @click="visible = false"
              aria-label="Close keyboard shortcuts"
            >
              <BaseIcon name="x" class="w-5 h-5" />
            </BaseButton>
          </div>

          <!-- Content -->
          <div class="p-6">
            <div class="space-y-3">
              <div
                v-for="shortcut in shortcuts"
                :key="shortcut.key"
                class="flex items-center justify-between py-2"
              >
                <span class="text-sm text-secondary-300">
                  {{ shortcut.description }}
                </span>
                <kbd class="px-2 py-1 text-xs font-mono bg-secondary-700 border border-secondary-600 rounded">
                  {{ shortcut.key }}
                </kbd>
              </div>
            </div>

            <div class="mt-6 pt-6 border-t border-secondary-700">
              <p class="text-xs text-secondary-400 text-center">
                Press <kbd class="px-1 py-0.5 text-xs font-mono bg-secondary-700 border border-secondary-600 rounded">Ctrl+?</kbd> to toggle this help
              </p>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
/* Modal backdrop */
.backdrop {
  backdrop-filter: blur(4px);
  -webkit-backdrop-filter: blur(4px);
}

/* Keyboard shortcut styling */
kbd {
  font-family: 'JetBrains Mono', 'Consolas', 'Monaco', monospace;
  box-shadow: 0 2px 0 0 rgba(0, 0, 0, 0.2);
}

/* Transition for modal */
.shortcuts-enter-active,
.shortcuts-leave-active {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

/* Reduced motion */
@media (prefers-reduced-motion: reduce) {
  .shortcuts-enter-active,
  .shortcuts-leave-active {
    transition-duration: 0.01ms;
  }
}
</style>