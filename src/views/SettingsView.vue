<script setup lang="ts">
import { useSettingsStore } from '@/stores'

const settingsStore = useSettingsStore()
</script>

<template>
  <div class="settings-view h-full overflow-y-auto p-6">
    <div class="max-w-4xl mx-auto">
      <h1 class="text-3xl font-bold mb-8 gradient-text">Settings</h1>

      <div class="space-y-6">
        <!-- Appearance Section -->
        <div class="bg-secondary-800 rounded-lg p-6 border border-secondary-700">
          <h2 class="text-xl font-semibold mb-4">Appearance</h2>
          <div class="text-secondary-400">
            Theme, font size, and visual preferences will be available here.
          </div>
        </div>

        <!-- Voice Section -->
        <div class="bg-secondary-800 rounded-lg p-6 border border-secondary-700">
          <h2 class="text-xl font-semibold mb-4">Voice & Audio</h2>
          <div class="text-secondary-400">
            Voice settings and speech configuration will be available here.
          </div>
        </div>

        <!-- Chat Section -->
        <div class="bg-secondary-800 rounded-lg p-6 border border-secondary-700">
          <h2 class="text-xl font-semibold mb-4">Chat Preferences</h2>
          <div class="text-secondary-400">
            Chat behavior and conversation settings will be available here.
          </div>
        </div>

        <!-- Advanced Section -->
        <div class="bg-secondary-800 rounded-lg p-6 border border-secondary-700">
          <h2 class="text-xl font-semibold mb-4">Advanced</h2>
          <div class="text-secondary-400">
            Advanced settings and developer options will be available here.
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.settings-view {
  height: 100%;
}
</style>