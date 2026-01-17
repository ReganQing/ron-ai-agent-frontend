<script setup lang="ts">
import { computed, ref, nextTick } from 'vue'

interface Props {
  modelValue?: string | number
  type?: 'text' | 'password' | 'email' | 'url' | 'tel' | 'search' | 'number'
  placeholder?: string
  disabled?: boolean
  readonly?: boolean
  required?: boolean
  error?: string
  label?: string
  description?: string
  size?: 'sm' | 'md' | 'lg'
  variant?: 'default' | 'filled' | 'outlined'
  icon?: string
  iconPosition?: 'left' | 'right'
  clearable?: boolean
  loading?: boolean
  maxLength?: number
  autoComplete?: string
}

const props = withDefaults(defineProps<Props>(), {
  type: 'text',
  size: 'md',
  variant: 'default',
  iconPosition: 'left',
  clearable: false,
  loading: false
})

const emit = defineEmits<{
  'update:modelValue': [value: string | number]
  'focus': [event: FocusEvent]
  'blur': [event: FocusEvent]
  'enter': [event: KeyboardEvent]
  'clear': []
}>()

const inputRef = ref<HTMLInputElement>()
const isFocused = ref(false)
const showPassword = ref(false)
const inputId = `input-${Math.random().toString(36).substr(2, 9)}`

const inputType = computed(() => {
  if (props.type === 'password' && showPassword.value) {
    return 'text'
  }
  return props.type
})

const classes = computed(() => {
  const base = [
    'block w-full',
    'transition-all duration-fast ease-out',
    'focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-dark-bg',
    'disabled:opacity-50 disabled:cursor-not-allowed',
    'text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-600'
  ]

  // 变体样式 - 简化设计
  const variantClasses = {
    default: [
      'bg-white dark:bg-gray-900',
      'border border-gray-300 dark:border-gray-700',
      'focus:border-primary-500 focus:ring-primary-500',
      'hover:border-gray-400 dark:hover:border-gray-600'
    ],
    filled: [
      'bg-gray-100 dark:bg-gray-800',
      'border border-transparent',
      'focus:border-primary-500 focus:ring-primary-500',
      'hover:bg-gray-200 dark:hover:bg-gray-700'
    ],
    outlined: [
      'bg-white dark:bg-gray-900',
      'border-2 border-gray-300 dark:border-gray-700',
      'focus:border-primary-500 focus:ring-primary-500',
      'hover:border-gray-400 dark:hover:border-gray-600'
    ]
  }

  // 尺寸样式 - 统一规范
  const sizeClasses = {
    sm: ['text-sm px-3 py-1.5 rounded'],
    md: ['text-sm px-4 py-2 rounded'],
    lg: ['text-base px-5 py-2.5 rounded-lg']
  }

  // 状态样式
  const stateClasses = []
  if (props.error) {
    stateClasses.push(
      'border-error focus:border-error focus:ring-error',
      'hover:border-error'
    )
  } else if (isFocused.value) {
    stateClasses.push('border-primary-500')
  }

  // 图标内边距
  const iconPadding = []
  if (props.icon) {
    if (props.iconPosition === 'left') {
      iconPadding.push('pl-10')
    } else {
      iconPadding.push('pr-10')
    }
  }
  if (props.clearable || props.loading || props.type === 'password') {
    iconPadding.push('pr-10')
  }

  return [...base, ...variantClasses[props.variant], ...sizeClasses[props.size], ...stateClasses, ...iconPadding]
})

const handleInput = (event: Event) => {
  const target = event.target as HTMLInputElement
  emit('update:modelValue', target.value)
}

const handleFocus = (event: FocusEvent) => {
  isFocused.value = true
  emit('focus', event)
}

const handleBlur = (event: FocusEvent) => {
  isFocused.value = false
  emit('blur', event)
}

const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Enter') {
    emit('enter', event)
  }
}

const clear = () => {
  emit('update:modelValue', '')
  emit('clear')
  nextTick(() => {
    inputRef.value?.focus()
  })
}

const togglePasswordVisibility = () => {
  showPassword.value = !showPassword.value
}

const focus = () => {
  inputRef.value?.focus()
}

defineExpose({
  focus
})
</script>

<template>
  <div class="w-full">
    <!-- 标签 -->
    <label
      v-if="label"
      :for="inputId"
      class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
    >
      {{ label }}
      <span v-if="required" class="text-error ml-1">*</span>
    </label>

    <!-- 输入框容器 -->
    <div class="relative">
      <!-- 左侧图标 -->
      <div
        v-if="icon && iconPosition === 'left'"
        class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"
      >
        <BaseIcon :name="icon" class="w-4 h-4 text-gray-400 dark:text-gray-600" />
      </div>

      <!-- 输入框 -->
      <input
        :id="inputId"
        ref="inputRef"
        :type="inputType"
        :value="modelValue"
        :placeholder="placeholder"
        :disabled="disabled"
        :readonly="readonly"
        :required="required"
        :maxlength="maxLength"
        :autocomplete="autoComplete"
        :class="classes"
        :aria-invalid="!!error"
        :aria-describedby="description ? `description-${inputId}` : undefined"
        @input="handleInput"
        @focus="handleFocus"
        @blur="handleBlur"
        @keydown="handleKeydown"
      />

      <!-- 右侧图标/操作 -->
      <div class="absolute inset-y-0 right-0 pr-3 flex items-center space-x-1">
        <!-- 加载动画 -->
        <div v-if="loading" class="animate-spin">
          <BaseIcon name="loader" class="w-4 h-4 text-gray-400 dark:text-gray-600" />
        </div>

        <!-- 清除按钮 -->
        <BaseButton
          v-if="clearable && modelValue && !disabled && !readonly"
          variant="ghost"
          size="xs"
          @click="clear"
          class="p-0.5"
          aria-label="Clear input"
        >
          <BaseIcon name="x" class="w-3 h-3 text-gray-400 dark:text-gray-600" />
        </BaseButton>

        <!-- 密码切换 -->
        <BaseButton
          v-if="type === 'password'"
          variant="ghost"
          size="xs"
          @click="togglePasswordVisibility"
          class="p-0.5"
          :aria-label="showPassword ? 'Hide password' : 'Show password'"
        >
          <BaseIcon
            :name="showPassword ? 'eye-off' : 'eye'"
            class="w-4 h-4 text-gray-400 dark:text-gray-600"
          />
        </BaseButton>
      </div>
    </div>

    <!-- 描述文本 -->
    <p
      v-if="description"
      :id="`description-${inputId}`"
      class="mt-1.5 text-sm text-gray-500 dark:text-gray-400"
    >
      {{ description }}
    </p>

    <!-- 错误信息 -->
    <p
      v-if="error"
      class="mt-1.5 text-sm text-error"
      role="alert"
    >
      {{ error }}
    </p>
  </div>
</template>

<style scoped>
/* 焦点可见性 */
input:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 2px;
}

/* 高对比度模式 */
@media (prefers-contrast: high) {
  input {
    border-width: 2px;
  }
}

/* 减少动画 */
@media (prefers-reduced-motion: reduce) {
  input {
    transition: none;
  }

  .animate-spin {
    animation: none;
  }
}
</style>