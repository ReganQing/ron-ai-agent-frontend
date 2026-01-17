<script setup lang="ts">
import { computed } from 'vue'

interface Props {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'success'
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
    // 基础样式
    'inline-flex items-center justify-center font-medium',
    // 过渡效果
    'transition-all duration-fast ease-out',
    // 焦点样式
    'focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-dark-bg',
    // 禁用状态
    'disabled:opacity-50 disabled:cursor-not-allowed'
  ]

  // 变体样式 - 简化设计
  const variantClasses = {
    primary: [
      'bg-primary-600 text-white hover:bg-primary-700',
      'focus:ring-primary-500',
      'shadow-sm hover:shadow-md'
    ],
    secondary: [
      'bg-gray-200 text-gray-900',
      'dark:bg-gray-800 dark:text-gray-100',
      'hover:bg-gray-300 dark:hover:bg-gray-700',
      'focus:ring-gray-500',
      'border border-gray-300 dark:border-gray-700'
    ],
    ghost: [
      'bg-transparent text-gray-700 dark:text-gray-300',
      'hover:bg-gray-100 dark:hover:bg-gray-800',
      'focus:ring-gray-500'
    ],
    danger: [
      'bg-error text-white hover:bg-error-dark',
      'focus:ring-error',
      'shadow-sm hover:shadow-md'
    ],
    success: [
      'bg-success text-white hover:bg-success-dark',
      'focus:ring-success',
      'shadow-sm hover:shadow-md'
    ]
  }

  // 尺寸样式 - 统一规范
  const sizeClasses = {
    xs: ['text-xs px-2 py-1 rounded-sm'],
    sm: ['text-sm px-3 py-2 rounded'],
    md: ['text-sm px-4 py-2.5 rounded'],
    lg: ['text-base px-6 py-3 rounded-lg'],
    xl: ['text-lg px-8 py-4 rounded-lg']
  }

  // 修饰符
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

// 渲染为链接或按钮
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
    <!-- 加载动画 -->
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

    <!-- 左侧图标 -->
    <BaseIcon
      v-if="icon && iconPosition === 'left' && !loading"
      :name="icon"
      class="mr-2 h-4 w-4"
      :aria-hidden="true"
    />

    <!-- 插槽内容 -->
    <slot />

    <!-- 右侧图标 -->
    <BaseIcon
      v-if="icon && iconPosition === 'right' && !loading"
      :name="icon"
      class="ml-2 h-4 w-4"
      :aria-hidden="true"
    />
  </component>
</template>

<style scoped>
/* 焦点可见性 */
button:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 2px;
}

/* 高对比度模式 */
@media (prefers-contrast: high) {
  button {
    border: 2px solid currentColor;
  }
}

/* 减少动画 */
@media (prefers-reduced-motion: reduce) {
  button {
    transition: none;
  }

  .animate-spin {
    animation: none;
  }
}
</style>