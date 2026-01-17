<script setup lang="ts">
import { computed } from 'vue'

interface Props {
  open?: boolean
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full'
  closable?: boolean
  title?: string
  description?: string
  showCloseButton?: boolean
  closeOnEscape?: boolean
  closeOnBackdrop?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  open: false,
  size: 'md',
  closable: true,
  showCloseButton: true,
  closeOnEscape: true,
  closeOnBackdrop: true
})

const emit = defineEmits<{
  'update:open': [value: boolean]
  'close': []
}>()

const sizeClasses = computed(() => {
  const sizes = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
    full: 'max-w-full mx-4'
  }
  return sizes[props.size]
})

const closeModal = () => {
  if (props.closable) {
    emit('update:open', false)
    emit('close')
  }
}
</script>

<template>
  <Teleport to="body">
    <Transition
      name="modal-backdrop"
      enter-active-class="transition-all duration-normal ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition-all duration-fast ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="open"
        class="fixed inset-0 z-modal-backdrop bg-black/50 backdrop-blur-sm"
        @click="closeOnBackdrop ? closeModal() : null"
      />
    </Transition>

    <Transition
      name="modal"
      enter-active-class="transition-all duration-normal ease-out"
      enter-from-class="opacity-0 scale-95"
      enter-to-class="opacity-100 scale-100"
      leave-active-class="transition-all duration-fast ease-in"
      leave-from-class="opacity-100 scale-100"
      leave-to-class="opacity-0 scale-95"
    >
      <div
        v-if="open"
        class="fixed inset-0 z-modal flex items-center justify-center p-4"
        @keydown.esc="closeOnEscape ? closeModal() : null"
      >
        <div
          class="relative bg-gray-900 dark:bg-gray-900 border border-gray-800 rounded-lg shadow-xl w-full max-h-[90vh] overflow-hidden"
          :class="sizeClasses"
        >
          <!-- Header -->
          <div v-if="title || showCloseButton" class="flex items-center justify-between p-6 border-b border-gray-800">
            <div>
              <h3 v-if="title" class="text-lg font-semibold text-gray-100">
                {{ title }}
              </h3>
              <p v-if="description" class="text-sm text-gray-400 mt-1">
                {{ description }}
              </p>
            </div>

            <BaseButton
              v-if="showCloseButton && closable"
              variant="ghost"
              size="sm"
              @click="closeModal"
              aria-label="关闭模态框"
            >
              <BaseIcon name="x" class="w-5 h-5" />
            </BaseButton>
          </div>

          <!-- Content -->
          <div class="p-6 overflow-y-auto max-h-[calc(90vh-8rem)]">
            <slot />
          </div>

          <!-- Footer (if provided) -->
          <div v-if="$slots.footer" class="flex items-center justify-end p-6 border-t border-gray-800 space-x-3">
            <slot name="footer" />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
/* 简化的动画样式 */
@media (prefers-reduced-motion: reduce) {
  .modal-enter-active,
  .modal-leave-active,
  .modal-backdrop-enter-active,
  .modal-backdrop-leave-active {
    transition-duration: 0.01ms !important;
  }
}
</style>