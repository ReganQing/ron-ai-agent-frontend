<script setup lang="ts">
import { BaseButton, BaseIcon } from '@/components/ui'
</script>

<template>
  <div class="not-found-view h-full flex items-center justify-center p-6">
    <div class="text-center max-w-md">
      <div class="mb-8">
        <h1 class="text-6xl font-bold text-primary-400 mb-4">404</h1>
        <h2 class="text-2xl font-semibold text-secondary-100 mb-4">Page Not Found</h2>
        <p class="text-secondary-400 mb-8">
          The page you're looking for doesn't exist or has been moved.
        </p>
      </div>

      <div class="space-y-4">
        <BaseButton variant="primary" @click="$router.push('/')">
          <BaseIcon name="home" class="w-4 h-4 mr-2" />
          Go Home
        </BaseButton>

        <div>
          <BaseButton variant="ghost" @click="$router.back()">
            <BaseIcon name="arrow-left" class="w-4 h-4 mr-2" />
            Go Back
          </BaseButton>
        </div>
      </div>

      <div class="mt-12 text-sm text-secondary-500">
        <p>Lost? Let our AI guide you back home.</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.not-found-view {
  min-height: 60vh;
}
</style>