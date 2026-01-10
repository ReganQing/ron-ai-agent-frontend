<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useGsapAnimations } from '@/composables/useGsapAnimations'

interface Props {
  variant?: 'particles' | 'gradient' | 'waves' | 'circuit'
  intensity?: 'subtle' | 'normal' | 'strong'
  interactive?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  variant: 'particles',
  intensity: 'normal',
  interactive: true
})

const containerRef = ref<HTMLElement>()
const { fadeIn, parallax } = useGsapAnimations()

// Animation elements
const particles = ref<HTMLElement[]>([])
const gradientRef = ref<HTMLElement>()
const waves = ref<HTMLElement[]>([])
const circuits = ref<HTMLElement[]>([])

// Create animation elements
const createAnimationElements = () => {
  const container = containerRef.value
  if (!container) return

  // Clear existing elements
  particles.value.forEach(el => el.remove())
  waves.value.forEach(el => el.remove())
  circuits.value.forEach(el => el.remove())

  switch (props.variant) {
    case 'particles':
      createParticles(container)
      break
    case 'gradient':
      createGradient(container)
      break
    case 'waves':
      createWaves(container)
      break
    case 'circuit':
      createCircuits(container)
      break
  }
}

const createParticles = (container: HTMLElement) => {
  const particleCount = props.intensity === 'subtle' ? 20 : props.intensity === 'strong' ? 50 : 35

  for (let i = 0; i < particleCount; i++) {
    const particle = document.createElement('div')
    particle.className = 'absolute rounded-full bg-primary-500/20'

    const size = Math.random() * 4 + 1
    particle.style.width = `${size}px`
    particle.style.height = `${size}px`
    particle.style.left = `${Math.random() * 100}%`
    particle.style.top = `${Math.random() * 100}%`

    container.appendChild(particle)
    particles.value.push(particle)

    // Animate particle
    animateParticle(particle, i)
  }
}

const animateParticle = (particle: HTMLElement, index: number) => {
  const duration = 10 + Math.random() * 20
  const delay = Math.random() * 2

  // Float animation
  gsap.to(particle, {
    y: `-=${Math.random() * 100 + 50}`,
    duration,
    delay,
    repeat: -1,
    yoyo: true,
    ease: 'sine.inOut'
  })

  // Scale animation
  gsap.to(particle, {
    scale: Math.random() * 0.5 + 0.5,
    duration: 3 + Math.random() * 4,
    delay,
    repeat: -1,
    yoyo: true,
    ease: 'sine.inOut'
  })

  // Opacity animation
  gsap.to(particle, {
    opacity: Math.random() * 0.3 + 0.1,
    duration: 2 + Math.random() * 3,
    delay,
    repeat: -1,
    yoyo: true,
    ease: 'sine.inOut'
  })

  // Rotation if interactive
  if (props.interactive) {
    particle.addEventListener('mouseenter', () => {
      gsap.to(particle, {
        scale: 1.5,
        duration: 0.3,
        ease: 'back.out(1.7)'
      })
    })

    particle.addEventListener('mouseleave', () => {
      gsap.to(particle, {
        scale: 1,
        duration: 0.3,
        ease: 'back.out(1.7)'
      })
    })
  }
}

const createGradient = (container: HTMLElement) => {
  const gradient = document.createElement('div')
  gradient.className = 'absolute inset-0 bg-gradient-to-br opacity-20'
  gradient.style.background = 'linear-gradient(45deg, rgba(59, 130, 246, 0.2), rgba(168, 85, 247, 0.2), rgba(236, 72, 153, 0.2))'

  container.appendChild(gradient)
  gradientRef.value = gradient

  // Animate gradient
  gsap.to(gradient, {
    background: 'linear-gradient(45deg, rgba(236, 72, 153, 0.2), rgba(59, 130, 246, 0.2), rgba(168, 85, 247, 0.2))',
    duration: 8,
    repeat: -1,
    ease: 'none'
  })
}

const createWaves = (container: HTMLElement) => {
  const waveCount = props.intensity === 'subtle' ? 2 : props.intensity === 'strong' ? 5 : 3

  for (let i = 0; i < waveCount; i++) {
    const wave = document.createElement('div')
    wave.className = 'absolute bottom-0 left-0 w-full h-32 bg-primary-500/10 rounded-t-full'
    wave.style.transformOrigin = 'bottom center'

    container.appendChild(wave)
    waves.value.push(wave)

    // Animate wave
    gsap.to(wave, {
      scaleX: 1.1,
      duration: 2 + i * 0.5,
      repeat: -1,
      yoyo: true,
      ease: 'sine.inOut'
    })

    gsap.to(wave, {
      opacity: Math.random() * 0.3,
      duration: 3 + i * 0.5,
      repeat: -1,
      yoyo: true,
      ease: 'sine.inOut'
    })
  }
}

const createCircuits = (container: HTMLElement) => {
  const circuitCount = props.intensity === 'subtle' ? 5 : props.intensity === 'strong' ? 15 : 10

  for (let i = 0; i < circuitCount; i++) {
    const circuit = document.createElement('div')
    circuit.className = 'absolute border border-primary-500/20 rounded-full'

    const size = Math.random() * 80 + 20
    const isHorizontal = Math.random() > 0.5

    circuit.style.width = isHorizontal ? `${size}px` : '2px'
    circuit.style.height = isHorizontal ? '2px' : `${size}px`
    circuit.style.left = `${Math.random() * 80 + 10}%`
    circuit.style.top = `${Math.random() * 80 + 10}%`

    container.appendChild(circuit)
    circuits.value.push(circuit)

    // Animate circuit
    gsap.fromTo(circuit, {
      opacity: 0,
      scale: 0,
      rotation: Math.random() * 360,
      duration: 1 + Math.random() * 2,
      ease: 'back.out(1.7)'
    }, {
      opacity: Math.random() * 0.3 + 0.1,
      scale: 1,
      rotation: '+=360',
      duration: 10 + Math.random() * 20,
      repeat: -1,
      ease: 'none'
    })
  }
}

// Mouse interaction
const handleMouseMove = (event: MouseEvent) => {
  if (!props.interactive || particles.value.length === 0) return

  const rect = containerRef.value?.getBoundingClientRect()
  if (!rect) return

  const mouseX = ((event.clientX - rect.left) / rect.width) * 2 - 1
  const mouseY = ((event.clientY - rect.top) / rect.height) * 2 - 1

  particles.value.forEach((particle, index) => {
    const delay = index * 0.01
    gsap.to(particle, {
      x: mouseX * 20,
      y: mouseY * 20,
      duration: 1,
      delay,
      ease: 'power2.out'
    })
  })
}

const handleMouseLeave = () => {
  if (!props.interactive || particles.value.length === 0) return

  particles.value.forEach((particle) => {
    gsap.to(particle, {
      x: 0,
      y: 0,
      duration: 1,
      ease: 'power2.out'
    })
  })
}

// Lifecycle
onMounted(() => {
  // Delay creation to allow DOM to settle
  setTimeout(() => {
    createAnimationElements()
    if (containerRef.value) {
      fadeIn(containerRef.value, { duration: 1 })
    }
  }, 100)

  if (props.interactive) {
    containerRef.value?.addEventListener('mousemove', handleMouseMove)
    containerRef.value?.addEventListener('mouseleave', handleMouseLeave)
  }
})

onUnmounted(() => {
  if (containerRef.value) {
    containerRef.value.removeEventListener('mousemove', handleMouseMove)
    containerRef.value.removeEventListener('mouseleave', handleMouseLeave)
  }
})
</script>

<template>
  <div
    ref="containerRef"
    class="animated-background fixed inset-0 pointer-events-none overflow-hidden z-0"
    :class="{
      'opacity-30': props.intensity === 'subtle',
      'opacity-50': props.intensity === 'normal',
      'opacity-70': props.intensity === 'strong',
      'pointer-events-auto': props.interactive
    }"
  >
    <!-- Animated elements will be dynamically created here -->
  </div>
</template>

<style scoped>
.animated-background {
  /* Ensure it stays behind other content */
  z-index: 0;
}

/* Particle styles */
.rounded-full {
  border-radius: 50%;
}

/* Wave styles */
.rounded-t-full {
  border-top-left-radius: 50%;
  border-top-right-radius: 50%;
}

/* Circuit styles */
.border {
  border-width: 2px;
}

/* Performance optimizations */
.opacity-30 {
  will-change: transform, opacity;
}

.opacity-50 {
  will-change: transform, opacity;
}

.opacity-70 {
  will-change: transform, opacity;
}

/* Disable animations when reduced motion is preferred */
@media (prefers-reduced-motion: reduce) {
  .animated-background * {
    animation: none !important;
    transition: none !important;
  }
}

/* High contrast mode */
@media (prefers-contrast: high) {
  .bg-primary-500\/20 {
    background-color: rgba(59, 130, 246, 0.4) !important;
  }

  .border-primary-500\/20 {
    border-color: rgba(59, 130, 246, 0.4) !important;
  }
}
</style>