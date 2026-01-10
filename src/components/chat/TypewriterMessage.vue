<script setup lang="ts">
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { useTypewriter } from '@/composables/useTypewriter'
import { BaseIcon } from '@/components/ui'
import { useGsapAnimations } from '@/composables/useGsapAnimations'

interface Props {
  content: string
  isTyping?: boolean
  showControls?: boolean
  speed?: number
  autoScroll?: boolean
  onFinish?: () => void
}

const props = withDefaults(defineProps<Props>(), {
  isTyping: true,
  showControls: true,
  speed: 30,
  autoScroll: true
})

const emit = defineEmits<{
  finished: []
  paused: []
  resumed: []
}>()

// 打字机效果
const typewriter = useTypewriter({
  speed: props.speed,
  startDelay: 100,
  onFinish: () => {
    emit('finished')
    props.onFinish?.()
  }
})

// 消息容器引用
const messageContainerRef = ref<HTMLElement>()
const scrollContainerRef = ref<HTMLElement>()

// 控制状态
const showFullText = ref(false)
const isHovering = ref(false)
const autoScrollEnabled = ref(props.autoScroll)

// 动画
const { fadeIn } = useGsapAnimations()

// 计算属性
const displayContent = computed(() => {
  return showFullText.value ? typewriter.targetText.value : typewriter.displayedText.value
})

const typewriterProgress = computed(() => typewriter.progress.value)

const isLongMessage = computed(() => {
  return typewriter.targetText.value.length > 200
})

// 自动滚动
const scrollToBottom = (smooth: boolean = true) => {
  if (!autoScrollEnabled.value || !scrollContainerRef.value) return

  const container = scrollContainerRef.value
  if (smooth) {
    container.scrollTo({
      top: container.scrollHeight,
      behavior: 'smooth'
    })
  } else {
    container.scrollTop = container.scrollHeight
  }
}

// 监听内容变化，自动滚动
watch(() => typewriter.displayedText.value, async () => {
  if (autoScrollEnabled.value && !isHovering.value) {
    await nextTick()
    scrollToBottom()
  }
})

// 监听打字状态变化
watch(() => props.isTyping, (newVal) => {
  if (newVal && typewriter.targetText.value !== props.content) {
    // 开始新的打字效果
    showFullText.value = false
    typewriter.start(props.content)
  }
})

// 监听内容变化，用于流式更新
watch(() => props.content, (newContent, oldContent) => {
  if (props.isTyping && newContent !== oldContent && newContent !== typewriter.targetText.value) {
    // 如果内容在流式过程中发生变化，更新目标文本
    typewriter.updateTargetText(newContent)

    // 如果当前已经显示到了旧的末尾，继续从当前位置打字
    if (typewriter.currentIndex.value >= oldContent.length) {
      // 继续打字新内容
      typewriter.resume()
    }
  }
}, { immediate: false })

// 鼠标悬停控制
const handleMouseEnter = () => {
  isHovering.value = true
  if (typewriter.isTyping.value) {
    typewriter.pause()
  }
}

const handleMouseLeave = () => {
  isHovering.value = false
  if (typewriter.isPaused.value) {
    typewriter.resume()
  }
}

// 控制方法
const toggleTypewriter = () => {
  if (typewriter.isTyping.value) {
    if (typewriter.isPaused.value) {
      typewriter.resume()
    } else {
      typewriter.pause()
    }
  }
}

const showCompleteText = () => {
  showFullText.value = true
  typewriter.complete()
}

const restartTypewriter = () => {
  showFullText.value = false
  typewriter.start(props.content)
}

const toggleAutoScroll = () => {
  autoScrollEnabled.value = !autoScrollEnabled.value
  if (autoScrollEnabled.value) {
    scrollToBottom()
  }
}

// 键盘快捷键
const handleKeydown = (event: KeyboardEvent) => {
  if (!props.isTyping) return

  switch (event.key) {
    case ' ':
      event.preventDefault()
      toggleTypewriter()
      break
    case 'Escape':
      event.preventDefault()
      showCompleteText()
      break
    case 'r':
      if (event.ctrlKey || event.metaKey) {
        event.preventDefault()
        restartTypewriter()
      }
      break
  }
}

// 生命周期
onMounted(() => {
  document.addEventListener('keydown', handleKeydown)

  if (props.isTyping && props.content) {
    typewriter.start(props.content)
  }

  // 初始动画
  if (messageContainerRef.value) {
    fadeIn(messageContainerRef.value, { duration: 0.5 })
  }
})

onUnmounted(() => {
  document.removeEventListener('keydown', handleKeydown)
  typewriter.stop()
})

// 暴露方法给父组件
defineExpose({
  pause: () => typewriter.pause(),
  resume: () => typewriter.resume(),
  complete: () => typewriter.complete(),
  restart: () => restartTypewriter(),
  scrollToBottom
})
</script>

<template>
  <div
    ref="messageContainerRef"
    class="typewriter-message relative"
    @mouseenter="handleMouseEnter"
    @mouseleave="handleMouseLeave"
  >
    <!-- 消息内容 -->
    <div
      ref="scrollContainerRef"
      class="message-content max-h-96 overflow-y-auto pr-2"
      :class="{
        'scrollbar-thin scrollbar-thumb-secondary-600 scrollbar-track-transparent': autoScrollEnabled
      }"
    >
      <div class="whitespace-pre-wrap text-secondary-100 leading-relaxed">
        {{ displayContent }}
        <!-- 打字光标 -->
        <span
          v-if="typewriter.isTyping && !typewriter.isPaused && !showFullText"
          class="inline-block w-0.5 h-5 bg-primary-400 animate-pulse ml-0.5"
        />
        <!-- 暂停指示器 -->
        <span
          v-if="typewriter.isPaused && !showFullText"
          class="inline-block ml-2 text-secondary-500 text-xs"
        >
          ⏸ 已暂停
        </span>
      </div>
    </div>

    <!-- 控制面板 -->
    <div
      v-if="showControls && isLongMessage"
      class="controls-panel mt-3 flex items-center justify-between text-xs text-secondary-500"
    >
      <!-- 进度信息 -->
      <div class="flex items-center space-x-3">
        <div class="flex items-center space-x-1">
          <div class="w-20 bg-secondary-700 rounded-full h-1.5">
            <div
              class="bg-primary-500 h-1.5 rounded-full transition-all duration-300"
              :style="{ width: `${typewriterProgress}%` }"
            />
          </div>
          <span>{{ typewriterProgress }}%</span>
        </div>

        <span v-if="typewriter.remainingChars > 0">
          剩余 {{ typewriter.remainingChars }} 字符
        </span>
      </div>

      <!-- 控制按钮 -->
      <div class="flex items-center space-x-2">
        <!-- 播放/暂停 -->
        <button
          @click="toggleTypewriter"
          class="p-1 rounded hover:bg-secondary-700 transition-colors"
          :title="typewriter.isPaused ? '继续 (空格)' : '暂停 (空格)'"
        >
          <BaseIcon
            :name="typewriter.isPaused ? 'play' : 'pause'"
            class="w-3 h-3"
          />
        </button>

        <!-- 完成 -->
        <button
          v-if="typewriter.isTyping"
          @click="showCompleteText"
          class="p-1 rounded hover:bg-secondary-700 transition-colors"
          title="立即显示 (ESC)"
        >
          <BaseIcon name="fast-forward" class="w-3 h-3" />
        </button>

        <!-- 重启 -->
        <button
          @click="restartTypewriter"
          class="p-1 rounded hover:bg-secondary-700 transition-colors"
          title="重新开始 (Ctrl+R)"
        >
          <BaseIcon name="refresh-cw" class="w-3 h-3" />
        </button>

        <!-- 自动滚动 -->
        <button
          @click="toggleAutoScroll"
          class="p-1 rounded hover:bg-secondary-700 transition-colors"
          :class="{ 'text-primary-400': autoScrollEnabled }"
          :title="autoScrollEnabled ? '关闭自动滚动' : '开启自动滚动'"
        >
          <BaseIcon name="arrow-down" class="w-3 h-3" />
        </button>
      </div>
    </div>

    <!-- 快捷键提示 (悬停时显示) -->
    <div
      v-if="isHovering && showControls"
      class="absolute -top-8 left-0 bg-secondary-800 text-xs text-secondary-300 px-2 py-1 rounded shadow-lg"
    >
      空格: 暂停/继续 | ESC: 立即完成 | Ctrl+R: 重启
    </div>
  </div>
</template>

<style scoped>
.typewriter-message {
  transition: all 0.3s ease;
}

.message-content {
  transition: all 0.2s ease;
}

/* 自定义滚动条 */
.message-content::-webkit-scrollbar {
  width: 4px;
}

.message-content::-webkit-scrollbar-track {
  background: transparent;
}

.message-content::-webkit-scrollbar-thumb {
  background-color: rgb(107 114 128); /* secondary-600 */
  border-radius: 2px;
}

.message-content::-webkit-scrollbar-thumb:hover {
  background-color: rgb(75 85 99); /* secondary-700 */
}

/* 打字机光标动画 */
@keyframes cursor-blink {
  0%, 50% { opacity: 1; }
  51%, 100% { opacity: 0; }
}

/* 进度条动画 */
@keyframes progress-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.7; }
}

.controls-panel {
  animation: fadeIn 0.3s ease;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(5px); }
  to { opacity: 1; transform: translateY(0); }
}
</style>