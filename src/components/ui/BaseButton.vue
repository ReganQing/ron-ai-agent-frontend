<script setup lang="ts">
import { computed } from 'vue'
import type { Size, Theme } from '@/types/common'

interface Props {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'success' | 'warning'
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'
  disabled?: boolean
  loading?: boolean
  type?: 'button' | 'submit' | 'reset'
  icon?: string
  iconPosition?: 'left' | 'right'
  rounded?: boolean
  block?: boolean
  href?: string
  target?: string
  ariaLabel?: string
}

const props = withDefaults(defineProps<Props>(), {
  variant: 'primary',
  size: 'md',
  disabled: false,
  loading: false,
  type: 'button',
  iconPosition: 'left',
  rounded: false,
  block: false
})

const emit = defineEmits<{
  click: [event: MouseEvent | KeyboardEvent]
}>()

const classes = computed(() => {
  const base = [
    'inline-flex items-center justify-center font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-secondary-900 disabled:opacity-50 disabled:cursor-not-allowed'
  ]

  // Variant classes
  const variantClasses = {
    primary: [
      'bg-primary-600 text-white hover:bg-primary-700 focus:ring-primary-500',
      'shadow-sm hover:shadow-md'
    ],
    secondary: [
      'bg-secondary-700 text-secondary-100 hover:bg-secondary-600 focus:ring-secondary-500',
      'border border-secondary-600'
    ],
    ghost: [
      'text-secondary-300 hover:text-secondary-100 hover:bg-secondary-700 focus:ring-secondary-500'
    ],
    danger: [
      'bg-red-600 text-white hover:bg-red-700 focus:ring-red-500',
      'shadow-sm hover:shadow-md'
    ],
    success: [
      'bg-green-600 text-white hover:bg-green-700 focus:ring-green-500',
      'shadow-sm hover:shadow-md'
    ],
    warning: [
      'bg-yellow-600 text-white hover:bg-yellow-700 focus:ring-yellow-500',
      'shadow-sm hover:shadow-md'
    ]
  }

  // Size classes
  const sizeClasses = {
    xs: ['text-xs px-2.5 py-1.5 rounded'],
    sm: ['text-sm px-3 py-2 rounded-md'],
    md: ['text-sm px-4 py-2 rounded-md'],
    lg: ['text-base px-6 py-3 rounded-lg'],
    xl: ['text-lg px-8 py-4 rounded-lg']
  }

  // Modifier classes
  const modifierClasses = []
  if (props.rounded) {
    modifierClasses.push('rounded-full')
  }
  if (props.block) {
    modifierClasses.push('w-full')
  }
  if (props.loading) {
    modifierClasses.push('cursor-wait')
  }

  return [...base, ...variantClasses[props.variant], ...sizeClasses[props.size], ...modifierClasses]
})

const handleClick = (event: MouseEvent) => {
  if (props.disabled || props.loading) {
    event.preventDefault()
    return
  }
  emit('click', event)
}

const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    if (!props.disabled && !props.loading) {
      emit('click', event)
    }
  }
}

// Render as link if href is provided
const componentType = computed(() => props.href ? 'a' : 'button')
</script>

<template>
  <component
    :is="componentType"
    :type="componentType === 'button' ? type : undefined"
    :href="href"
    :target="target"
    :class="classes"
    :disabled="disabled || loading"
    :aria-label="ariaLabel"
    :aria-busy="loading"
    :tabindex="disabled ? -1 : 0"
    @click="handleClick"
    @keydown="handleKeydown"
  >
    <!-- Loading Spinner -->
    <svg
      v-if="loading"
      class="animate-spin -ml-1 mr-2 h-4 w-4"
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      :aria-hidden="true"
    >
      <circle
        class="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        stroke-width="4"
      />
      <path
        class="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
      />
    </svg>

    <!-- Left Icon -->
    <BaseIcon
      v-if="icon && iconPosition === 'left' && !loading"
      :name="icon"
      class="mr-2 h-4 w-4"
      :aria-hidden="true"
    />

    <!-- Slot Content -->
    <slot />

    <!-- Right Icon -->
    <BaseIcon
      v-if="icon && iconPosition === 'right' && !loading"
      :name="icon"
      class="ml-2 h-4 w-4"
      :aria-hidden="true"
    />
  </component>
</template>

<style scoped>
/* Additional custom styles if needed */
button:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 2px;
}

/* High contrast mode */
@media (prefers-contrast: high) {
  .button {
    border: 2px solid currentColor;
  }
}

/* Reduced motion */
@media (prefers-reduced-motion: reduce) {
  .animate-spin {
    animation: none;
  }
}
</style>