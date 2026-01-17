<script setup lang="ts">
/**
 * Three.js 粒子背景组件（性能优化版）
 *
 * @description
 * 优化后的 3D 粒子背景，支持：
 * - 动态粒子数量（根据设备性能）
 * - 性能监控（FPS）
 * - 自动降级到节能模式
 * - 渲染优化（关闭 stencil、对象池）
 *
 * @features
 * - 高性能模式：300 个粒子（60 FPS）
 * - 中等模式：150 个粒子（30 FPS，默认）
 * - 低功耗模式：50 个粒子（15 FPS）
 * - 实时 FPS 显示（开发模式）
 * - 动态质量调整（自动降级）
 * - 可见性 API 优化（后台暂停）
 */

import { onMounted, onUnmounted, ref, computed, toRefs, watch } from 'vue'
import * as THREE from 'three'
import { useSettingsStore, useUIStore } from '@/stores'
import {
  createDefaultSceneConfig,
  createParticleSystem,
  handleResize as resizeRenderer,
} from '@/utils/three-helpers'
import { THREE_CONSTANTS } from '@/utils/constants'
import type { SceneConfig, ParticleSystem } from '@/types'

/**
 * 性能等级类型
 */
type PerformanceMode = 'high' | 'medium' | 'low'

/**
 * 性能配置
 */
interface PerformanceConfig {
  particleCount: number
  targetFps: number
  frameInterval: number
  enableParticleAnimation: boolean
  enableMouseInteraction: boolean
}

/**
 * 性能等级配置
 */
const PERFORMANCE_CONFIGS: Record<PerformanceMode, PerformanceConfig> = {
  high: {
    particleCount: 300,
    targetFps: 60,
    frameInterval: 1000 / 60,
    enableParticleAnimation: true,
    enableMouseInteraction: true,
  },
  medium: {
    particleCount: 150,
    targetFps: 30,
    frameInterval: 1000 / 30,
    enableParticleAnimation: true,
    enableMouseInteraction: true,
  },
  low: {
    particleCount: 50,
    targetFps: 15,
    frameInterval: 1000 / 15,
    enableParticleAnimation: false,
    enableMouseInteraction: false,
  },
}

/**
 * 性能监控器
 */
class PerformanceMonitor {
  private fps: number = 0
  private frameCount: number = 0
  private lastTime: number = performance.now()
  private fpsUpdateInterval: number = 1000
  private lastFpsUpdate: number = performance.now()

  tick(): void {
    this.frameCount++
    const now = performance.now()

    if (now - this.lastFpsUpdate >= this.fpsUpdateInterval) {
      this.fps = Math.round((this.frameCount * 1000) / (now - this.lastFpsUpdate))
      this.frameCount = 0
      this.lastFpsUpdate = now
    }
  }

  getFps(): number {
    return this.fps
  }

  reset(): void {
    this.frameCount = 0
    this.lastTime = performance.now()
    this.lastFpsUpdate = performance.now()
    this.fps = 0
  }
}

const props = withDefaults(
  defineProps<{
    enabled?: boolean
    interactive?: boolean
    particleCount?: number
  }>(),
  {
    enabled: true,
    interactive: true,
    particleCount: 100,
  },
)

const canvasRef = ref<HTMLCanvasElement>()
const settingsStore = useSettingsStore()
const uiStore = useUIStore()

let scene: THREE.Scene
let camera: THREE.PerspectiveCamera
let renderer: THREE.WebGLRenderer
let particles: THREE.Points | null = null

let animationId: number | null = null
let isRunning: boolean = false
let isPaused: boolean = false
let lastFrameTime: number = 0

const performanceMode = ref<PerformanceMode>('medium')
const performanceMonitor = new PerformanceMonitor()
let currentConfig = computed(() => PERFORMANCE_CONFIGS[performanceMode.value])

const isDev = computed(() => import.meta.env.DEV)

let mouse = { x: 0, y: 0 }
let targetMouse = { x: 0, y: 0 }

const vector3Pool = {
  mousePos: new THREE.Vector3(),
  tempVec: new THREE.Vector3(),
}

const sceneConfig = createDefaultSceneConfig()

const detectPerformanceMode = (): PerformanceMode => {
  const cores = navigator.hardwareConcurrency || 2
  const memory = (navigator as any).deviceMemory || 4
  const connection = (navigator as any).connection?.effectiveType || '4g'

  if (cores >= 8 && memory >= 8 && connection === '4g') {
    return 'high'
  } else if (cores >= 4 && memory >= 4) {
    return 'medium'
  } else {
    return 'low'
  }
}

const autoAdjustPerformance = () => {
  const currentFps = performanceMonitor.getFps()
  const targetFps = currentConfig.value.targetFps

  if (currentFps < targetFps * 0.7 && currentFps > 0) {
    if (performanceMode.value === 'high') {
      performanceMode.value = 'medium'
      console.log('[ThreeBackground] 性能降级: high → medium')
    } else if (performanceMode.value === 'medium') {
      performanceMode.value = 'low'
      console.log('[ThreeBackground] 性能降级: medium → low')
    }
  }
}

const initScene = () => {
  if (!canvasRef.value || !props.enabled) return

  performanceMode.value = detectPerformanceMode()
  console.log('[ThreeBackground] 检测到性能等级:', performanceMode.value)

  scene = new THREE.Scene()
  scene.fog = new THREE.Fog(sceneConfig.background as number, 10, 50)

  const aspect = window.innerWidth / window.innerHeight
  camera = new THREE.PerspectiveCamera(
    sceneConfig.camera.fov,
    aspect,
    sceneConfig.camera.near,
    sceneConfig.camera.far,
  )
  camera.position.copy(sceneConfig.camera.position)
  camera.lookAt(sceneConfig.camera.target)

  renderer = new THREE.WebGLRenderer({
    canvas: canvasRef.value,
    antialias: false,
    alpha: true,
    powerPreference: 'high-performance',
    stencil: false,
    depth: true,
  })
  renderer.setSize(window.innerWidth, window.innerHeight)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1

  const particleSystemConfig: ParticleSystem = {
    id: 'particles',
    count: currentConfig.value.particleCount,
    position: new THREE.Vector3(0, 0, -10),
    spread: new THREE.Vector3(20, 15, 10),
    color: THREE_CONSTANTS.COLORS.ACCENT,
    size: 0.05,
    animation: {
      type: 'float',
      speed: 0.001,
      turbulence: 0.5,
    },
  }
  particles = createParticleSystem(particleSystemConfig)
  scene.add(particles)

  if (props.interactive && currentConfig.value.enableMouseInteraction) {
    setupEventListeners()
  }

  startAnimation()
}

const animate = (currentTime: number) => {
  if (!isRunning) return

  animationId = requestAnimationFrame(animate)

  const elapsed = currentTime - lastFrameTime
  if (elapsed < currentConfig.value.frameInterval) {
    return
  }
  lastFrameTime = currentTime - (elapsed % currentConfig.value.frameInterval)

  performanceMonitor.tick()

  if (Math.floor(currentTime / 5000) > Math.floor((currentTime - elapsed) / 5000)) {
    autoAdjustPerformance()
  }

  if (isPaused) return

  targetMouse.x += (mouse.x - targetMouse.x) * 0.05
  targetMouse.y += (mouse.y - targetMouse.y) * 0.05

  if (particles && currentConfig.value.enableParticleAnimation && props.interactive) {
    const positions = particles.geometry.attributes.position as THREE.BufferAttribute
    const time = Date.now() * 0.001

    for (let i = 0; i < positions.count; i++) {
      const i3 = i * 3
      const x = positions.getX(i3)
      const y = positions.getY(i3)
      const z = positions.getZ(i3)

      if (currentConfig.value.enableMouseInteraction) {
        const mouseDistance = Math.sqrt(
          Math.pow(x - targetMouse.x * 10, 2) + Math.pow(y - targetMouse.y * 10, 2),
        )

        if (mouseDistance < 5) {
          const force = (1 - mouseDistance / 5) * 0.1
          positions.setX(i3, x + (x - targetMouse.x * 10) * force)
          positions.setY(i3, y + (y - targetMouse.y * 10) * force)
        }
      }

      positions.setZ(i3, z + Math.sin(time + i * 0.1) * 0.02)
    }

    positions.needsUpdate = true
  }

  if (props.interactive && currentConfig.value.enableMouseInteraction) {
    camera.position.x = sceneConfig.camera.position.x + targetMouse.x * 2
    camera.position.y = sceneConfig.camera.position.y - targetMouse.y * 2
    camera.lookAt(sceneConfig.camera.target)
  }

  renderer.render(scene, camera)
}

const startAnimation = () => {
  if (isRunning) return
  isRunning = true
  isPaused = false
  lastFrameTime = performance.now()
  performanceMonitor.reset()
  animate(lastFrameTime)
}

const stopAnimation = () => {
  isRunning = false
  if (animationId !== null) {
    cancelAnimationFrame(animationId)
    animationId = null
  }
}

const pauseAnimation = () => {
  isPaused = true
}

const resumeAnimation = () => {
  isPaused = false
  lastFrameTime = performance.now()
}

const setupEventListeners = () => {
  const handleMouseMove = (event: MouseEvent) => {
    mouse.x = (event.clientX / window.innerWidth) * 2 - 1
    mouse.y = -(event.clientY / window.innerHeight) * 2 + 1
  }

  const onWindowResizeInternal = () => {
    if (camera && renderer) {
      resizeRenderer(camera, renderer)
    }
  }

  const handleVisibilityChange = () => {
    if (document.hidden) {
      pauseAnimation()
    } else {
      resumeAnimation()
    }
  }

  window.addEventListener('mousemove', handleMouseMove)
  window.addEventListener('resize', onWindowResizeInternal)
  document.addEventListener('visibilitychange', handleVisibilityChange)

  return () => {
    window.removeEventListener('mousemove', handleMouseMove)
    window.removeEventListener('resize', onWindowResizeInternal)
    document.removeEventListener('visibilitychange', handleVisibilityChange)
  }
}

const onResize = () => {
  if (camera && renderer) {
    resizeRenderer(camera, renderer)
  }
}

const cleanup = () => {
  stopAnimation()

  if (renderer) {
    renderer.dispose()
    renderer.forceContextLoss()
  }

  if (particles) {
    particles.geometry.dispose()
    if (Array.isArray(particles.material)) {
      particles.material.forEach((material) => material.dispose())
    } else {
      particles.material.dispose()
    }
    particles = null
  }
}

onMounted(() => {
  if (props.enabled && settingsStore.threeDEnabled) {
    initScene()
    window.addEventListener('resize', onResize)
  }
})

onUnmounted(() => {
  cleanup()
  window.removeEventListener('resize', onResize)
})

const { threeDEnabled } = toRefs(settingsStore)
watch(threeDEnabled, (enabled) => {
  if (enabled && props.enabled) {
    initScene()
    window.addEventListener('resize', onResize)
  } else {
    cleanup()
    window.removeEventListener('resize', onResize)
  }
})

watch(
  () => props.enabled,
  (enabled) => {
    if (enabled && settingsStore.threeDEnabled) {
      initScene()
      window.addEventListener('resize', onResize)
    } else {
      cleanup()
      window.removeEventListener('resize', onResize)
    }
  },
)
</script>

<template>
  <canvas
    v-if="enabled && settingsStore.threeDEnabled"
    ref="canvasRef"
    class="fixed inset-0 w-full h-full pointer-events-none"
    :style="{ opacity: settingsStore.animationsEnabled ? 1 : 0.3 }"
  />
  <div
    v-if="isDev"
    class="fixed top-4 right-4 bg-black/50 text-white px-2 py-1 rounded text-xs z-50 font-mono"
  >
    <div>FPS: {{ performanceMonitor.getFps() }}</div>
    <div>模式: {{ performanceMode }}</div>
    <div>粒子: {{ currentConfig.particleCount }}</div>
  </div>
</template>

<style scoped>
canvas {
  z-index: 0;
}

@media (prefers-reduced-motion: reduce) {
  canvas {
    opacity: 0.1 !important;
  }
}
</style>
