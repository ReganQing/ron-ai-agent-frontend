<script setup lang="ts">
import { computed } from 'vue'

interface Props {
  variant?: 'default' | 'outlined' | 'elevated' | 'flat'
  padding?: 'none' | 'sm' | 'md' | 'lg' | 'xl'
  rounded?: 'none' | 'sm' | 'md' | 'lg' | 'xl'
  hover?: boolean
  clickable?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  variant: 'default',
  padding: 'md',
  rounded: 'lg',
  hover: false,
  clickable: false
})

const classes = computed(() => {
  const base = ['relative', 'transition-all', 'duration-fast', 'ease-out']

  // 变体样式 - 简化设计
  const variantClasses = {
    default: [
      'bg-white dark:bg-gray-900',
      'border border-gray-200 dark:border-gray-800',
      'shadow-sm'
    ],
    outlined: [
      'bg-white dark:bg-gray-900',
      'border-2 border-gray-300 dark:border-gray-700',
      'shadow-none'
    ],
    elevated: [
      'bg-white dark:bg-gray-900',
      'border border-gray-200 dark:border-gray-800',
      'shadow-md'
    ],
    flat: [
      'bg-transparent',
      'border-none',
      'shadow-none'
    ]
  }

  // 内边距 - 统一规范
  const paddingClasses = {
    none: [''],
    sm: ['p-3'],
    md: ['p-4'],
    lg: ['p-6'],
    xl: ['p-8']
  }

  // 圆角 - 统一规范
  const radiusClasses = {
    none: ['rounded-none'],
    sm: ['rounded-sm'],
    md: ['rounded'],
    lg: ['rounded-lg'],
    xl: ['rounded-xl']
  }

  // 修饰符
  const modifierClasses = []
  if (props.hover) {
    modifierClasses.push(
      'hover:shadow-md',
      'hover:border-gray-300 dark:hover:border-gray-700'
    )
  }
  if (props.clickable) {
    modifierClasses.push(
      'cursor-pointer',
      'hover:bg-gray-50 dark:hover:bg-gray-800'
    )
  }

  return [
    ...base,
    ...variantClasses[props.variant],
    ...paddingClasses[props.padding],
    ...radiusClasses[props.rounded],
    ...modifierClasses
  ]
})
</script>

<template>
  <div :class="classes">
    <slot />
  </div>
</template>

<style scoped>
/* 玻璃态效果（可选） */
.card {
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}

/* 减少动画 */
@media (prefers-reduced-motion: reduce) {
  div {
    transition: none;
  }
}
</style>