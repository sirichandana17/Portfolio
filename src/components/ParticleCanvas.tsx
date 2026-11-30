import { useEffect, useRef } from 'react'
import * as THREE from 'three'

// Laptop shape defined as filled rectangles: [x, y, w, h] in a 320x220 canvas space
const SHAPES: [number, number, number, number][] = [
  // Screen outer
  [40, 10, 240, 155],
  // Base
  [20, 168, 280, 13],
  // Trackpad
  [125, 173, 70, 5],
]

// Hollow out screen interior to make it look like a laptop frame
const HOLLOW: [number, number, number, number][] = [
  [53, 22, 214, 131],
]

// Code lines inside screen
const CODE_LINES: [number, number, number, number][] = [
  [78, 36, 72, 7],
  [78, 52, 88, 7],
  [78, 68, 76, 7],
  [78, 84, 60, 7],
  [78, 100, 16, 7],
  [78, 116, 64, 7],
]

function isInShape(px: number, py: number): boolean {
  const inMain = SHAPES.some(([x, y, w, h]) => px >= x && px <= x + w && py >= y && py <= y + h)
  if (!inMain) return false
  const inHollow = HOLLOW.some(([x, y, w, h]) => px >= x && px <= x + w && py >= y && py <= y + h)
  if (inHollow) {
    // Allow code lines inside hollow
    return CODE_LINES.some(([x, y, w, h]) => px >= x && px <= x + w && py >= y && py <= y + h)
  }
  return true
}

function sampleParticlePositions(count: number): { ox: number; oy: number }[] {
  const W = 320, H = 220
  const positions: { ox: number; oy: number }[] = []
  let attempts = 0
  while (positions.length < count && attempts < count * 40) {
    attempts++
    const px = Math.random() * W
    const py = Math.random() * H
    if (isInShape(px, py)) {
      positions.push({ ox: px - W / 2, oy: -(py - H / 2) })
    }
  }
  return positions
}

const COLORS = [0x818cf8, 0xa78bfa, 0xc4b5fd, 0x7c3aed, 0x6366f1, 0xe0d7ff]

interface Props {
  reducedMotion: boolean
}

export default function ParticleCanvas({ reducedMotion }: Props) {
  const mountRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (reducedMotion) return
    const container = mountRef.current
    if (!container) return

    // WebGL check
    try {
      const testCanvas = document.createElement('canvas')
      const gl = testCanvas.getContext('webgl') || testCanvas.getContext('experimental-webgl')
      if (!gl) return
    } catch {
      return
    }

    const W = container.clientWidth
    const H = container.clientHeight
    const isMobile = window.innerWidth < 768
    const PARTICLE_COUNT = isMobile ? 6000 : 16000

    // Scene
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(60, W / H, 0.1, 1000)
    camera.position.z = 220

    const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(W, H)
    renderer.setClearColor(0x000000, 0)
    container.appendChild(renderer.domElement)

    // Sample positions
    const samples = sampleParticlePositions(PARTICLE_COUNT)
    const actual = samples.length

    const positions = new Float32Array(actual * 3)
    const origins = new Float32Array(actual * 3)
    const velocities = new Float32Array(actual * 3)
    const colors = new Float32Array(actual * 3)
    const sizes = new Float32Array(actual)

    const scale = isMobile ? 0.85 : 1.1

    for (let i = 0; i < actual; i++) {
      const { ox, oy } = samples[i]
      const x = ox * scale
      const y = oy * scale
      const z = (Math.random() - 0.5) * 18

      origins[i * 3] = x
      origins[i * 3 + 1] = y
      origins[i * 3 + 2] = z

      positions[i * 3] = x + (Math.random() - 0.5) * 80
      positions[i * 3 + 1] = y + (Math.random() - 0.5) * 80
      positions[i * 3 + 2] = z

      velocities[i * 3] = 0
      velocities[i * 3 + 1] = 0
      velocities[i * 3 + 2] = 0

      const col = new THREE.Color(COLORS[Math.floor(Math.random() * COLORS.length)])
      colors[i * 3] = col.r
      colors[i * 3 + 1] = col.g
      colors[i * 3 + 2] = col.b

      sizes[i] = 1.2 + Math.random() * 1.8
    }

    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1))

    // Glow sprite texture
    const spriteCanvas = document.createElement('canvas')
    spriteCanvas.width = 32
    spriteCanvas.height = 32
    const ctx = spriteCanvas.getContext('2d')!
    const grad = ctx.createRadialGradient(16, 16, 0, 16, 16, 16)
    grad.addColorStop(0, 'rgba(255,255,255,1)')
    grad.addColorStop(0.3, 'rgba(200,180,255,0.8)')
    grad.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 32, 32)
    const sprite = new THREE.CanvasTexture(spriteCanvas)

    const material = new THREE.ShaderMaterial({
      uniforms: { uSprite: { value: sprite } },
      vertexShader: `
        attribute float size;
        attribute vec3 color;
        varying vec3 vColor;
        void main() {
          vColor = color;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = size * (300.0 / -mvPos.z);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform sampler2D uSprite;
        varying vec3 vColor;
        void main() {
          vec4 tex = texture2D(uSprite, gl_PointCoord);
          if (tex.a < 0.05) discard;
          gl_FragColor = vec4(vColor, tex.a * 0.9);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
    })

    const points = new THREE.Points(geometry, material)
    scene.add(points)

    // Mouse tracking in world space
    const mouse = { x: 99999, y: 99999 }
    const REPEL_RADIUS = 55
    const REPEL_STRENGTH = 180
    const SPRING = 0.06
    const DAMPING = 0.82

    const onMouseMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect()
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1
      const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1
      mouse.x = nx * (W / 2) * (camera.position.z / 220)
      mouse.y = ny * (H / 2) * (camera.position.z / 220)
    }

    const onMouseLeave = () => { mouse.x = 99999; mouse.y = 99999 }

    container.addEventListener('mousemove', onMouseMove)
    container.addEventListener('mouseleave', onMouseLeave)

    // Visibility pause
    let paused = false
    const onVisibility = () => { paused = document.hidden }
    document.addEventListener('visibilitychange', onVisibility)

    // Resize
    const onResize = () => {
      const nW = container.clientWidth
      const nH = container.clientHeight
      camera.aspect = nW / nH
      camera.updateProjectionMatrix()
      renderer.setSize(nW, nH)
    }
    window.addEventListener('resize', onResize)

    let rafId: number
    const posAttr = geometry.attributes.position as THREE.BufferAttribute

    const animate = () => {
      rafId = requestAnimationFrame(animate)
      if (paused) return

      for (let i = 0; i < actual; i++) {
        const i3 = i * 3
        const px = posAttr.array[i3] as number
        const py = posAttr.array[i3 + 1] as number
        const pz = posAttr.array[i3 + 2] as number

        const ox = origins[i3]
        const oy = origins[i3 + 1]
        const oz = origins[i3 + 2]

        // Repulsion from mouse
        const dx = px - mouse.x
        const dy = py - mouse.y
        const dist = Math.sqrt(dx * dx + dy * dy)

        let fx = 0, fy = 0
        if (dist < REPEL_RADIUS && dist > 0.01) {
          const force = (REPEL_RADIUS - dist) / REPEL_RADIUS
          fx = (dx / dist) * force * REPEL_STRENGTH * 0.016
          fy = (dy / dist) * force * REPEL_STRENGTH * 0.016
        }

        // Spring back to origin
        fx += (ox - px) * SPRING
        fy += (oy - py) * SPRING
        const fz = (oz - pz) * SPRING

        velocities[i3] = (velocities[i3] + fx) * DAMPING
        velocities[i3 + 1] = (velocities[i3 + 1] + fy) * DAMPING
        velocities[i3 + 2] = (velocities[i3 + 2] + fz) * DAMPING

        ;(posAttr.array as Float32Array)[i3] = px + velocities[i3]
        ;(posAttr.array as Float32Array)[i3 + 1] = py + velocities[i3 + 1]
        ;(posAttr.array as Float32Array)[i3 + 2] = pz + velocities[i3 + 2]
      }

      posAttr.needsUpdate = true
      renderer.render(scene, camera)
    }

    animate()

    return () => {
      cancelAnimationFrame(rafId)
      container.removeEventListener('mousemove', onMouseMove)
      container.removeEventListener('mouseleave', onMouseLeave)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('resize', onResize)
      geometry.dispose()
      material.dispose()
      sprite.dispose()
      renderer.dispose()
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [reducedMotion])

  return (
    <div
      ref={mountRef}
      style={{ width: '100%', height: '100%', position: 'absolute', inset: 0 }}
    />
  )
}
