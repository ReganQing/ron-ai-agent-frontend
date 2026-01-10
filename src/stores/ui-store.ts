import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import type { DeviceType, Orientation, Notification } from '@/types'
import { getDeviceType, getOrientation } from '@/utils'
import { UI } from '@/utils/constants'
import { useResponsive } from '@/composables/useResponsive'

export const useUIStore = defineStore('ui', () => {
  // Responsive composable
  const responsive = useResponsive()

  // State
  const sidebarOpen = ref(false)
  const notifications = ref<Notification[]>([])
  const modals = ref<Map<string, boolean>>(new Map())
  const loading = ref<Set<string>>(new Set())
  const tooltips = ref<Map<string, boolean>>(new Map())
  const deviceType = ref<DeviceType>('desktop')
  const orientation = ref<Orientation>('landscape')
  const screenSize = ref({ width: 1920, height: 1080 })
  const scrollPosition = ref({ x: 0, y: 0 })
  const isOnline = ref(navigator.onLine)
  const focusMode = ref(false)
  const fullscreenMode = ref(false)

  // Mobile-specific states
  const mobileMenuOpen = ref(false)
  const touchStartY = ref(0)
  const touchStartX = ref(0)
  const isPullToRefresh = ref(false)
  const swipeDirection = ref<'up' | 'down' | 'left' | 'right' | null>(null)

  // Getters
  const isMobile = computed(() => responsive.isMobile.value)
  const isTablet = computed(() => responsive.isTablet.value)
  const isDesktop = computed(() => responsive.isDesktop.value)

  const isPortrait = computed(() => orientation.value === 'portrait')
  const isLandscape = computed(() => orientation.value === 'landscape')

  const isLoading = computed(() => {
    return (key?: string) => {
      if (key) {
        return loading.value.has(key)
      }
      return loading.value.size > 0
    }
  })

  const getModal = computed(() => (name: string) => {
    return modals.value.get(name) || false
  })

  const getTooltip = computed(() => (name: string) => {
    return tooltips.value.get(name) || false
  })

  const activeNotifications = computed(() => {
    return notifications.value.filter(n => !n.persistent).slice(0, 5)
  })

  const persistentNotifications = computed(() => {
    return notifications.value.filter(n => n.persistent)
  })

  const unreadNotifications = computed(() => {
    return notifications.value.filter(n => !n.persistent && n.type !== 'info').length
  })

  const hasUnreadNotifications = computed(() => {
    return unreadNotifications.value > 0
  })

  // Actions
  const setSidebarOpen = (open: boolean) => {
    sidebarOpen.value = open
  }

  const toggleSidebar = () => {
    sidebarOpen.value = !sidebarOpen.value
  }

  const addNotification = (notification: Omit<Notification, 'id' | 'timestamp'>) => {
    const id = `notification_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    const newNotification: Notification = {
      ...notification,
      id,
      timestamp: new Date()
    }

    notifications.value.unshift(newNotification)

    // Auto-remove non-persistent notifications
    if (!notification.persistent) {
      const duration = notification.duration ?? 5000
      setTimeout(() => {
        removeNotification(id)
      }, duration)
    }

    return id
  }

  const removeNotification = (id: string) => {
    const index = notifications.value.findIndex(n => n.id === id)
    if (index > -1) {
      notifications.value.splice(index, 1)
    }
  }

  const clearNotifications = (persistentOnly: boolean = false) => {
    if (persistentOnly) {
      notifications.value = notifications.value.filter(n => n.persistent)
    } else {
      notifications.value = []
    }
  }

  const markAllAsRead = () => {
    // In a real implementation, you might have a read state
    // For now, we just clear non-persistent notifications
    clearNotifications()
  }

  // Modal management
  const openModal = (name: string) => {
    modals.value.set(name, true)
    document.body.style.overflow = 'hidden'
  }

  const closeModal = (name: string) => {
    modals.value.set(name, false)

    // Re-enable body scroll if no modals are open
    const hasOpenModal = Array.from(modals.value.values()).some(open => open)
    if (!hasOpenModal) {
      document.body.style.overflow = ''
    }
  }

  const toggleModal = (name: string) => {
    const isOpen = getModal.value(name)
    if (isOpen) {
      closeModal(name)
    } else {
      openModal(name)
    }
  }

  const closeAllModals = () => {
    modals.value.forEach((_, name) => closeModal(name))
  }

  // Loading management
  const setLoading = (key: string, loading: boolean) => {
    if (loading) {
      loading.value.add(key)
    } else {
      loading.value.delete(key)
    }
  }

  const clearLoading = (key?: string) => {
    if (key) {
      loading.value.delete(key)
    } else {
      loading.value.clear()
    }
  }

  // Tooltip management
  const showTooltip = (name: string) => {
    tooltips.value.set(name, true)
  }

  const hideTooltip = (name: string) => {
    tooltips.value.set(name, false)
  }

  const toggleTooltip = (name: string) => {
    const isVisible = getTooltip.value(name)
    tooltips.value.set(name, !isVisible)
  }

  const hideAllTooltips = () => {
    tooltips.value.forEach((_, name) => hideTooltip(name))
  }

  // Responsive utilities
  const updateDeviceType = () => {
    deviceType.value = getDeviceType()
    updateScreenSize()
  }

  const updateOrientation = () => {
    orientation.value = getOrientation()
  }

  const updateScreenSize = () => {
    screenSize.value = {
      width: window.innerWidth,
      height: window.innerHeight
    }
  }

  const updateScrollPosition = () => {
    scrollPosition.value = {
      x: window.scrollX,
      y: window.scrollY
    }
  }

  const setOnlineStatus = (online: boolean) => {
    isOnline.value = online

    // Show notification when status changes
    const type = online ? 'success' : 'error'
    const message = online ? 'Connection restored' : 'Connection lost'

    addNotification({
      type,
      title: message,
      duration: 3000
    })
  }

  const setFocusMode = (enabled: boolean) => {
    focusMode.value = enabled

    if (enabled) {
      addNotification({
        type: 'info',
        title: 'Focus mode enabled',
        message: 'Distractions have been minimized',
        duration: 3000
      })
    }
  }

  const setFullscreenMode = async (enabled: boolean) => {
    try {
      if (enabled && !document.fullscreenElement) {
        await document.documentElement.requestFullscreen()
        fullscreenMode.value = true
      } else if (!enabled && document.fullscreenElement) {
        await document.exitFullscreen()
        fullscreenMode.value = false
      }
    } catch (error) {
      console.warn('Failed to toggle fullscreen:', error)
      addNotification({
        type: 'error',
        title: 'Fullscreen not available',
        message: 'Your browser does not support fullscreen mode',
        duration: 3000
      })
    }
  }

  // Utility notifications
  const showSuccess = (title: string, message?: string, duration?: number) => {
    return addNotification({
      type: 'success',
      title,
      message,
      duration
    })
  }

  const showError = (title: string, message?: string, duration?: number) => {
    return addNotification({
      type: 'error',
      title,
      message,
      duration: duration ?? 8000
    })
  }

  const showWarning = (title: string, message?: string, duration?: number) => {
    return addNotification({
      type: 'warning',
      title,
      message,
      duration
    })
  }

  const showInfo = (title: string, message?: string, duration?: number) => {
    return addNotification({
      type: 'info',
      title,
      message,
      duration
    })
  }

  // Mobile-specific actions
  const setMobileMenuOpen = (open: boolean) => {
    mobileMenuOpen.value = open
  }

  const toggleMobileMenu = () => {
    mobileMenuOpen.value = !mobileMenuOpen.value
  }

  // Touch gesture handlers
  const handleTouchStart = (event: TouchEvent) => {
    const touch = event.touches[0]
    touchStartY.value = touch.clientY
    touchStartX.value = touch.clientX
    swipeDirection.value = null
  }

  const handleTouchMove = (event: TouchEvent) => {
    if (!touchStartY.value || !touchStartX.value) return

    const touch = event.touches[0]
    const deltaY = touch.clientY - touchStartY.value
    const deltaX = touch.clientX - touchStartX.value
    const absDeltaX = Math.abs(deltaX)
    const absDeltaY = Math.abs(deltaY)

    // Determine swipe direction
    if (absDeltaX > absDeltaY) {
      swipeDirection.value = deltaX > 0 ? 'right' : 'left'
    } else {
      swipeDirection.value = deltaY > 0 ? 'down' : 'up'
    }

    // Pull to refresh detection
    if (window.scrollY === 0 && deltaY > 100) {
      isPullToRefresh.value = true
    }
  }

  const handleTouchEnd = (event: TouchEvent) => {
    // Handle swipe gestures
    if (swipeDirection.value) {
      handleSwipeGesture(swipeDirection.value)
    }

    // Handle pull to refresh
    if (isPullToRefresh.value) {
      handlePullToRefresh()
    }

    // Reset touch state
    touchStartY.value = 0
    touchStartX.value = 0
    swipeDirection.value = null
    isPullToRefresh.value = false
  }

  const handleSwipeGesture = (direction: 'up' | 'down' | 'left' | 'right') => {
    // Emit custom event for components to handle
    const swipeEvent = new CustomEvent('swipe', {
      detail: { direction, isMobile: isMobile.value }
    })
    window.dispatchEvent(swipeEvent)

    // Handle built-in swipe actions
    if (direction === 'left' && sidebarOpen.value && isMobile.value) {
      // Close sidebar on left swipe
      setSidebarOpen(false)
    } else if (direction === 'right' && !sidebarOpen.value && isMobile.value) {
      // Open sidebar on right swipe
      setSidebarOpen(true)
    }
  }

  const handlePullToRefresh = () => {
    // Emit pull to refresh event
    const refreshEvent = new CustomEvent('pull-to-refresh', {
      detail: { isMobile: isMobile.value }
    })
    window.dispatchEvent(refreshEvent)
  }

  // Responsive utility methods
  const getResponsiveClass = (classes: { mobile?: string; tablet?: string; desktop?: string }) => {
    if (isMobile.value && classes.mobile) return classes.mobile
    if (isTablet.value && classes.tablet) return classes.tablet
    if (isDesktop.value && classes.desktop) return classes.desktop
    return ''
  }

  const getResponsiveValue = <T>(values: { mobile: T; tablet: T; desktop: T }): T => {
    if (isMobile.value) return values.mobile
    if (isTablet.value) return values.tablet
    return values.desktop
  }

  // Keyboard shortcuts
  const getKeyboardShortcut = (event: KeyboardEvent): string | null => {
    const parts = []

    if (event.ctrlKey || event.metaKey) parts.push('Ctrl')
    if (event.altKey) parts.push('Alt')
    if (event.shiftKey) parts.push('Shift')

    let key = event.key
    if (key === ' ') key = 'Space'
    if (key === 'ArrowUp') key = 'Up'
    if (key === 'ArrowDown') key = 'Down'
    if (key === 'ArrowLeft') key = 'Left'
    if (key === 'ArrowRight') key = 'Right'

    parts.push(key)

    return parts.join('+')
  }

  // Event listeners setup
  const setupEventListeners = () => {
    // Window resize
    window.addEventListener('resize', () => {
      updateDeviceType()
      updateOrientation()
    })

    // Window scroll
    window.addEventListener('scroll', updateScrollPosition, { passive: true })

    // Online/offline status
    window.addEventListener('online', () => setOnlineStatus(true))
    window.addEventListener('offline', () => setOnlineStatus(false))

    // Fullscreen change
    document.addEventListener('fullscreenchange', () => {
      fullscreenMode.value = !!document.fullscreenElement
    })

    // Click outside to close tooltips and dropdowns
    document.addEventListener('click', (event) => {
      const target = event.target as HTMLElement

      // Hide tooltips when clicking outside
      hideAllTooltips()

      // Close sidebar on mobile when clicking outside
      if (isMobile.value && sidebarOpen.value) {
        const sidebar = document.querySelector('[data-sidebar]')
        if (sidebar && !sidebar.contains(target)) {
          setSidebarOpen(false)
        }
      }
    })

    // Keyboard shortcuts
    document.addEventListener('keydown', (event) => {
      const shortcut = getKeyboardShortcut(event)

      // Handle common shortcuts
      switch (shortcut) {
        case 'Escape':
          closeAllModals()
          hideAllTooltips()
          if (fullscreenMode.value) {
            setFullscreenMode(false)
          }
          break

        case 'Ctrl+k':
        case 'Meta+k':
          event.preventDefault()
          // Could open command palette here
          break

        case 'Ctrl+/':
        case 'Meta+/':
          event.preventDefault()
          toggleSidebar()
          break

        case 'F11':
          event.preventDefault()
          setFullscreenMode(!fullscreenMode.value)
          break
      }
    })

    // Prevent navigation when there are unsaved changes
    window.addEventListener('beforeunload', (event) => {
      if (loading.value.size > 0) {
        event.preventDefault()
        event.returnValue = 'There are ongoing operations. Are you sure you want to leave?'
      }
    })
  }

  // Initialize store
  const initialize = () => {
    updateDeviceType()
    updateOrientation()
    updateScreenSize()
    updateScrollPosition()
    setupEventListeners()

    // Show welcome notification
    setTimeout(() => {
      showInfo(
        'Welcome to Ron AI Agent',
        'Start a conversation with our AI assistant',
        5000
      )
    }, 1000)
  }

  return {
    // State
    sidebarOpen,
    notifications,
    modals,
    loading,
    tooltips,
    deviceType,
    orientation,
    screenSize,
    scrollPosition,
    isOnline,
    focusMode,
    fullscreenMode,
    mobileMenuOpen,
    touchStartY,
    touchStartX,
    isPullToRefresh,
    swipeDirection,

    // Getters
    isMobile,
    isTablet,
    isDesktop,
    isPortrait,
    isLandscape,
    isLoading,
    getModal,
    getTooltip,
    activeNotifications,
    persistentNotifications,
    unreadNotifications,
    hasUnreadNotifications,

    // Actions
    setSidebarOpen,
    toggleSidebar,
    addNotification,
    removeNotification,
    clearNotifications,
    markAllAsRead,
    openModal,
    closeModal,
    toggleModal,
    closeAllModals,
    setLoading,
    clearLoading,
    showTooltip,
    hideTooltip,
    toggleTooltip,
    hideAllTooltips,
    updateDeviceType,
    updateOrientation,
    updateScreenSize,
    updateScrollPosition,
    setOnlineStatus,
    setFocusMode,
    setFullscreenMode,
    showSuccess,
    showError,
    showWarning,
    showInfo,

    // Mobile-specific actions
    setMobileMenuOpen,
    toggleMobileMenu,
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
    handleSwipeGesture,
    handlePullToRefresh,
    getResponsiveClass,
    getResponsiveValue,

    // Legacy actions
    getKeyboardShortcut,
    initialize
  }
})