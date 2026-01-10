import * as THREE from 'three'
import type { GeometricShape, ParticleSystem, SceneConfig } from '@/types'

// Scene Creation Utilities
export const createDefaultSceneConfig = (): SceneConfig => ({
  background: 0x0a0a0a,
  camera: {
    type: 'perspective',
    position: new THREE.Vector3(0, 0, 10),
    target: new THREE.Vector3(0, 0, 0),
    fov: 75,
    near: 0.1,
    far: 1000
  },
  lighting: {
    ambient: {
      color: 0x404040,
      intensity: 0.4
    },
    directional: [
      {
        color: 0xffffff,
        intensity: 0.6,
        position: new THREE.Vector3(5, 5, 5),
        castShadow: true
      }
    ]
  }
})

// Geometry Creation Utilities
export const createGeometry = (type: GeometricShape['type']): THREE.BufferGeometry => {
  switch (type) {
    case 'cube':
      return new THREE.BoxGeometry(1, 1, 1)
    case 'sphere':
      return new THREE.SphereGeometry(0.5, 32, 16)
    case 'torus':
      return new THREE.TorusGeometry(0.5, 0.2, 16, 100)
    case 'cone':
      return new THREE.ConeGeometry(0.5, 1, 32)
    case 'cylinder':
      return new THREE.CylinderGeometry(0.5, 0.5, 1, 32)
    case 'tetrahedron':
      return new THREE.TetrahedronGeometry(0.7, 0)
    case 'octahedron':
      return new THREE.OctahedronGeometry(0.7, 0)
    case 'dodecahedron':
      return new THREE.DodecahedronGeometry(0.7, 0)
    default:
      return new THREE.BoxGeometry(1, 1, 1)
  }
}

export const createMaterial = (config: GeometricShape['material']): THREE.Material => {
  const materialConfig = {
    color: config.color,
    metalness: config.metalness ?? 0.3,
    roughness: config.roughness ?? 0.4,
    emissive: config.emissive ?? 0x000000,
    emissiveIntensity: config.emissiveIntensity ?? 0,
    wireframe: config.wireframe ?? false,
    transparent: config.transparent ?? false,
    opacity: config.opacity ?? 1
  }

  return new THREE.MeshStandardMaterial(materialConfig)
}

// Shape Creation Utilities
export const createGeometricShape = (config: GeometricShape): THREE.Mesh => {
  const geometry = createGeometry(config.type)
  const material = createMaterial(config.material)
  const mesh = new THREE.Mesh(geometry, material)

  mesh.position.copy(config.position)
  mesh.rotation.copy(config.rotation)
  mesh.scale.copy(config.scale)
  mesh.userData = { id: config.id, animation: config.animation }

  return mesh
}

// Particle System Creation
export const createParticleSystem = (config: ParticleSystem): THREE.Points => {
  const geometry = new THREE.BufferGeometry()
  const positions = new Float32Array(config.count * 3)
  const colors = new Float32Array(config.count * 3)

  const color = new THREE.Color(config.color)

  for (let i = 0; i < config.count; i++) {
    const i3 = i * 3

    // Position
    positions[i3] = (Math.random() - 0.5) * config.spread.x + config.position.x
    positions[i3 + 1] = (Math.random() - 0.5) * config.spread.y + config.position.y
    positions[i3 + 2] = (Math.random() - 0.5) * config.spread.z + config.position.z

    // Color
    colors[i3] = color.r
    colors[i3 + 1] = color.g
    colors[i3 + 2] = color.b
  }

  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))

  const material = new THREE.PointsMaterial({
    size: config.size,
    vertexColors: true,
    transparent: true,
    opacity: 0.8,
    blending: THREE.AdditiveBlending
  })

  const particles = new THREE.Points(geometry, material)
  particles.userData = { id: config.id, animation: config.animation }

  return particles
}

// Animation Utilities
export const animateRotation = (
  object: THREE.Object3D,
  speed: number = 0.01,
  axis?: THREE.Vector3
): void => {
  const rotationAxis = axis || new THREE.Vector3(0, 1, 0)
  object.rotateOnAxis(rotationAxis, speed)
}

export const animateFloat = (
  object: THREE.Object3D,
  time: number,
  amplitude: number = 1,
  speed: number = 0.001
): void => {
  object.position.y += Math.sin(time * speed) * amplitude * 0.01
}

export const animatePulse = (
  object: THREE.Object3D,
  time: number,
  minScale: number = 0.8,
  maxScale: number = 1.2,
  speed: number = 0.001
): void => {
  const scale = minScale + (Math.sin(time * speed) + 1) * 0.5 * (maxScale - minScale)
  object.scale.setScalar(scale)
}

// Lighting Utilities
export const setupLighting = (scene: THREE.Scene, config: SceneConfig['lighting']): void => {
  // Ambient light
  const ambientLight = new THREE.AmbientLight(
    config.ambient.color,
    config.ambient.intensity
  )
  scene.add(ambientLight)

  // Directional lights
  config.directional.forEach((lightConfig, index) => {
    const directionalLight = new THREE.DirectionalLight(
      lightConfig.color,
      lightConfig.intensity
    )
    directionalLight.position.copy(lightConfig.position)

    if (lightConfig.castShadow) {
      directionalLight.castShadow = true
      directionalLight.shadow.mapSize.width = 2048
      directionalLight.shadow.mapSize.height = 2048
      directionalLight.shadow.camera.near = 0.5
      directionalLight.shadow.camera.far = 50
    }

    scene.add(directionalLight)
  })

  // Point lights
  config.point?.forEach((lightConfig, index) => {
    const pointLight = new THREE.PointLight(
      lightConfig.color,
      lightConfig.intensity,
      lightConfig.distance,
      lightConfig.decay
    )
    pointLight.position.copy(lightConfig.position)
    scene.add(pointLight)
  })
}

// Interaction Utilities
export const setupRaycasting = (
  camera: THREE.Camera,
  scene: THREE.Scene
): { raycaster: THREE.Raycaster; mouse: THREE.Vector2 } => {
  const raycaster = new THREE.Raycaster()
  const mouse = new THREE.Vector2()

  const updateMouse = (event: MouseEvent): void => {
    const rect = (event.target as HTMLElement).getBoundingClientRect()
    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
    mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1
  }

  raycaster.setFromCamera(mouse, camera)

  return { raycaster, mouse: new THREE.Vector2() }
}

export const getIntersectedObjects = (
  raycaster: THREE.Raycaster,
  scene: THREE.Scene,
  recursive: boolean = true
): THREE.Intersection[] => {
  const intersectable: THREE.Object3D[] = []

  scene.traverse((child) => {
    if (child.userData.interactive) {
      intersectable.push(child)
    }
  })

  return raycaster.intersectObjects(intersectable, recursive)
}

// Performance Utilities
export const optimizePerformance = (renderer: THREE.WebGLRenderer): void => {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
}

export const createPerformanceMonitor = (): {
  update: () => { fps: number; memoryUsage: number }
} => {
  let lastTime = performance.now()
  let frames = 0
  let fps = 0

  return {
    update: () => {
      frames++
      const currentTime = performance.now()

      if (currentTime >= lastTime + 1000) {
        fps = Math.round((frames * 1000) / (currentTime - lastTime))
        frames = 0
        lastTime = currentTime
      }

      const memoryUsage = (performance as any).memory
        ? Math.round((performance as any).memory.usedJSHeapSize / 1048576)
        : 0

      return { fps, memoryUsage }
    }
  }
}

// Color Utilities
export const createGradientTexture = (
  color1: number,
  color2: number,
  direction: 'horizontal' | 'vertical' = 'vertical'
): THREE.Texture => {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256

  const context = canvas.getContext('2d')!
  const gradient = direction === 'horizontal'
    ? context.createLinearGradient(0, 0, 256, 0)
    : context.createLinearGradient(0, 0, 0, 256)

  gradient.addColorStop(0, `#${color1.toString(16).padStart(6, '0')}`)
  gradient.addColorStop(1, `#${color2.toString(16).padStart(6, '0')}`)

  context.fillStyle = gradient
  context.fillRect(0, 0, 256, 256)

  const texture = new THREE.CanvasTexture(canvas)
  texture.needsUpdate = true

  return texture
}

// Resizing Utilities
export const handleResize = (
  camera: THREE.PerspectiveCamera,
  renderer: THREE.WebGLRenderer,
  container?: HTMLElement
): void => {
  const width = container?.clientWidth || window.innerWidth
  const height = container?.clientHeight || window.innerHeight

  camera.aspect = width / height
  camera.updateProjectionMatrix()
  renderer.setSize(width, height)
}