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
    uiStore.showError('Failed to create conversation', error instanceof Error ? error.message : 'Unknown error')
  } finally {
    isLoading.value = false
  }
}

const features = [
  {
    icon: 'brain',
    title: 'Intelligent Conversations',
    description: 'Advanced AI with natural language understanding and contextual responses.'
  },
  {
    icon: 'message-circle',
    title: 'Multiple AI Models',
    description: 'Choose between RonManus assistant and BookApp specialized AI models.'
  },
  {
    icon: 'zap',
    title: 'Real-time Streaming',
    description: 'Experience instant responses with streaming message delivery.'
  },
  {
    icon: 'mic',
    title: 'Voice Interactions',
    description: 'Support for speech-to-text and text-to-speech for hands-free conversations.'
  },
  {
    icon: 'layers',
    title: '3D Visualizations',
    description: 'Dynamic geometric shapes and interactive 3D elements.'
  },
  {
    icon: 'shield',
    title: 'Privacy First',
    description: 'Your conversations are secure and private with local storage options.'
  }
]

onMounted(() => {
  // Welcome animation
  setTimeout(() => {
    uiStore.showInfo(
      'Welcome to Ron AI Agent!',
      'Start a conversation with our intelligent assistant or explore the features below.',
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
        <!-- Title -->
        <h1 class="text-5xl lg:text-7xl font-bold mb-6 gradient-text animate-fade-in">
          Ron AI Agent
        </h1>

        <!-- Subtitle -->
        <p class="text-xl lg:text-2xl text-secondary-300 mb-8 max-w-2xl mx-auto animate-fade-in" style="animation-delay: 200ms;">
          Your intelligent companion for conversations, creativity, and productivity
        </p>

        <!-- CTA Buttons -->
        <div class="flex flex-col sm:flex-row gap-4 justify-center mb-12 animate-fade-in" style="animation-delay: 400ms;">
          <BaseButton
            variant="primary"
            size="lg"
            :loading="isLoading"
            @click="startNewConversation('ronManus')"
          >
            <BaseIcon name="message-circle" class="w-5 h-5 mr-2" />
            Start Chatting
          </BaseButton>

          <BaseButton
            variant="secondary"
            size="lg"
            @click="startNewConversation('bookApp')"
          >
            <BaseIcon name="book-open" class="w-5 h-5 mr-2" />
            Try BookApp AI
          </BaseButton>
        </div>

        <!-- Stats -->
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-2xl mx-auto animate-fade-in" style="animation-delay: 600ms;">
          <div class="text-center">
            <div class="text-2xl font-bold text-primary-400">2</div>
            <div class="text-sm text-secondary-400">AI Models</div>
          </div>
          <div class="text-center">
            <div class="text-2xl font-bold text-accent-400">Real-time</div>
            <div class="text-sm text-secondary-400">Streaming</div>
          </div>
          <div class="text-center">
            <div class="text-2xl font-bold text-green-400">100%</div>
            <div class="text-sm text-secondary-400">Private</div>
          </div>
        </div>
      </div>

      <!-- Scroll Indicator -->
      <div class="absolute bottom-8 left-1/2 transform -translate-x-1/2 animate-bounce">
        <BaseIcon name="chevron-down" class="w-6 h-6 text-secondary-400" />
      </div>
    </section>

    <!-- Features Section -->
    <section class="py-20 px-4">
      <div class="max-w-6xl mx-auto">
        <div class="text-center mb-16">
          <h2 class="text-3xl lg:text-4xl font-bold mb-4 gradient-text">
            Powerful Features
          </h2>
          <p class="text-lg text-secondary-300 max-w-2xl mx-auto">
            Experience the next generation of AI interaction with advanced capabilities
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
              <h3 class="text-xl font-semibold text-secondary-100 mb-2">
                {{ feature.title }}
              </h3>
              <p class="text-secondary-400">
                {{ feature.description }}
              </p>
            </div>
          </BaseCard>
        </div>
      </div>
    </section>

    <!-- CTA Section -->
    <section class="py-20 px-4">
      <div class="max-w-4xl mx-auto text-center">
        <BaseCard variant="outlined" padding="lg">
          <h2 class="text-3xl font-bold mb-4 gradient-text">
            Ready to Get Started?
          </h2>
          <p class="text-lg text-secondary-300 mb-8">
            Join thousands of users already experiencing the future of AI interaction
          </p>
          <BaseButton
            variant="primary"
            size="lg"
            @click="startNewConversation('ronManus')"
          >
            <BaseIcon name="rocket" class="w-5 h-5 mr-2" />
            Start Your First Conversation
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