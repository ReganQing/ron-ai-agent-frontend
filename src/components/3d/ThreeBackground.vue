<script setup lang="ts">
import { onMounted, onUnmounted, ref, computed, toRefs, watch } from 'vue'
import * as THREE from 'three'
import { useSettingsStore, useUIStore } from '@/stores'
import { createDefaultSceneConfig, createGeometricShape, createParticleSystem, setupLighting, handleResize as resizeRenderer } from '@/utils/three-helpers'
import { THREE_CONSTANTS } from '@/utils/constants'
import type { SceneConfig, GeometricShape, ParticleSystem } from '@/types'

const props = withDefaults(defineProps<{
  enabled?: boolean
  interactive?: boolean
  particleCount?: number
  shapeCount?: number
}>(), {
  enabled: true,
  interactive: true,
  particleCount: 100,
  shapeCount: 5
})

const canvasRef = ref<HTMLCanvasElement>()
const settingsStore = useSettingsStore()
const uiStore = useUIStore()

// Three.js objects
let scene: THREE.Scene
let camera: THREE.PerspectiveCamera
let renderer: THREE.WebGLRenderer
let animationId: number
let shapes: THREE.Mesh[] = []
let particles: THREE.Points | null = null
let mouse = { x: 0, y: 0 }
let targetMouse = { x: 0, y: 0 }

// Scene configuration
const sceneConfig = computed<SceneConfig>(() => createDefaultSceneConfig())

// Shape definitions for the scene
const shapeDefinitions = computed<GeometricShape[]>(() => [
  {
    id: 'shape-1',
    type: 'cube',
    position: new THREE.Vector3(-4, 2, -5),
    rotation: new THREE.Euler(0, 0, 0),
    scale: new THREE.Vector3(1, 1, 1),
    material: {
      color: THREE_CONSTANTS.COLORS.PRIMARY,
      metalness: 0.4,
      roughness: 0.2,
      emissive: THREE_CONSTANTS.COLORS.PRIMARY,
      emissiveIntensity: 0.1,
      wireframe: false
    },
    animation: {
      type: 'rotation',
      speed: 0.01,
      axis: new THREE.Vector3(1, 1, 0)
    }
  },
  {
    id: 'shape-2',
    type: 'sphere',
    position: new THREE.Vector3(3, -1, -8),
    rotation: new THREE.Euler(0, 0, 0),
    scale: new THREE.Vector3(0.8, 0.8, 0.8),
    material: {
      color: THREE_CONSTANTS.COLORS.ACCENT,
      metalness: 0.6,
      roughness: 0.1,
      emissive: THREE_CONSTANTS.COLORS.ACCENT,
      emissiveIntensity: 0.2,
      wireframe: false
    },
    animation: {
      type: 'float',
      speed: 0.002,
      amplitude: 0.5
    }
  },
  {
    id: 'shape-3',
    type: 'torus',
    position: new THREE.Vector3(0, 3, -6),
    rotation: new THREE.Euler(Math.PI / 4, 0, 0),
    scale: new THREE.Vector3(1.2, 1.2, 1.2),
    material: {
      color: THREE_CONSTANTS.COLORS.SECONDARY,
      metalness: 0.3,
      roughness: 0.4,
      emissive: THREE_CONSTANTS.COLORS.SECONDARY,
      emissiveIntensity: 0.05,
      wireframe: false
    },
    animation: {
      type: 'rotation',
      speed: 0.015,
      axis: new THREE.Vector3(0, 1, 0)
    }
  },
  {
    id: 'shape-4',
    type: 'octahedron',
    position: new THREE.Vector3(-2, -2, -4),
    rotation: new THREE.Euler(0, 0, 0),
    scale: new THREE.Vector3(0.6, 0.6, 0.6),
    material: {
      color: THREE_CONSTANTS.COLORS.NEON_PINK,
      metalness: 0.8,
      roughness: 0.1,
      emissive: THREE_CONSTANTS.COLORS.NEON_PINK,
      emissiveIntensity: 0.3,
      wireframe: false
    },
    animation: {
      type: 'pulse',
      speed: 0.003,
      minScale: 0.8,
      maxScale: 1.2
    }
  },
  {
    id: 'shape-5',
    type: 'tetrahedron',
    position: new THREE.Vector3(4, -3, -7),
    rotation: new THREE.Euler(Math.PI / 6, Math.PI / 4, 0),
    scale: new THREE.Vector3(1, 1, 1),
    material: {
      color: THREE_CONSTANTS.COLORS.NEON_GREEN,
      metalness: 0.5,
      roughness: 0.2,
      emissive: THREE_CONSTANTS.COLORS.NEON_GREEN,
      emissiveIntensity: 0.15,
      wireframe: false
    },
    animation: {
      type: 'rotation',
      speed: 0.02,
      axis: new THREE.Vector3(1, 0.5, 0.3)
    }
  }
])

// Initialize Three.js scene
const initScene = () => {
  if (!canvasRef.value || !props.enabled) return

  // Create scene
  scene = new THREE.Scene()
  scene.fog = new THREE.Fog(sceneConfig.value.background as number, 10, 50)

  // Create camera
  const aspect = window.innerWidth / window.innerHeight
  camera = new THREE.PerspectiveCamera(
    sceneConfig.value.camera.fov,
    aspect,
    sceneConfig.value.camera.near,
    sceneConfig.value.camera.far
  )
  camera.position.copy(sceneConfig.value.camera.position)
  camera.lookAt(sceneConfig.value.camera.target)

  // Create renderer
  renderer = new THREE.WebGLRenderer({
    canvas: canvasRef.value,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance'
  })
  renderer.setSize(window.innerWidth, window.innerHeight)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1

  // Setup lighting
  setupLighting(scene, sceneConfig.value.lighting)

  // Create geometric shapes
  shapes = shapeDefinitions.value.map(shapeDef => {
    const mesh = createGeometricShape(shapeDef)
    scene.add(mesh)
    return mesh
  })

  // Create particle system
  const particleSystemConfig: ParticleSystem = {
    id: 'particles',
    count: props.particleCount,
    position: new THREE.Vector3(0, 0, -10),
    spread: new THREE.Vector3(20, 15, 10),
    color: THREE_CONSTANTS.COLORS.ACCENT,
    size: 0.05,
    animation: {
      type: 'float',
      speed: 0.001,
      turbulence: 0.5
    }
  }
  particles = createParticleSystem(particleSystemConfig)
  scene.add(particles)

  // Setup event listeners
  if (props.interactive) {
    setupEventListeners()
  }

  // Start animation
  animate()
}

// Animation loop
const animate = () => {
  if (!props.enabled) return

  animationId = requestAnimationFrame(animate)

  // Smooth mouse following
  targetMouse.x += (mouse.x - targetMouse.x) * 0.05
  targetMouse.y += (mouse.y - targetMouse.y) * 0.05

  // Animate shapes
  shapes.forEach((shape, index) => {
    const shapeDef = shapeDefinitions.value[index]
    if (!shapeDef?.animation) return

    switch (shapeDef.animation.type) {
      case 'rotation':
        if (shapeDef.animation.axis) {
          shape.rotateOnAxis(shapeDef.animation.axis, shapeDef.animation.speed)
        }
        break

      case 'float':
        shape.position.y += Math.sin(Date.now() * shapeDef.animation.speed!) * 0.01 * (shapeDef.animation.amplitude || 1)
        break

      case 'pulse':
        const scale = 0.9 + Math.sin(Date.now() * shapeDef.animation.speed!) * 0.2
        shape.scale.setScalar(scale)
        break
    }

    // Add mouse interaction
    if (props.interactive) {
      const distance = shape.position.distanceTo(new THREE.Vector3(targetMouse.x * 10, targetMouse.y * 10, shape.position.z))
      const maxDistance = 15
      if (distance < maxDistance) {
        const force = (1 - distance / maxDistance) * 0.1
        shape.position.x += (shape.position.x - targetMouse.x * 10) * force
        shape.position.y += (shape.position.y - targetMouse.y * 10) * force
      }
    }
  })

  // Animate particles
  if (particles && props.interactive) {
    const positions = particles.geometry.attributes.position as THREE.BufferAttribute
    const time = Date.now() * 0.001

    for (let i = 0; i < positions.count; i++) {
      const i3 = i * 3
      const x = positions.getX(i3)
      const y = positions.getY(i3)
      const z = positions.getZ(i3)

      // Mouse influence
      const mouseDistance = Math.sqrt(
        Math.pow(x - targetMouse.x * 10, 2) +
        Math.pow(y - targetMouse.y * 10, 2)
      )

      if (mouseDistance < 5) {
        const force = (1 - mouseDistance / 5) * 0.1
        positions.setX(i3, x + (x - targetMouse.x * 10) * force)
        positions.setY(i3, y + (y - targetMouse.y * 10) * force)
      }

      // Floating animation
      positions.setZ(i3, z + Math.sin(time + i * 0.1) * 0.02)
    }

    positions.needsUpdate = true
  }

  // Camera parallax
  if (props.interactive) {
    camera.position.x = sceneConfig.value.camera.position.x + targetMouse.x * 2
    camera.position.y = sceneConfig.value.camera.position.y - targetMouse.y * 2
    camera.lookAt(sceneConfig.value.camera.target)
  }

  renderer.render(scene, camera)
}

// Setup event listeners
const setupEventListeners = () => {
  const handleMouseMove = (event: MouseEvent) => {
    mouse.x = (event.clientX / window.innerWidth) * 2 - 1
    mouse.y = -(event.clientY / window.innerHeight) * 2 + 1
  }

  const onWindowResizeInternal = () => {
    resizeRenderer(camera, renderer)
  }

  const handleVisibilityChange = () => {
    if (document.hidden) {
      // Pause animation when tab is not visible
      cancelAnimationFrame(animationId)
    } else {
      // Resume animation
      animate()
    }
  }

  window.addEventListener('mousemove', handleMouseMove)
  window.addEventListener('resize', onWindowResizeInternal)
  document.addEventListener('visibilitychange', handleVisibilityChange)

  // Store cleanup function
  return () => {
    window.removeEventListener('mousemove', handleMouseMove)
    window.removeEventListener('resize', onWindowResizeInternal)
    document.removeEventListener('visibilitychange', handleVisibilityChange)
  }
}

// Handle resize
const onResize = () => {
  if (camera && renderer) {
    resizeRenderer(camera, renderer)
  }
}

// Cleanup
const cleanup = () => {
  if (animationId) {
    cancelAnimationFrame(animationId)
  }

  if (renderer) {
    renderer.dispose()
  }

  // Dispose geometries and materials
  shapes.forEach(shape => {
    shape.geometry.dispose()
    if (Array.isArray(shape.material)) {
      shape.material.forEach(material => material.dispose())
    } else {
      shape.material.dispose()
    }
  })

  if (particles) {
    particles.geometry.dispose()
    if (Array.isArray(particles.material)) {
      particles.material.forEach(material => material.dispose())
    } else {
      particles.material.dispose()
    }
  }
}

// Lifecycle hooks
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

// Watch for settings changes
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
</script>

<template>
  <canvas
    v-if="enabled && settingsStore.threeDEnabled"
    ref="canvasRef"
    class="fixed inset-0 w-full h-full pointer-events-none"
    :style="{ opacity: settingsStore.animationsEnabled ? 1 : 0.3 }"
  />
</template>

<style scoped>
canvas {
  z-index: 0;
}

/* Disable animations when reduced motion is preferred */
@media (prefers-reduced-motion: reduce) {
  canvas {
    opacity: 0.1 !important;
  }
}
</style>