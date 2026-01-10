<script setup lang="ts">
import { computed } from 'vue'
import { useUIStore } from '@/stores'

const uiStore = useUIStore()

const isLoading = computed(() => uiStore.isLoading())
const loadingText = computed(() => 'Loading...')
</script>

<template>
  <Teleport to="body">
    <Transition
      name="loading"
      enter-active-class="transition-all duration-300 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition-all duration-300 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="isLoading"
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
      >
        <div class="bg-secondary-800 rounded-lg p-6 shadow-xl border border-secondary-700 max-w-sm mx-4">
          <!-- Loading Spinner -->
          <div class="flex flex-col items-center space-y-4">
            <div class="relative">
              <div class="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
              <div class="absolute inset-0 w-12 h-12 border-4 border-secondary-600 border-t-transparent rounded-full animate-spin animation-delay-150"></div>
            </div>

            <!-- Loading Text -->
            <div class="text-center">
              <h3 class="text-lg font-medium text-secondary-100">
                {{ loadingText }}
              </h3>
              <p class="text-sm text-secondary-400 mt-1">
                Please wait a moment...
              </p>
            </div>

            <!-- Progress Indicator (if available) -->
            <div class="w-full bg-secondary-700 rounded-full h-2 overflow-hidden">
              <div class="h-full bg-gradient-to-r from-primary-500 to-accent-500 rounded-full animate-pulse" style="width: 60%;"></div>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
/* Loading animation delays */
.animation-delay-150 {
  animation-delay: 150ms;
}

/* Loading transition */
.loading-enter-active,
.loading-leave-active {
  transition: opacity 0.3s ease;
}

/* Pulse animation for progress bar */
@keyframes pulse {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.5;
  }
}

.animate-pulse {
  animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
}

/* Reduced motion support */
@media (prefers-reduced-motion: reduce) {
  .animate-spin,
  .animate-pulse {
    animation: none;
  }
}
</style>