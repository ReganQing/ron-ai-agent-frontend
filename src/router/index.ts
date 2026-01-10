import { createRouter, createWebHistory } from 'vue-router'
import { useUIStore } from '@/stores'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('@/views/HomeView.vue'),
      meta: {
        title: 'Ron AI Agent - Intelligent Assistant'
      }
    },
    {
      path: '/chat',
      name: 'chat',
      component: () => import('@/views/ChatView.vue'),
      meta: {
        title: 'Chat - Ron AI Agent'
      }
    },
    {
      path: '/chat/:conversationId',
      name: 'chat-conversation',
      component: () => import('@/views/ChatView.vue'),
      meta: {
        title: 'Chat - Ron AI Agent'
      }
    },
    {
      path: '/settings',
      name: 'settings',
      component: () => import('@/views/SettingsView.vue'),
      meta: {
        title: 'Settings - Ron AI Agent'
      }
    },
    {
      path: '/about',
      name: 'about',
      component: () => import('@/views/AboutView.vue'),
      meta: {
        title: 'About - Ron AI Agent'
      }
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('@/views/NotFoundView.vue'),
      meta: {
        title: 'Page Not Found - Ron AI Agent'
      }
    }
  ],
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) {
      return savedPosition
    } else if (to.hash) {
      return {
        el: to.hash,
        behavior: 'smooth'
      }
    } else {
      return {
        top: 0,
        behavior: 'smooth'
      }
    }
  }
})

// Navigation guards
router.beforeEach((to, from, next) => {
  // Update page title
  if (to.meta.title) {
    document.title = to.meta.title as string
  }

  // Close mobile sidebar when navigating
  const uiStore = useUIStore()
  if (uiStore.isMobile) {
    uiStore.setSidebarOpen(false)
  }

  // Close all modals when navigating
  uiStore.closeAllModals()

  next()
})

router.afterEach((to, from) => {
  // Hide loading states after navigation
  const uiStore = useUIStore()
  uiStore.clearLoading()
})

export default router
