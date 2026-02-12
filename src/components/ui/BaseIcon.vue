<script setup lang="ts">
import { computed } from 'vue'

interface Props {
  name: string
  size?: string | number
  color?: string
  ariaLabel?: string
  ariaHidden?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  size: '24',
  ariaHidden: true,
})

// Icon SVG paths (you can expand this or use an icon library)
const icons: Record<string, { path: string; viewBox?: string; width?: number; height?: number }> = {
  // Navigation
  'arrow-left': {
    path: 'M10 19l-7-7m0 0l7-7m-7 7h18',
    viewBox: '0 0 24 24',
  },
  'arrow-right': {
    path: 'M14 5l7 7m0 0l-7 7m7-7H3',
    viewBox: '0 0 24 24',
  },
  'arrow-down': {
    path: 'M19 14l-7 7m0 0l-7-7m7 7V3',
    viewBox: '0 0 24 24',
  },
  'arrow-up': {
    path: 'M5 10l7-7m0 0l7 7m-7-7v18',
    viewBox: '0 0 24 24',
  },
  'chevron-down': {
    path: 'M19 9l-7 7-7-7',
    viewBox: '0 0 24 24',
  },
  'chevron-up': {
    path: 'M5 15l7-7 7 7',
    viewBox: '0 0 24 24',
  },
  menu: {
    path: 'M4 6h16M4 12h16M4 18h16',
    viewBox: '0 0 24 24',
  },

  // Actions
  plus: {
    path: 'M12 4v16m8-8H4',
    viewBox: '0 0 24 24',
  },
  minus: {
    path: 'M20 12H4',
    viewBox: '0 0 24 24',
  },
  x: {
    path: 'M6 18L18 6M6 6l12 12',
    viewBox: '0 0 24 24',
  },
  check: {
    path: 'M5 13l4 4L19 7',
    viewBox: '0 0 24 24',
  },
  copy: {
    path: 'M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z',
    viewBox: '0 0 24 24',
  },
  'refresh-cw': {
    path: 'M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15',
    viewBox: '0 0 24 24',
  },
  'trash-2': {
    path: 'M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16',
    viewBox: '0 0 24 24',
  },
  search: {
    path: 'M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z',
    viewBox: '0 0 24 24',
  },
  loader: {
    path: 'M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48l2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48l2.83-2.83',
    viewBox: '0 0 24 24',
  },

  // UI Elements
  home: {
    path: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6',
    viewBox: '0 0 24 24',
  },
  settings: {
    path: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z',
    viewBox: '0 0 24 24',
  },
  bell: {
    path: 'M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9',
    viewBox: '0 0 24 24',
  },
  user: {
    path: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z',
    viewBox: '0 0 24 24',
  },
  bot: {
    path: 'M12 4a2 2 0 012 2v1h2a2 2 0 012 2v8a2 2 0 01-2 2H8a2 2 0 01-2-2V9a2 2 0 012-2h2V6a2 2 0 012-2zm0 1a1 1 0 00-1 1v1h2V6a1 1 0 00-1-1zM9 12a1 1 0 100 2 1 1 0 000-2zm6 0a1 1 0 100 2 1 1 0 000-2z',
    viewBox: '0 0 24 24',
  },
  sparkles: {
    path: 'M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z',
    viewBox: '0 0 24 24',
  },
  'message-circle': {
    path: 'M21 11.5a8.38 8.38 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.38 8.38 0 01-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.38 8.38 0 013.8-.9h.5a8.48 8.48 0 018 8v.5z',
    viewBox: '0 0 24 24',
  },
  'message-square': {
    path: 'M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2v10z',
    viewBox: '0 0 24 24',
  },

  // Window controls
  maximize: {
    path: 'M4 8V4m0 0h4M4 4l5 5m11-5h-4m4 0v4m0-4l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5h-4m4 0v-4m0 4l-5-5',
    viewBox: '0 0 24 24',
  },
  minimize: {
    path: 'M20 12H4',
    viewBox: '0 0 24 24',
  },

  // Theme
  sun: {
    path: 'M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z',
    viewBox: '0 0 24 24',
  },
  moon: {
    path: 'M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z',
    viewBox: '0 0 24 24',
  },
  monitor: {
    path: 'M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z',
    viewBox: '0 0 24 24',
  },

  // Features
  brain: {
    path: 'M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z',
    viewBox: '0 0 24 24',
  },
  target: {
    path: 'M15 12a3 3 0 11-6 0 3 3 0 016 0z',
    viewBox: '0 0 24 24',
  },
  tool: {
    path: 'M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z',
    viewBox: '0 0 24 24',
  },
  wrench: {
    path: 'M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z',
    viewBox: '0 0 24 24',
  },
  'book-open': {
    path: 'M2 3h6a4 4 0 014 4v14a3 3 0 00-3-3H2V3zm20 0h-6a4 4 0 00-4 4v14a3 3 0 013-3h7V3z',
    viewBox: '0 0 24 24',
  },

  // Help
  'help-circle': {
    path: 'M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
    viewBox: '0 0 24 24',
  },
  keyboard: {
    path: 'M12 14l9-5-9-5-9 5 9 5z',
    viewBox: '0 0 24 24',
  },
  info: {
    path: 'M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
    viewBox: '0 0 24 24',
  },

  // Other
  send: {
    path: 'M12 19l9 2-9-18-9 18 9-2zm0 0v-8',
    viewBox: '0 0 24 24',
  },
  mic: {
    path: 'M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z',
    viewBox: '0 0 24 24',
  },
  'mic-off': {
    path: 'M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v3m0 4v9m0-9l3-3m-3 3l-3-3m6 0l3 3m-3-3V5a1 1 0 011-1h.5a.5.5 0 01.5.5v.5m0 4v6a4 4 0 01-4 4h-2m8-10l3 3m-3-3l-3-3',
    viewBox: '0 0 24 24',
  },
  speaker: {
    path: 'M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z',
    viewBox: '0 0 24 24',
  },
}

const iconData = computed(() => {
  return icons[props.name] || icons['help-circle']
})

const iconSize = computed(() => {
  const size = typeof props.size === 'number' ? props.size : parseInt(props.size) || 24
  return `${size}px`
})

const iconColor = computed(() => {
  return props.color || 'currentColor'
})

const iconViewBox = computed(() => {
  return iconData.value?.viewBox || '0 0 24 24'
})

const iconPath = computed(() => {
  return iconData.value?.path || ''
})
</script>

<template>
  <svg
    :width="iconSize"
    :height="iconSize"
    :viewBox="iconViewBox"
    :fill="iconColor"
    :aria-label="ariaLabel"
    :aria-hidden="ariaHidden"
    xmlns="http://www.w3.org/2000/svg"
    stroke="none"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <path :d="iconPath" />
    <!-- If the icon needs multiple paths, you can extend this -->
  </svg>
</template>

<style scoped>
/* Icon-specific styles */
svg {
  display: inline-block;
  vertical-align: middle;
  flex-shrink: 0;
}

/* High contrast mode support */
@media (prefers-contrast: high) {
  svg {
    stroke: currentColor;
    stroke-width: 1;
  }
}

/* Reduced motion */
@media (prefers-reduced-motion: reduce) {
  svg {
    animation: none !important;
  }
}
</style>
