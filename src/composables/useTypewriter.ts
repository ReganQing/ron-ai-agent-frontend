import { ref, computed } from 'vue'

interface TypewriterOptions {
  speed?: number // 字符间隔时间 (ms)
  startDelay?: number // 开始延迟 (ms)
  onFinish?: () => void // 完成回调
  onPause?: () => void // 暂停回调
  onResume?: () => void // 恢复回调
}

export function useTypewriter(options: TypewriterOptions = {}) {
  const {
    speed = 30, // 默认30ms一个字符
    startDelay = 0,
    onFinish,
    onPause,
    onResume
  } = options

  const displayedText = ref('')
  const isTyping = ref(false)
  const isPaused = ref(false)
  const currentIndex = ref(0)
  const targetText = ref('')

  let timeoutId: ReturnType<typeof setTimeout> | null = null
  let startTime: number | null = null

  const start = (text: string) => {
    // 停止之前的打字机效果
    stop()

    targetText.value = text
    currentIndex.value = 0
    displayedText.value = ''
    isTyping.value = true
    isPaused.value = false

    console.log('Starting typewriter effect for text:', text.substring(0, 50) + '...')

    // 延迟开始
    timeoutId = setTimeout(() => {
      startTime = Date.now()
      typeNextCharacter()
    }, startDelay)
  }

  const typeNextCharacter = () => {
    if (isPaused.value) {
      onPause?.()
      return
    }

    if (currentIndex.value < targetText.value.length) {
      // 处理换行符和特殊字符
      const char = targetText.value[currentIndex.value]
      displayedText.value += char
      currentIndex.value++

      // 计算下一个字符的延迟时间
      let nextDelay = speed

      // 对标点符号稍微增加延迟
      if (['。', '！', '？', '，', '；', '：', '.', '!', '?', ',', ';', ':'].includes(char)) {
        nextDelay = speed * 2
      }

      // 对段落换行增加延迟
      if (char === '\n' || char === '\r\n') {
        nextDelay = speed * 3
      }

      timeoutId = setTimeout(typeNextCharacter, nextDelay)
    } else {
      // 打字完成
      isTyping.value = false
      const duration = startTime ? Date.now() - startTime : 0
      console.log(`Typewriter completed in ${duration}ms`)
      onFinish?.()
    }
  }

  const pause = () => {
    if (!isTyping.value || isPaused.value) return

    isPaused.value = true
    if (timeoutId) {
      clearTimeout(timeoutId)
      timeoutId = null
    }
    onPause?.()
  }

  const resume = () => {
    if (!isTyping.value || !isPaused.value) return

    isPaused.value = false
    onResume?.()
    typeNextCharacter()
  }

  const stop = () => {
    if (timeoutId) {
      clearTimeout(timeoutId)
      timeoutId = null
    }

    isTyping.value = false
    isPaused.value = false
    currentIndex.value = 0
  }

  const complete = () => {
    stop()
    displayedText.value = targetText.value
    currentIndex.value = targetText.value.length
    isTyping.value = false
    console.log('Typewriter forced to complete')
    onFinish?.()
  }

  // 更新目标文本但不重新开始
  const updateTargetText = (newText: string) => {
    targetText.value = newText
    console.log('Target text updated, new length:', newText.length)
  }

  // 立跳到指定位置
  const jumpTo = (index: number) => {
    if (index < 0 || index > targetText.value.length) return

    currentIndex.value = index
    displayedText.value = targetText.value.substring(0, index)

    if (index >= targetText.value.length) {
      stop()
      onFinish?.()
    }
  }

  // 获取进度
  const progress = computed(() => {
    if (targetText.value.length === 0) return 0
    return Math.round((currentIndex.value / targetText.value.length) * 100)
  })

  // 获取剩余字符数
  const remainingChars = computed(() => {
    return targetText.value.length - currentIndex.value
  })

  // 获取预计剩余时间
  const estimatedTimeRemaining = computed(() => {
    return remainingChars.value * speed
  })

  return {
    // 状态
    displayedText,
    isTyping,
    isPaused,
    currentIndex,
    targetText,
    progress,
    remainingChars,
    estimatedTimeRemaining,

    // 方法
    start,
    pause,
    resume,
    stop,
    complete,
    jumpTo,
    updateTargetText
  }
}