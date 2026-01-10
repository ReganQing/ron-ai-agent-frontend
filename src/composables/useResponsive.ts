import { ref, computed, onMounted, onUnmounted } from 'vue'

export interface ScreenSize {
  width: number
  height: number
}

export interface BreakpointValues {
  xs: number
  sm: number
  md: number
  lg: number
  xl: number
  '2xl': number
}

export interface ResponsiveState {
  screenSize: ScreenSize
  orientation: 'portrait' | 'landscape'
  isTouchDevice: boolean
  isMobile: boolean
  isTablet: boolean
  isDesktop: boolean
  breakpoints: {
    xs: boolean
    sm: boolean
    md: boolean
    lg: boolean
    xl: boolean
    '2xl': boolean
  }
}

const BREAKPOINTS: BreakpointValues = {
  xs: 0,
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536
}

export function useResponsive() {
  const screenSize = ref<ScreenSize>({ width: 0, height: 0 })
  const orientation = ref<'portrait' | 'landscape'>('portrait')
  const isTouchDevice = ref(false)

  // Computed properties for different device types
  const isMobile = computed(() => {
    return screenSize.value.width < BREAKPOINTS.md
  })

  const isTablet = computed(() => {
    return screenSize.value.width >= BREAKPOINTS.md && screenSize.value.width < BREAKPOINTS.lg
  })

  const isDesktop = computed(() => {
    return screenSize.value.width >= BREAKPOINTS.lg
  })

  // Breakpoint computed properties
  const breakpoints = computed(() => ({
    xs: screenSize.value.width >= BREAKPOINTS.xs,
    sm: screenSize.value.width >= BREAKPOINTS.sm,
    md: screenSize.value.width >= BREAKPOINTS.md,
    lg: screenSize.value.width >= BREAKPOINTS.lg,
    xl: screenSize.value.width >= BREAKPOINTS.xl,
    '2xl': screenSize.value.width >= BREAKPOINTS['2xl']
  }))

  // Get current breakpoint
  const currentBreakpoint = computed(() => {
    if (screenSize.value.width >= BREAKPOINTS['2xl']) return '2xl'
    if (screenSize.value.width >= BREAKPOINTS.xl) return 'xl'
    if (screenSize.value.width >= BREAKPOINTS.lg) return 'lg'
    if (screenSize.value.width >= BREAKPOINTS.md) return 'md'
    if (screenSize.value.width >= BREAKPOINTS.sm) return 'sm'
    return 'xs'
  })

  // Check if screen is within a range
  const isInRange = (min: keyof BreakpointValues, max: keyof BreakpointValues) => {
    return computed(() => {
      const minWidth = BREAKPOINTS[min]
      const maxWidth = BREAKPOINTS[max]
      return screenSize.value.width >= minWidth && screenSize.value.width < maxWidth
    })
  }

  // Update screen size
  const updateScreenSize = () => {
    if (typeof window !== 'undefined') {
      screenSize.value = {
        width: window.innerWidth,
        height: window.innerHeight
      }
      orientation.value = window.innerHeight > window.innerWidth ? 'portrait' : 'landscape'
    }
  }

  // Detect touch device
  const detectTouchDevice = () => {
    if (typeof window !== 'undefined') {
      isTouchDevice.value = (
        'ontouchstart' in window ||
        navigator.maxTouchPoints > 0 ||
        // @ts-ignore - for older browsers
        navigator.msMaxTouchPoints > 0
      )
    }
  }

  // Handle resize events with debouncing
  let resizeTimeout: number | null = null
  const handleResize = () => {
    if (resizeTimeout) {
      clearTimeout(resizeTimeout)
    }
    resizeTimeout = window.setTimeout(() => {
      updateScreenSize()
    }, 100)
  }

  // Handle orientation change
  const handleOrientationChange = () => {
    setTimeout(() => {
      updateScreenSize()
    }, 100) // Delay to get correct dimensions after orientation change
  }

  // Responsive utilities
  const getResponsiveValue = <T>(values: Partial<Record<keyof BreakpointValues, T>>): T => {
    const breakpoint = currentBreakpoint.value
    const breakpointsToCheck: (keyof BreakpointValues)[] = ['2xl', 'xl', 'lg', 'md', 'sm', 'xs']

    for (const bp of breakpointsToCheck) {
      if (values[bp] !== undefined && (bp === breakpoint || BREAKPOINTS[bp] <= BREAKPOINTS[breakpoint])) {
        return values[bp]!
      }
    }

    // Fallback to xs or first available value
    return values.xs || values.sm || values.md || values.lg || values.xl || values['2xl'] || (null as any)
  }

  const getSpacing = (multiplier: number = 1) => {
    return computed(() => {
      const baseSpacing = 16 // 1rem in pixels
      let adjustedMultiplier = multiplier

      if (isMobile.value) {
        adjustedMultiplier = multiplier * 0.75 // Reduce spacing on mobile
      } else if (isTablet.value) {
        adjustedMultiplier = multiplier * 0.875 // Slightly reduce on tablet
      }

      return `${adjustedMultiplier * baseSpacing}px`
    })
  }

  const getFontSize = (size: 'xs' | 'sm' | 'base' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl') => {
    const fontSizes = {
      xs: { mobile: '0.75rem', tablet: '0.875rem', desktop: '0.875rem' },
      sm: { mobile: '0.875rem', tablet: '1rem', desktop: '1rem' },
      base: { mobile: '1rem', tablet: '1.125rem', desktop: '1.125rem' },
      lg: { mobile: '1.125rem', tablet: '1.25rem', desktop: '1.25rem' },
      xl: { mobile: '1.25rem', tablet: '1.375rem', desktop: '1.5rem' },
      '2xl': { mobile: '1.375rem', tablet: '1.5rem', desktop: '1.75rem' },
      '3xl': { mobile: '1.5rem', tablet: '1.75rem', desktop: '2rem' },
      '4xl': { mobile: '1.75rem', tablet: '2rem', desktop: '2.25rem' },
      '5xl': { mobile: '2rem', tablet: '2.25rem', desktop: '2.5rem' }
    }

    return computed(() => {
      if (isMobile.value) return fontSizes[size].mobile
      if (isTablet.value) return fontSizes[size].tablet
      return fontSizes[size].desktop
    })
  }

  // Touch utilities
  const addTouchListeners = (element: HTMLElement, handlers: {
    onTouchStart?: (event: TouchEvent) => void
    onTouchMove?: (event: TouchEvent) => void
    onTouchEnd?: (event: TouchEvent) => void
  }) => {
    if (!isTouchDevice.value || !element) return

    if (handlers.onTouchStart) {
      element.addEventListener('touchstart', handlers.onTouchStart, { passive: true })
    }
    if (handlers.onTouchMove) {
      element.addEventListener('touchmove', handlers.onTouchMove, { passive: true })
    }
    if (handlers.onTouchEnd) {
      element.addEventListener('touchend', handlers.onTouchEnd, { passive: true })
    }
  }

  const removeTouchListeners = (element: HTMLElement, handlers: {
    onTouchStart?: (event: TouchEvent) => void
    onTouchMove?: (event: TouchEvent) => void
    onTouchEnd?: (event: TouchEvent) => void
  }) => {
    if (!isTouchDevice.value || !element) return

    if (handlers.onTouchStart) {
      element.removeEventListener('touchstart', handlers.onTouchStart)
    }
    if (handlers.onTouchMove) {
      element.removeEventListener('touchmove', handlers.onTouchMove)
    }
    if (handlers.onTouchEnd) {
      element.removeEventListener('touchend', handlers.onTouchEnd)
    }
  }

  // Lifecycle
  onMounted(() => {
    updateScreenSize()
    detectTouchDevice()

    if (typeof window !== 'undefined') {
      window.addEventListener('resize', handleResize)
      window.addEventListener('orientationchange', handleOrientationChange)
    }
  })

  onUnmounted(() => {
    if (typeof window !== 'undefined') {
      window.removeEventListener('resize', handleResize)
      window.removeEventListener('orientationchange', handleOrientationChange)
    }
    if (resizeTimeout) {
      clearTimeout(resizeTimeout)
    }
  })

  return {
    // State
    screenSize,
    orientation,
    isTouchDevice,
    isMobile,
    isTablet,
    isDesktop,
    breakpoints,
    currentBreakpoint,

    // Methods
    isInRange,
    getResponsiveValue,
    getSpacing,
    getFontSize,
    addTouchListeners,
    removeTouchListeners,
    updateScreenSize,

    // Constants
    BREAKPOINTS
  }
}

export type UseResponsiveReturn = ReturnType<typeof useResponsive>