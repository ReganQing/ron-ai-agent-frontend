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
    'block w-full transition-colors duration-200',
    'focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-secondary-900',
    'disabled:opacity-50 disabled:cursor-not-allowed'
  ]

  // Variant classes
  const variantClasses = {
    default: [
      'bg-secondary-800 border border-secondary-700',
      'focus:border-primary-500 focus:ring-primary-500',
      'hover:border-secondary-600'
    ],
    filled: [
      'bg-secondary-700 border-0',
      'focus:bg-secondary-600 focus:ring-primary-500',
      'hover:bg-secondary-600'
    ],
    outlined: [
      'bg-transparent border-2 border-secondary-700',
      'focus:border-primary-500 focus:ring-primary-500',
      'hover:border-secondary-600'
    ]
  }

  // Size classes
  const sizeClasses = {
    sm: ['text-sm px-3 py-1.5 rounded'],
    md: ['text-sm px-4 py-2 rounded-md'],
    lg: ['text-base px-6 py-3 rounded-lg']
  }

  // State classes
  const stateClasses = []
  if (props.error) {
    stateClasses.push('border-red-500 focus:border-red-500 focus:ring-red-500')
  }
  if (isFocused.value) {
    stateClasses.push('border-primary-500')
  }

  // Icon padding
  const iconPadding = []
  if (props.icon) {
    if (props.iconPosition === 'left') {
      iconPadding.push('pl-10')
    } else {
      iconPadding.push('pr-10')
    }
  }
  if (props.clearable || props.loading) {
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
    <!-- Label -->
    <label
      v-if="label"
      :for="inputId"
      class="block text-sm font-medium text-secondary-200 mb-2"
    >
      {{ label }}
      <span v-if="required" class="text-red-400 ml-1">*</span>
    </label>

    <!-- Input Container -->
    <div class="relative">
      <!-- Left Icon -->
      <div
        v-if="icon && iconPosition === 'left'"
        class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"
      >
        <BaseIcon :name="icon" class="w-4 h-4 text-secondary-400" />
      </div>

      <!-- Input -->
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

      <!-- Right Side Icons/Actions -->
      <div class="absolute inset-y-0 right-0 pr-3 flex items-center space-x-1">
        <!-- Loading Spinner -->
        <div v-if="loading" class="animate-spin">
          <BaseIcon name="loader" class="w-4 h-4 text-secondary-400" />
        </div>

        <!-- Clear Button -->
        <BaseButton
          v-if="clearable && modelValue && !disabled && !readonly"
          variant="ghost"
          size="xs"
          @click="clear"
          class="p-0.5"
          aria-label="Clear input"
        >
          <BaseIcon name="x" class="w-3 h-3 text-secondary-400 hover:text-secondary-200" />
        </BaseButton>

        <!-- Password Toggle -->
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
            class="w-4 h-4 text-secondary-400 hover:text-secondary-200"
          />
        </BaseButton>
      </div>
    </div>

    <!-- Description -->
    <p
      v-if="description"
      :id="`description-${inputId}`"
      class="mt-1 text-sm text-secondary-400"
    >
      {{ description }}
    </p>

    <!-- Error Message -->
    <p
      v-if="error"
      class="mt-1 text-sm text-red-400"
      role="alert"
    >
      {{ error }}
    </p>
  </div>
</template>

<style scoped>
/* Additional styles */
input:focus-visible {
  outline: 2px solid transparent;
}

/* High contrast mode */
@media (prefers-contrast: high) {
  input {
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