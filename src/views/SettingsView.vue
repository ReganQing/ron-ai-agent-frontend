<script setup lang="ts">
import { useSettingsStore } from '@/stores'

const settingsStore = useSettingsStore()
</script>

<template>
  <div class="settings-view h-full overflow-y-auto p-6">
    <div class="max-w-4xl mx-auto">
      <h1 class="text-3xl font-bold mb-8 gradient-text">设置</h1>

      <div class="space-y-6">
        <!-- Appearance Section -->
        <div class="bg-gray-900 rounded-lg p-6 border border-gray-800">
          <h2 class="text-xl font-semibold mb-4">外观</h2>
          <div class="text-gray-400">
            主题、字体大小和视觉偏好将在此处提供。
          </div>
        </div>

        <!-- Voice Section -->
        <div class="bg-gray-900 rounded-lg p-6 border border-gray-800">
          <h2 class="text-xl font-semibold mb-4">语音与音频</h2>
          <div class="text-gray-400">
            语音设置和语音配置将在此处提供。
          </div>
        </div>

        <!-- Chat Section -->
        <div class="bg-gray-900 rounded-lg p-6 border border-gray-800">
          <h2 class="text-xl font-semibold mb-4">聊天偏好</h2>
          <div class="text-gray-400">
            聊天行为和对话设置将在此处提供。
          </div>
        </div>

        <!-- Advanced Section -->
        <div class="bg-gray-900 rounded-lg p-6 border border-gray-800">
          <h2 class="text-xl font-semibold mb-4">高级设置</h2>
          <div class="text-gray-400">
            高级设置和开发者选项将在此处提供。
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