<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'

interface Props {
  content: string
  placement?: 'top' | 'bottom' | 'left' | 'right'
  disabled?: boolean
  delay?: number
  hideDelay?: number
  maxWidth?: string
}

const props = withDefaults(defineProps<Props>(), {
  placement: 'top',
  disabled: false,
  delay: 500,
  hideDelay: 100,
  maxWidth: '200px'
})

const visible = ref(false)
const tooltipRef = ref<HTMLElement>()
const triggerRef = ref<HTMLElement>()
let showTimeout: number | null = null
let hideTimeout: number | null = null

const placementClasses = computed(() => {
  const base = 'absolute z-50 px-2 py-1 text-xs text-white bg-gray-900 rounded shadow-lg pointer-events-none'

  const placementMap = {
    top: 'bottom-full left-1/2 transform -translate-x-1/2 mb-2',
    bottom: 'top-full left-1/2 transform -translate-x-1/2 mt-2',
    left: 'right-full top-1/2 transform -translate-y-1/2 mr-2',
    right: 'left-full top-1/2 transform -translate-y-1/2 ml-2'
  }

  return `${base} ${placementMap[props.placement]}`
})

const arrowClasses = computed(() => {
  const base = 'absolute w-2 h-2 bg-gray-900 transform rotate-45'

  const arrowMap = {
    top: 'bottom-full left-1/2 transform -translate-x-1/2 -translate-y-1/2',
    bottom: 'top-full left-1/2 transform -translate-x-1/2 translate-y-1/2',
    left: 'right-full top-1/2 transform -translate-y-1/2 -translate-x-1/2',
    right: 'left-full top-1/2 transform -translate-y-1/2 translate-x-1/2'
  }

  return `${base} ${arrowMap[props.placement]}`
})

const showTooltip = () => {
  if (props.disabled || !props.content) return

  if (hideTimeout) {
    clearTimeout(hideTimeout)
    hideTimeout = null
  }

  if (!showTimeout) {
    showTimeout = window.setTimeout(() => {
      visible.value = true
      showTimeout = null
    }, props.delay)
  }
}

const hideTooltip = () => {
  if (showTimeout) {
    clearTimeout(showTimeout)
    showTimeout = null
  }

  if (!hideTimeout && visible.value) {
    hideTimeout = window.setTimeout(() => {
      visible.value = false
      hideTimeout = null
    }, props.hideDelay)
  }
}

const handleMouseEnter = () => {
  showTooltip()
}

const handleMouseLeave = () => {
  hideTooltip()
}

const handleFocus = () => {
  showTooltip()
}

const handleBlur = () => {
  hideTooltip()
}

const handleClick = () => {
  // Hide tooltip on click for touch devices
  hideTooltip()
}

// Handle escape key
const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape') {
    hideTooltip()
  }
}

onMounted(() => {
  document.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  document.removeEventListener('keydown', handleKeydown)

  if (showTimeout) {
    clearTimeout(showTimeout)
  }
  if (hideTimeout) {
    clearTimeout(hideTimeout)
  }
})
</script>

<template>
  <div
    ref="triggerRef"
    class="relative inline-block"
    @mouseenter="handleMouseEnter"
    @mouseleave="handleMouseLeave"
    @focusin="handleFocus"
    @focusout="handleBlur"
    @click="handleClick"
  >
    <!-- Trigger element -->
    <slot />

    <!-- Tooltip -->
    <Teleport to="body">
      <Transition
        name="tooltip"
        enter-active-class="transition-all duration-200 ease-out"
        enter-from-class="opacity-0 scale-95"
        enter-to-class="opacity-100 scale-100"
        leave-active-class="transition-all duration-150 ease-in"
        leave-from-class="opacity-100 scale-100"
        leave-to-class="opacity-0 scale-95"
      >
        <div
          v-if="visible && content"
          ref="tooltipRef"
          :class="placementClasses"
          :style="{ maxWidth: props.maxWidth }"
          role="tooltip"
          :aria-hidden="!visible ? 'true' : 'false'"
        >
          <!-- Arrow -->
          <div :class="arrowClasses" />

          <!-- Content -->
          <div class="relative z-10">
            {{ content }}
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
/* Tooltip specific styles */
.tooltip-enter-active,
.tooltip-leave-active {
  transform-origin: center;
}

/* Adjust tooltip positioning based on placement */
.tooltip-top {
  transform-origin: center bottom;
}

.tooltip-bottom {
  transform-origin: center top;
}

.tooltip-left {
  transform-origin: right center;
}

.tooltip-right {
  transform-origin: left center;
}

/* High contrast mode */
@media (prefers-contrast: high) {
  [role="tooltip"] {
    border: 1px solid currentColor;
  }
}

/* Reduced motion */
@media (prefers-reduced-motion: reduce) {
  .tooltip-enter-active,
  .tooltip-leave-active {
    transition-duration: 0.01ms;
  }
}
</style>