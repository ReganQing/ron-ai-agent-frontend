import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { TextPlugin } from 'gsap/TextPlugin'

// Register GSAP plugins
if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger)
  gsap.registerPlugin(TextPlugin)
}

export interface AnimationOptions {
  duration?: number
  delay?: number
  ease?: string
  stagger?: number
  from?: string | object
  to?: string | object
  scale?: number
  scrub?: boolean | number
  pin?: boolean | string
  start?: string | number
  end?: string | number
  markers?: boolean
  toggleClass?: string
  onEnter?: () => void
  onLeave?: () => void
  onEnterBack?: () => void
  onLeaveBack?: () => void
  onUpdate?: (self: any) => void
  onScrub?: (self: any) => void
  onToggle?: (self: any) => void
  onComplete?: () => void
}

export interface UseGsapAnimationsReturn {
  // Basic animations
  fadeIn: (element: HTMLElement | HTMLElement[], options?: AnimationOptions) => gsap.core.Tween
  fadeOut: (element: HTMLElement | HTMLElement[], options?: AnimationOptions) => gsap.core.Tween
  slideIn: (element: HTMLElement | HTMLElement[], direction?: 'left' | 'right' | 'up' | 'down', options?: AnimationOptions) => gsap.core.Tween
  slideOut: (element: HTMLElement | HTMLElement[], direction?: 'left' | 'right' | 'up' | 'down', options?: AnimationOptions) => gsap.core.Tween
  scaleIn: (element: HTMLElement | HTMLElement[], options?: AnimationOptions) => gsap.core.Tween
  scaleOut: (element: HTMLElement | HTMLElement[], options?: AnimationOptions) => gsap.core.Tween

  // Text animations
  typewriter: (element: HTMLElement, text: string, options?: AnimationOptions) => gsap.core.Tween
  highlightText: (element: HTMLElement, options?: AnimationOptions) => gsap.core.Tween
  scrambleText: (element: HTMLElement, options?: AnimationOptions) => gsap.core.Timeline

  // Complex animations
  morphShape: (element: HTMLElement, fromShape: string, toShape: string, options?: AnimationOptions) => gsap.core.Tween
  drawPath: (element: SVGPathElement, options?: AnimationOptions) => gsap.core.Tween
  countUp: (element: HTMLElement, from: number, to: number, options?: AnimationOptions) => gsap.core.Tween

  // Scroll animations
  animateOnScroll: (element: HTMLElement, options?: AnimationOptions) => ScrollTrigger
  parallax: (element: HTMLElement, speed?: number, options?: AnimationOptions) => ScrollTrigger

  // Stagger animations
  staggerIn: (elements: HTMLElement[], options?: AnimationOptions) => gsap.core.Tween
  staggerOut: (elements: HTMLElement[], options?: AnimationOptions) => gsap.core.Tween

  // Utility methods
  killAnimation: (animation: gsap.core.Tween) => void
  killAllAnimations: () => void
  pauseAll: () => void
  resumeAll: () => void
  isAnimating: (element?: HTMLElement) => boolean

  // Timeline
  createTimeline: (options?: gsap.TimelineVars) => gsap.core.Timeline
}

export function useGsapAnimations(): UseGsapAnimationsReturn {
  const activeAnimations = ref<Set<gsap.core.Tween | gsap.core.Timeline>>(new Set())
  const activeScrollTriggers = ref<Set<ScrollTrigger>>(new Set())

  // Animation factory methods
  const fadeIn = (element: HTMLElement | HTMLElement[], options: AnimationOptions = {}) => {
    const elements = Array.isArray(element) ? element : [element]
    const animation = gsap.fromTo(
      elements,
      {
        opacity: 0,
        y: 20,
        duration: 0.6,
        ease: 'power2.out'
      },
      {
        opacity: 1,
        y: 0,
        duration: options.duration || 0.6,
        delay: options.delay || 0,
        ease: options.ease || 'power2.out',
        stagger: options.stagger || 0.1,
        onComplete: options.onEnter
      }
    )

    activeAnimations.value.add(animation)
    return animation
  }

  const fadeOut = (element: HTMLElement | HTMLElement[], options: AnimationOptions = {}) => {
    const elements = Array.isArray(element) ? element : [element]
    const animation = gsap.to(
      elements,
      {
        opacity: 0,
        y: -20,
        duration: options.duration || 0.4,
        ease: 'power2.in',
        stagger: options.stagger || 0.05,
        onComplete: options.onLeave
      }
    )

    activeAnimations.value.add(animation)
    return animation
  }

  const slideIn = (
    element: HTMLElement | HTMLElement[],
    direction: 'left' | 'right' | 'up' | 'down' = 'up',
    options: AnimationOptions = {}
  ) => {
    const elements = Array.isArray(element) ? element : [element]
    const fromVars: Record<string, any> = {
      opacity: 0
    }
    const toVars: Record<string, any> = {
      opacity: 1
    }

    switch (direction) {
      case 'up':
        fromVars.y = 30
        toVars.y = 0
        break
      case 'down':
        fromVars.y = -30
        toVars.y = 0
        break
      case 'left':
        fromVars.x = 30
        toVars.x = 0
        break
      case 'right':
        fromVars.x = -30
        toVars.x = 0
        break
    }

    const animation = gsap.fromTo(
      elements,
      {
        ...fromVars,
        duration: options.duration || 0.6,
        ease: options.ease || 'power2.out'
      },
      {
        ...toVars,
        duration: options.duration || 0.6,
        delay: options.delay || 0,
        ease: options.ease || 'power2.out',
        stagger: options.stagger || 0.1,
        onComplete: options.onEnter
      }
    )

    activeAnimations.value.add(animation)
    return animation
  }

  const slideOut = (
    element: HTMLElement | HTMLElement[],
    direction: 'left' | 'right' | 'up' | 'down' = 'up',
    options: AnimationOptions = {}
  ) => {
    const elements = Array.isArray(element) ? element : [element]
    const toVars: Record<string, any> = {
      opacity: 0
    }

    switch (direction) {
      case 'up':
        toVars.y = -30
        break
      case 'down':
        toVars.y = 30
        break
      case 'left':
        toVars.x = -30
        break
      case 'right':
        toVars.x = 30
        break
    }

    const animation = gsap.to(
      elements,
      {
        ...toVars,
        duration: options.duration || 0.4,
        ease: options.ease || 'power2.in',
        stagger: options.stagger || 0.05,
        onComplete: options.onLeave
      }
    )

    activeAnimations.value.add(animation)
    return animation
  }

  const scaleIn = (element: HTMLElement | HTMLElement[], options: AnimationOptions = {}) => {
    const elements = Array.isArray(element) ? element : [element]
    const animation = gsap.fromTo(
      elements,
      {
        scale: 0.8,
        opacity: 0,
        duration: options.duration || 0.5,
        ease: 'back.out(1.7)'
      },
      {
        scale: 1,
        opacity: 1,
        duration: options.duration || 0.5,
        delay: options.delay || 0,
        ease: options.ease || 'back.out(1.7)',
        stagger: options.stagger || 0.1,
        onComplete: options.onEnter
      }
    )

    activeAnimations.value.add(animation)
    return animation
  }

  const scaleOut = (element: HTMLElement | HTMLElement[], options: AnimationOptions = {}) => {
    const elements = Array.isArray(element) ? element : [element]
    const animation = gsap.to(
      elements,
      {
        scale: 0.8,
        opacity: 0,
        duration: options.duration || 0.3,
        ease: 'back.in(1.7)',
        stagger: options.stagger || 0.05,
        onComplete: options.onLeave
      }
    )

    activeAnimations.value.add(animation)
    return animation
  }

  // Text animations
  const typewriter = (element: HTMLElement, text: string, options: AnimationOptions = {}) => {
    const animation = gsap.fromTo(
      element,
      {
        text: '',
        duration: options.duration || 2
      },
      {
        text: text,
        duration: options.duration || 2,
        ease: 'none',
        delay: options.delay || 0,
        onComplete: options.onComplete
      }
    )

    activeAnimations.value.add(animation)
    return animation
  }

  const highlightText = (element: HTMLElement, options: AnimationOptions = {}) => {
    const animation = gsap.to(
      element,
      {
        backgroundPosition: '100%',
        duration: options.duration || 1,
        ease: options.ease || 'power2.inOut'
      }
    )

    activeAnimations.value.add(animation)
    return animation
  }

  const scrambleText = (element: HTMLElement, options: AnimationOptions = {}) => {
      const originalText = element.textContent || ''
      const chars = originalText.split('')
      const scrambled = chars.map(() => String.fromCharCode(33 + Math.floor(Math.random() * 94)))

      let tl = gsap.timeline()

      tl.set(element, { text: scrambled.join('') })
      tl.to(element, {
        text: originalText,
        duration: options.duration || 0.5,
        ease: 'power2.out',
        onUpdate: function() {
          // Custom scramble logic can be added here
        },
        onComplete: options.onComplete
      })

      activeAnimations.value.add(tl)
      return tl
    }

  // Complex animations
  const morphShape = (element: HTMLElement, fromShape: string, toShape: string, options: AnimationOptions = {}) => {
      const animation = gsap.to(
        element,
        {
          clipPath: toShape,
          duration: options.duration || 0.8,
          ease: options.ease || 'power2.inOut'
        }
      )

      activeAnimations.value.add(animation)
      return animation
    }

  const drawPath = (element: SVGPathElement, options: AnimationOptions = {}) => {
      const path = element
      const length = path.getTotalLength()

      gsap.set(path, {
        strokeDasharray: length,
        strokeDashoffset: length
      })

      const animation = gsap.to(path, {
        strokeDashoffset: 0,
        duration: options.duration || 2,
        ease: options.ease || 'power2.inOut',
        onComplete: options.onComplete
      })

      activeAnimations.value.add(animation)
      return animation
    }

  const countUp = (element: HTMLElement, from: number, to: number, options: AnimationOptions = {}) => {
      const obj = { value: from }

      const animation = gsap.to(obj, {
        value: to,
        duration: options.duration || 2,
        ease: options.ease || 'power2.out',
        onUpdate: function() {
          element.textContent = Math.round(obj.value).toString()
        },
        onComplete: options.onComplete
      })

      activeAnimations.value.add(animation)
      return animation
    }

  // Scroll animations
  const animateOnScroll = (element: HTMLElement, options: AnimationOptions = {}) => {
      const trigger = ScrollTrigger.create({
        trigger: element,
        start: options.start || 'top 80%',
        end: options.end || 'bottom 20%',
        onEnter: options.onEnter,
        onLeave: options.onLeave,
        onEnterBack: options.onEnterBack,
        onLeaveBack: options.onLeaveBack,
        onUpdate: options.onUpdate
      })

      activeScrollTriggers.value.add(trigger)
      return trigger
    }

  const parallax = (element: HTMLElement, speed: number = 0.5, options: AnimationOptions = {}) => {
      const trigger = ScrollTrigger.create({
        trigger: element,
        start: options.start || 'top bottom',
        end: options.end || 'bottom top',
        scrub: speed,
        onUpdate: (self) => {
          gsap.to(element, {
            y: self.progress * -100 * speed,
            ease: 'none'
          })
        }
      })

      activeScrollTriggers.value.add(trigger)
      return trigger
    }

  // Stagger animations
  const staggerIn = (elements: HTMLElement[], options: AnimationOptions = {}) => {
    const animation = fadeIn(elements, { ...options, stagger: options.stagger || 0.1 })
    return animation
  }

  const staggerOut = (elements: HTMLElement[], options: AnimationOptions = {}) => {
    const animation = fadeOut(elements, { ...options, stagger: options.stagger || 0.05 })
    return animation
  }

  // Utility methods
  const killAnimation = (animation: gsap.core.Tween) => {
    animation.kill()
    activeAnimations.value.delete(animation)
  }

  const killAllAnimations = () => {
    activeAnimations.value.forEach(animation => animation.kill())
    activeAnimations.value.clear()
  }

  const pauseAll = () => {
    activeAnimations.value.forEach(animation => animation.pause())
  }

  const resumeAll = () => {
    activeAnimations.value.forEach(animation => (animation as gsap.core.Tween | gsap.core.Timeline).play())
  }

  const isAnimating = (element?: HTMLElement) => {
    if (element) {
      return Array.from(activeAnimations.value).some(animation =>
        (animation as any).targets().some((target: any) => target === element)
      )
    }
    return activeAnimations.value.size > 0
  }

  // Timeline
  const createTimeline = (options: gsap.TimelineVars = {}) => {
    const timeline = gsap.timeline(options)
    return timeline
  }

  // Cleanup
  onUnmounted(() => {
    killAllAnimations()
    activeScrollTriggers.value.forEach(trigger => trigger.kill())
    activeScrollTriggers.value.clear()
  })

  return {
    // Basic animations
    fadeIn,
    fadeOut,
    slideIn,
    slideOut,
    scaleIn,
    scaleOut,

    // Text animations
    typewriter,
    highlightText,
    scrambleText,

    // Complex animations
    morphShape,
    drawPath,
    countUp,

    // Scroll animations
    animateOnScroll,
    parallax,

    // Stagger animations
    staggerIn,
    staggerOut,

    // Utility methods
    killAnimation,
    killAllAnimations,
    pauseAll,
    resumeAll,
    isAnimating,

    // Timeline
    createTimeline
  }
}