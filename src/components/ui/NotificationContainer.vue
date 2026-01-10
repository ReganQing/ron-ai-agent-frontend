<script setup lang="ts">
import { computed } from 'vue'
import { useUIStore } from '@/stores'
import { BaseButton, BaseIcon } from '@/components/ui'

const uiStore = useUIStore()

const notifications = computed(() => uiStore.activeNotifications)

const removeNotification = (id: string) => {
  uiStore.removeNotification(id)
}

const getNotificationIcon = (type: string) => {
  const icons = {
    success: 'check',
    error: 'x',
    warning: 'alert-triangle',
    info: 'info'
  }
  return icons[type as keyof typeof icons] || 'info'
}

const getNotificationColor = (type: string) => {
  const colors = {
    success: 'bg-green-500',
    error: 'bg-red-500',
    warning: 'bg-yellow-500',
    info: 'bg-blue-500'
  }
  return colors[type as keyof typeof colors] || 'bg-blue-500'
}
</script>

<template>
  <Teleport to="body">
    <div class="fixed top-20 right-4 z-50 space-y-2 pointer-events-none">
      <TransitionGroup
        name="notification"
        tag="div"
        class="space-y-2"
      >
        <div
          v-for="notification in notifications"
          :key="notification.id"
          class="notification-item pointer-events-auto max-w-sm w-full bg-secondary-800 border border-secondary-700 rounded-lg shadow-lg p-4 flex items-start space-x-3"
        >
          <!-- Icon -->
          <div :class="[
            'flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center',
            getNotificationColor(notification.type)
          ]">
            <BaseIcon :name="getNotificationIcon(notification.type)" class="w-3 h-3 text-white" />
          </div>

          <!-- Content -->
          <div class="flex-1 min-w-0">
            <p class="text-sm font-medium text-secondary-100">
              {{ notification.title }}
            </p>
            <p v-if="notification.message" class="text-sm text-secondary-400 mt-1">
              {{ notification.message }}
            </p>
          </div>

          <!-- Close Button -->
          <BaseButton
            variant="ghost"
            size="xs"
            @click="removeNotification(notification.id)"
            class="flex-shrink-0 ml-2"
            aria-label="Close notification"
          >
            <BaseIcon name="x" class="w-4 h-4" />
          </BaseButton>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<style scoped>
/* Notification animations */
.notification-enter-active,
.notification-leave-active {
  transition: all 0.3s ease;
}

.notification-enter-from {
  opacity: 0;
  transform: translateX(100%);
}

.notification-leave-to {
  opacity: 0;
  transform: translateX(100%);
}

.notification-move {
  transition: transform 0.3s ease;
}

/* Notification item styles */
.notification-item {
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}

/* Responsive adjustments */
@media (max-width: 640px) {
  .notification-item {
    max-width: calc(100vw - 2rem);
  }
}
</style>