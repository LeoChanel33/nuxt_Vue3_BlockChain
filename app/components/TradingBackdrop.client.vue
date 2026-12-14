<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'

const host = ref<HTMLElement>()
const canvas = ref<HTMLCanvasElement>()
const ready = ref(false)
let cleanup = () => {}

onMounted(async () => {
  await nextTick()
  const element = host.value
  const surface = canvas.value
  const context = surface?.getContext('2d')
  if (!element || !surface || !context) return
  const ctx = context
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
  let width = 1
  let height = 1
  let visible = false
  let disposed = false
  let frameId = 0
  let lastFrame = 0
  let time = 0

  function cube(x: number, y: number, size: number, opacity: number) {
    const a = size * 0.85
    const b = size * 0.46
    ctx.lineWidth = 0.8
    ctx.strokeStyle = `rgba(164,213,185,${opacity})`
    ctx.fillStyle = `rgba(110,181,155,${opacity * 0.12})`
    ctx.beginPath()
    ctx.moveTo(x, y - size)
    ctx.lineTo(x + a, y - size + b)
    ctx.lineTo(x, y - size + b * 2)
    ctx.lineTo(x - a, y - size + b)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(x - a, y - size + b)
    ctx.lineTo(x - a, y + b)
    ctx.lineTo(x, y + b * 2)
    ctx.lineTo(x + a, y + b)
    ctx.lineTo(x + a, y - size + b)
    ctx.moveTo(x, y - size + b * 2)
    ctx.lineTo(x, y + b * 2)
    ctx.stroke()
  }

  function draw() {
    ctx.fillStyle = '#102c2c'
    ctx.fillRect(0, 0, width, height)
    const glow = ctx.createRadialGradient(
      width * 0.79,
      height * 0.48,
      0,
      width * 0.79,
      height * 0.48,
      width * 0.6
    )
    glow.addColorStop(0, '#33675655')
    glow.addColorStop(1, '#102c2c00')
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, width, height)

    const columns = width < 600 ? 26 : 40
    const rows = 15
    const mesh: { x: number; y: number }[][] = []
    for (let row = 0; row < rows; row++) {
      const depth = Math.pow(row / (rows - 1), 1.55)
      const points: { x: number; y: number }[] = []
      for (let column = 0; column < columns; column++) {
        const u = column / (columns - 1)
        const wave =
          Math.sin(u * 6.3 + depth * 3.5 - time * 0.7) * height * 0.065 * depth
        const x = width * 0.76 + (u - 0.5) * width * (0.2 + depth * 0.85)
        const y = height * 0.36 + depth * height * 0.62 + wave
        points.push({ x, y })
      }
      mesh.push(points)
    }

    for (let row = 0; row < rows; row++) {
      ctx.strokeStyle = `rgba(127,181,156,${0.07 + (row / rows) * 0.14})`
      ctx.lineWidth = 0.65
      ctx.beginPath()
      for (let column = 0; column < columns; column++) {
        const point = mesh[row]![column]!
        if (column === 0) ctx.moveTo(point.x, point.y)
        else ctx.lineTo(point.x, point.y)
        if (row > 0) {
          const previous = mesh[row - 1]![column]!
          ctx.moveTo(previous.x, previous.y)
          ctx.lineTo(point.x, point.y)
        }
      }
      ctx.stroke()
    }

    for (let row = 1; row < rows; row += 2) {
      for (let column = 0; column < columns; column += 2) {
        const point = mesh[row]![column]!
        ctx.fillStyle = `rgba(184,217,179,${0.12 + (row / rows) * 0.3})`
        ctx.beginPath()
        ctx.arc(point.x, point.y, 0.7 + (row / rows) * 0.45, 0, Math.PI * 2)
        ctx.fill()
      }
      const progress = ((time * 0.055 + row * 0.137) % 1) * (columns - 1)
      const index = Math.min(columns - 2, Math.floor(progress))
      const start = mesh[row]![index]!
      const end = mesh[row]![index + 1]!
      const fraction = progress - index
      const x = start.x + (end.x - start.x) * fraction
      const y = start.y + (end.y - start.y) * fraction
      const halo = ctx.createRadialGradient(x, y, 0, x, y, 8)
      halo.addColorStop(0, '#d1e6b1b0')
      halo.addColorStop(0.28, '#a7ce8e70')
      halo.addColorStop(1, '#a7ce8e00')
      ctx.fillStyle = halo
      ctx.fillRect(x - 8, y - 8, 16, 16)
    }
    cube(
      width * 0.64,
      height * 0.34 + Math.sin(time * 0.55) * 5,
      height * 0.07,
      0.36
    )
    cube(
      width * 0.81,
      height * 0.23 + Math.sin(time * 0.47 + 2) * 7,
      height * 0.1,
      0.54
    )
    cube(
      width * 0.94,
      height * 0.42 + Math.sin(time * 0.6 + 4) * 5,
      height * 0.055,
      0.29
    )
  }
  function animate(now: number) {
    if (disposed) return
    if (!lastFrame || now - lastFrame >= 33) {
      if (lastFrame) time += Math.min((now - lastFrame) / 1000, 0.1)
      lastFrame = now
      draw()
    }
    frameId = requestAnimationFrame(animate)
  }
  function updatePlayback() {
    cancelAnimationFrame(frameId)
    lastFrame = 0
    if (disposed || !visible || document.hidden) return
    draw()
    if (!preference.matches) frameId = requestAnimationFrame(animate)
  }
  const resize = new ResizeObserver(() => {
    width = element.clientWidth
    height = element.clientHeight
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5)
    surface.width = Math.max(1, Math.round(width * ratio))
    surface.height = Math.max(1, Math.round(height * ratio))
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    draw()
  })
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? false
    updatePlayback()
  })
  resize.observe(element)
  observer.observe(element)
  preference.addEventListener('change', updatePlayback)
  document.addEventListener('visibilitychange', updatePlayback)
  ready.value = true
  cleanup = () => {
    disposed = true
    cancelAnimationFrame(frameId)
    resize.disconnect()
    observer.disconnect()
    preference.removeEventListener('change', updatePlayback)
    document.removeEventListener('visibilitychange', updatePlayback)
  }
})
onBeforeUnmount(() => cleanup())
</script>

<template>
  <div ref="host" class="trading-backdrop" aria-hidden="true">
    <svg
      v-if="!ready"
      class="trading-backdrop-fallback"
      viewBox="0 0 1200 320"
      fill="none"
      preserveAspectRatio="xMidYMid slice"
    >
      <g stroke="#8ab79b" stroke-width=".7" opacity=".25">
        <path
          v-for="i in 12"
          :key="`h${i}`"
          :d="`M350 ${115 + i * 17}Q850 ${95 + i * 15} 1250 ${115 + i * 17}`"
        />
        <path
          v-for="i in 20"
          :key="`v${i}`"
          :d="`M${720 + i * 8} 110L${200 + i * 60} 340`"
        />
        <path d="m920 35 30 16-30 16-30-16 30-16v35m-30-19v35l30 16 30-16V51" />
      </g>
    </svg>
    <canvas ref="canvas" />
  </div>
</template>

<style scoped>
.trading-backdrop {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  background: radial-gradient(ellipse at 80% 40%, #284e41, #102c2c 75%);
}
.trading-backdrop canvas,
.trading-backdrop-fallback {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
}
</style>
