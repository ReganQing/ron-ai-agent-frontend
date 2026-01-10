<script setup lang="ts">
import { computed } from 'vue'

interface Props {
  variant?: 'default' | 'outlined' | 'elevated' | 'ghost'
  padding?: 'none' | 'sm' | 'md' | 'lg'
  rounded?: boolean
  hover?: boolean
  clickable?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  variant: 'default',
  padding: 'md',
  rounded: true,
  hover: false,
  clickable: false
})

const classes = computed(() => {
  const base = ['relative']

  // Variant classes
  const variantClasses = {
    default: ['bg-secondary-800 border border-secondary-700'],
    outlined: ['bg-transparent border-2 border-secondary-700'],
    elevated: ['bg-secondary-800 border border-secondary-700 shadow-lg'],
    ghost: ['bg-transparent']
  }

  // Padding classes
  const paddingClasses = {
    none: [''],
    sm: ['p-3'],
    md: ['p-4'],
    lg: ['p-6']
  }

  // Modifier classes
  const modifierClasses = []
  if (props.rounded) {
    modifierClasses.push('rounded-lg')
  }
  if (props.hover) {
    modifierClasses.push('transition-all duration-200 hover:border-secondary-600 hover:shadow-md')
  }
  if (props.clickable) {
    modifierClasses.push('cursor-pointer hover:bg-secondary-700')
  }

  return [...base, ...variantClasses[props.variant], ...paddingClasses[props.padding], ...modifierClasses]
})
</script>

<template>
  <div :class="classes">
    <slot />
  </div>
</template>

<style scoped>
/* Additional card styles if needed */
.card {
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}
</style>