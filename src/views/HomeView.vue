<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useUIStore, useChatStore } from '@/stores'
import { BaseButton, BaseCard, BaseIcon } from '@/components/ui'

const router = useRouter()
const uiStore = useUIStore()
const chatStore = useChatStore()

const isLoading = ref(false)

const startNewConversation = async (model: 'ronManus' | 'bookApp' = 'ronManus') => {
  isLoading.value = true
  try {
    const conversationId = chatStore.createConversation(model)
    await router.push(`/chat/${conversationId}`)
  } catch (error) {
    uiStore.showError('创建对话失败', error instanceof Error ? error.message : '未知错误')
  } finally {
    isLoading.value = false
  }
}

const features = [
  {
    icon: 'brain',
    title: '智能对话',
    description: '具备自然语言理解和上下文响应能力的高级 AI。'
  },
  {
    icon: 'message-circle',
    title: '多 AI 模型',
    description: '在 RonManus 助手和 BookApp 专业 AI 模型之间自由选择。'
  },
  {
    icon: 'zap',
    title: '实时流式传输',
    description: '体验流式消息传递带来的即时响应。'
  },
  {
    icon: 'mic',
    title: '语音交互',
    description: '支持语音转文字和文字转语音，实现免提交互。'
  },
  {
    icon: 'layers',
    title: '3D 可视化',
    description: '动态几何图形和交互式 3D 元素。'
  },
  {
    icon: 'shield',
    title: '隐私优先',
    description: '您的对话安全私密，支持本地存储选项。'
  }
]

onMounted(() => {
  // 欢迎动画
  setTimeout(() => {
    uiStore.showInfo(
      '欢迎使用 Ron AI 智能助手！',
      '与我们的智能助手开始对话，或探索下方的功能特性。',
      6000
    )
  }, 1000)
})
</script>

<template>
  <div class="home-view h-full overflow-y-auto">
    <!-- Hero Section -->
    <section class="relative min-h-screen flex items-center justify-center px-4 py-20">
      <!-- Background Elements -->
      <div class="absolute inset-0 overflow-hidden">
        <div class="absolute top-20 left-10 w-72 h-72 bg-primary-500/20 rounded-full filter blur-3xl animate-float"></div>
        <div class="absolute bottom-20 right-10 w-96 h-96 bg-accent-500/20 rounded-full filter blur-3xl animate-float" style="animation-delay: 2s;"></div>
      </div>

      <div class="relative z-10 text-center max-w-4xl mx-auto">
        <!-- 标题 -->
        <h1 class="text-5xl lg:text-7xl font-bold mb-6 gradient-text animate-fade-in">
          Ron AI 智能助手
        </h1>

        <!-- 副标题 -->
        <p class="text-xl lg:text-2xl text-gray-300 mb-8 max-w-2xl mx-auto animate-fade-in" style="animation-delay: 200ms;">
          您在对话、创作和生产力方面的智能伙伴
        </p>

        <!-- CTA 按钮 -->
        <div class="flex flex-col sm:flex-row gap-4 justify-center mb-12 animate-fade-in" style="animation-delay: 400ms;">
          <BaseButton
            variant="primary"
            size="lg"
            :loading="isLoading"
            @click="startNewConversation('ronManus')"
          >
            <BaseIcon name="message-circle" class="w-5 h-5 mr-2" />
            开始聊天
          </BaseButton>

          <BaseButton
            variant="secondary"
            size="lg"
            @click="startNewConversation('bookApp')"
          >
            <BaseIcon name="book-open" class="w-5 h-5 mr-2" />
            试试 BookApp AI
          </BaseButton>
        </div>

        <!-- 统计数据 -->
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-2xl mx-auto animate-fade-in" style="animation-delay: 600ms;">
          <div class="text-center">
            <div class="text-2xl font-bold text-primary-400">2</div>
            <div class="text-sm text-gray-400">AI 模型</div>
          </div>
          <div class="text-center">
            <div class="text-2xl font-bold text-accent-400">实时</div>
            <div class="text-sm text-gray-400">流式传输</div>
          </div>
          <div class="text-center">
            <div class="text-2xl font-bold text-green-400">100%</div>
            <div class="text-sm text-gray-400">私密</div>
          </div>
        </div>
      </div>

      <!-- Scroll Indicator -->
      <div class="absolute bottom-8 left-1/2 transform -translate-x-1/2 animate-bounce">
        <BaseIcon name="chevron-down" class="w-6 h-6 text-gray-400" />
      </div>
    </section>

    <!-- 功能特性章节 -->
    <section class="py-20 px-4">
      <div class="max-w-6xl mx-auto">
        <div class="text-center mb-16">
          <h2 class="text-3xl lg:text-4xl font-bold mb-4 gradient-text">
            强大的功能特性
          </h2>
          <p class="text-lg text-gray-300 max-w-2xl mx-auto">
            体验先进 AI 交互技术带来的下一代交互体验
          </p>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          <BaseCard
            v-for="(feature, index) in features"
            :key="feature.title"
            variant="default"
            padding="lg"
            hover
            class="animate-fade-in"
            :style="{ animationDelay: `${index * 100 + 800}ms` }"
          >
            <div class="text-center">
              <div class="w-16 h-16 bg-primary-500/20 rounded-lg flex items-center justify-center mx-auto mb-4">
                <BaseIcon :name="feature.icon" class="w-8 h-8 text-primary-400" />
              </div>
              <h3 class="text-xl font-semibold text-gray-100 mb-2">
                {{ feature.title }}
              </h3>
              <p class="text-gray-400">
                {{ feature.description }}
              </p>
            </div>
          </BaseCard>
        </div>
      </div>
    </section>

    <!-- CTA 章节 -->
    <section class="py-20 px-4">
      <div class="max-w-4xl mx-auto text-center">
        <BaseCard variant="outlined" padding="lg">
          <h2 class="text-3xl font-bold mb-4 gradient-text">
            准备开始了吗？
          </h2>
          <p class="text-lg text-gray-300 mb-8">
            加入数千位用户体验 AI 交互未来的行列
          </p>
          <BaseButton
            variant="primary"
            size="lg"
            @click="startNewConversation('ronManus')"
          >
            <BaseIcon name="rocket" class="w-5 h-5 mr-2" />
            开始您的第一次对话
          </BaseButton>
        </BaseCard>
      </div>
    </section>
  </div>
</template>

<style scoped>
/* Hero section animations */
@keyframes fade-in {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.animate-fade-in {
  animation: fade-in 0.8s ease-out forwards;
  opacity: 0;
}

/* Background animation */
@keyframes float {
  0%, 100% {
    transform: translateY(0px) rotate(0deg);
  }
  33% {
    transform: translateY(-20px) rotate(120deg);
  }
  66% {
    transform: translateY(10px) rotate(240deg);
  }
}

.animate-float {
  animation: float 6s ease-in-out infinite;
}

/* Responsive adjustments */
@media (max-width: 768px) {
  .gradient-text {
    font-size: 2.5rem;
  }
}

/* Reduced motion support */
@media (prefers-reduced-motion: reduce) {
  .animate-fade-in,
  .animate-float,
  .animate-bounce {
    animation: none;
  }
}
</style>