import * as THREE from 'three'

// Three.js Scene Configuration
export interface SceneConfig {
  background: number | string | THREE.Color
  fog?: {
    color: number | string | THREE.Color
    near: number
    far: number
  }
  camera: {
    type: 'perspective' | 'orthographic'
    position: THREE.Vector3
    target: THREE.Vector3
    fov?: number
    near?: number
    far?: number
  }
  lighting: {
    ambient: {
      color: number | string | THREE.Color
      intensity: number
    }
    directional: {
      color: number | string | THREE.Color
      intensity: number
      position: THREE.Vector3
      castShadow?: boolean
    }[]
    point?: {
      color: number | string | THREE.Color
      intensity: number
      position: THREE.Vector3
      distance?: number
      decay?: number
    }[]
  }
}

// Geometric Shape Types
export interface GeometricShape {
  id: string
  type:
    | 'cube'
    | 'sphere'
    | 'torus'
    | 'cone'
    | 'cylinder'
    | 'tetrahedron'
    | 'octahedron'
    | 'dodecahedron'
  position: THREE.Vector3
  rotation: THREE.Euler
  scale: THREE.Vector3
  material: {
    color: number | string | THREE.Color
    metalness?: number
    roughness?: number
    emissive?: number | string | THREE.Color
    emissiveIntensity?: number
    wireframe?: boolean
    transparent?: boolean
    opacity?: number
  }
  animation?: {
    type: 'rotation' | 'float' | 'pulse' | 'orbit'
    speed: number
    amplitude?: number
    axis?: THREE.Vector3
    minScale?: number
    maxScale?: number
  }
}

// Particle System Types
export interface ParticleSystem {
  id: string
  count: number
  position: THREE.Vector3
  spread: THREE.Vector3
  color: number | string | THREE.Color
  size: number
  animation: {
    type: 'float' | 'swarm' | 'explosion' | 'vortex'
    speed: number
    turbulence?: number
  }
}

// Animation Types
export interface ThreeAnimation {
  id: string
  type: 'rotation' | 'position' | 'scale' | 'morph' | 'shader'
  target: string // shape ID
  duration: number
  easing: 'linear' | 'easeIn' | 'easeOut' | 'easeInOut' | 'bounce' | 'elastic'
  parameters: Record<string, any>
  loop?: boolean
  yoyo?: boolean
}

// Interaction Types
export interface RaycastTarget {
  object: THREE.Object3D
  userData: {
    type: 'clickable' | 'hoverable' | 'draggable'
    data?: any
  }
}

export interface InteractionEvent {
  type: 'click' | 'hover' | 'drag'
  object: THREE.Object3D
  point: THREE.Vector3
  normal: THREE.Vector3
  userData: any
}

// Shader Types
export interface ShaderMaterial {
  uniforms: {
    [key: string]: {
      value: any
      type?: 'float' | 'vec2' | 'vec3' | 'vec4' | 'sampler2D'
    }
  }
  vertexShader: string
  fragmentShader: string
  transparent?: boolean
  wireframe?: boolean
}

// Post-processing Effects
export interface PostProcessingEffect {
  type: 'bloom' | 'glitch' | 'film' | 'pixelate' | 'blur' | 'vignette'
  enabled: boolean
  parameters: Record<string, any>
}

// Performance Types
export interface PerformanceMetrics {
  fps: number
  memoryUsage: number
  drawCalls: number
  triangles: number
  geometries: number
  textures: number
}

// Scene State
export interface SceneState {
  shapes: GeometricShape[]
  particles: ParticleSystem[]
  animations: ThreeAnimation[]
  effects: PostProcessingEffect[]
  performance: PerformanceMetrics
  isLoading: boolean
  error?: string
}

// Event Types
export interface ThreeSceneEvent {
  type: 'shapeAdded' | 'shapeRemoved' | 'animationStarted' | 'animationEnded' | 'interaction'
  data: any
  timestamp: Date
}
