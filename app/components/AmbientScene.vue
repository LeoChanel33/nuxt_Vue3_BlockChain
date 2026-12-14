<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

withDefaults(
  defineProps<{
    variant?: 'particles' | 'orbits' | 'contours' | 'circuit' | 'lattice'
    tone?: 'light' | 'dark'
  }>(),
  { variant: 'particles', tone: 'light' }
)

const host = ref<HTMLElement>()
const running = ref(false)
let cleanup = () => {}
const particles = Array.from({ length: 24 }, (_, i) => ({
  x: (i * 173 + 79) % 1200,
  y: (i * 97 + 31) % 600,
  radius: i % 5 === 0 ? 2.5 : 1.2,
  duration: 13 + (i % 7) * 2,
  delay: -(i * 1.7)
}))
const traces = [
  'M-60 100H240L310 170H650L720 100H1260',
  'M-60 250H170L230 310H520L610 220H890L950 280H1260',
  'M-60 440H340L410 370H770L840 440H1260',
  'M-60 520H80L160 440H460L560 540H1040L1110 470H1260'
]
onMounted(() => {
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
  let visible = false
  const sync = () => {
    running.value = visible && !document.hidden && !preference.matches
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? false
    sync()
  })
  if (host.value) observer.observe(host.value)
  document.addEventListener('visibilitychange', sync)
  preference.addEventListener('change', sync)
  cleanup = () => {
    observer.disconnect()
    document.removeEventListener('visibilitychange', sync)
    preference.removeEventListener('change', sync)
  }
})
onBeforeUnmount(() => cleanup())
</script>

<template>
  <div
    ref="host"
    class="ambient-scene"
    :class="[
      `ambient-${variant}`,
      `ambient-${tone}`,
      { 'is-running': running }
    ]"
    aria-hidden="true"
  >
    <svg
      viewBox="0 0 1200 600"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
    >
      <template v-if="variant === 'particles'">
        <g class="ambient-dust-field">
          <circle
            v-for="(particle, i) in particles"
            :key="i"
            class="ambient-particle"
            :cx="particle.x"
            :cy="particle.y"
            :r="particle.radius"
            :style="{
              animationDuration: `${particle.duration}s`,
              animationDelay: `${particle.delay}s`
            }"
          />
        </g>
        <circle
          class="ambient-breath ambient-breath-one"
          cx="960"
          cy="150"
          r="100"
        />
        <circle
          class="ambient-breath ambient-breath-two"
          cx="210"
          cy="490"
          r="75"
        />
      </template>
      <template v-else-if="variant === 'orbits'">
        <g transform="translate(870 310)">
          <g class="ambient-orbit-outer">
            <ellipse rx="280" ry="155" />
            <circle cx="280" cy="0" r="5" class="ambient-satellite" />
          </g>
          <g class="ambient-orbit-inner">
            <ellipse rx="200" ry="270" />
            <circle cx="0" cy="-270" r="4" class="ambient-satellite" />
          </g>
          <g class="ambient-orbit-cross">
            <ellipse rx="330" ry="85" />
            <circle cx="-330" cy="0" r="3" class="ambient-satellite" />
          </g>
          <circle r="55" class="ambient-orbit-core" />
          <circle r="8" class="ambient-satellite" />
        </g>
      </template>
      <template v-else-if="variant === 'contours'">
        <g class="ambient-contour-field">
          <path
            v-for="i in 12"
            :key="i"
            :d="`M${250 + i * 20} 650 C${1050 - i * 14} ${430 - i * 12},${420 + i * 35} ${160 + i * 7},${1240 + i * 20} -50`"
            :style="{ animationDelay: `${-i * 1.5}s` }"
          />
        </g>
      </template>
      <template v-else-if="variant === 'circuit'">
        <g v-for="(path, i) in traces" :key="i">
          <path class="ambient-circuit-track" :d="path" />
          <path
            class="ambient-circuit-signal"
            :d="path"
            pathLength="1000"
            :style="{
              animationDelay: `${-i * 4}s`,
              animationDuration: `${18 + i * 3}s`
            }"
          />
        </g>
        <g class="ambient-terminals">
          <circle cx="310" cy="170" r="4" />
          <circle cx="610" cy="220" r="4" />
          <circle cx="770" cy="370" r="4" />
          <circle cx="1040" cy="540" r="4" />
        </g>
      </template>
      <template v-else>
        <g class="ambient-lattice-grid">
          <path
            v-for="i in 21"
            :key="`v${i}`"
            :d="`M${i * 80 - 280} -120L${i * 80 + 80} 720`"
          />
          <path
            v-for="i in 13"
            :key="`h${i}`"
            :d="`M-200 ${i * 70 - 140}H1450`"
          />
        </g>
        <g class="ambient-lattice-points">
          <circle cx="360" cy="140" r="4" />
          <circle cx="760" cy="420" r="3" />
          <circle cx="1000" cy="210" r="4" />
        </g>
      </template>
    </svg>
  </div>
</template>

<style scoped>
.ambient-scene {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  color: #8da577;
}
.ambient-dark {
  color: #b2ce92;
  background: #102f28;
}
.ambient-scene svg {
  display: block;
  width: 100%;
  height: 100%;
}
.ambient-scene svg * {
  animation-play-state: paused !important;
}
.ambient-scene.is-running svg * {
  animation-play-state: running !important;
}
.ambient-particle {
  fill: currentColor;
  opacity: 0.45;
  animation: ambient-dust-rise 17s ease-in-out infinite alternate;
}
.ambient-dust-field {
  animation: ambient-field-drift 60s ease-in-out infinite alternate;
}
.ambient-breath {
  stroke: currentColor;
  stroke-width: 0.6;
  opacity: 0.12;
  transform-box: fill-box;
  transform-origin: center;
  animation: ambient-halo-breathe 16s ease-in-out infinite alternate;
}
.ambient-breath-two {
  animation-delay: -9s;
}
.ambient-orbit-outer,
.ambient-orbit-inner,
.ambient-orbit-cross {
  stroke: currentColor;
  stroke-width: 0.8;
  opacity: 0.3;
  transform-origin: 0 0;
  animation: ambient-orbit-turn 64s linear infinite;
}
.ambient-orbit-inner {
  animation-duration: 49s;
  animation-direction: reverse;
  opacity: 0.2;
}
.ambient-orbit-cross {
  animation-duration: 79s;
  opacity: 0.22;
}
.ambient-satellite {
  fill: currentColor;
  stroke: none;
  opacity: 0.8;
}
.ambient-orbit-core {
  stroke: currentColor;
  stroke-width: 0.6;
  opacity: 0.14;
}
.ambient-contour-field {
  opacity: 0.34;
  animation: ambient-contour-sway 34s ease-in-out infinite alternate;
}
.ambient-contour-field path {
  stroke: currentColor;
  stroke-width: 0.7;
  stroke-dasharray: 260 18 5 18;
  animation: ambient-contour-travel 37s linear infinite;
}
.ambient-circuit-track {
  stroke: currentColor;
  stroke-width: 0.8;
  opacity: 0.13;
}
.ambient-circuit-signal {
  stroke: currentColor;
  stroke-width: 1.3;
  stroke-linecap: round;
  stroke-dasharray: 35 965;
  opacity: 0.55;
  animation: ambient-signal-travel 20s linear infinite;
}
.ambient-terminals {
  fill: currentColor;
  opacity: 0.25;
}
.ambient-lattice-grid {
  stroke: currentColor;
  stroke-width: 0.7;
  opacity: 0.12;
  animation: ambient-grid-slide 28s linear infinite;
}
.ambient-lattice-points {
  fill: currentColor;
  opacity: 0.38;
  animation: ambient-grid-points 14s ease-in-out infinite alternate;
}
@keyframes ambient-dust-rise {
  from {
    transform: translate(-8px, 20px);
    opacity: 0.18;
  }
  to {
    transform: translate(13px, -28px);
    opacity: 0.6;
  }
}
@keyframes ambient-field-drift {
  from {
    transform: translateX(-12px);
  }
  to {
    transform: translateX(25px);
  }
}
@keyframes ambient-halo-breathe {
  from {
    transform: scale(0.9);
    opacity: 0.07;
  }
  to {
    transform: scale(1.1);
    opacity: 0.16;
  }
}
@keyframes ambient-orbit-turn {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}
@keyframes ambient-contour-sway {
  from {
    transform: translate(0, -8px) rotate(-1deg);
  }
  to {
    transform: translate(26px, 14px) rotate(2deg);
  }
}
@keyframes ambient-contour-travel {
  from {
    stroke-dashoffset: 0;
  }
  to {
    stroke-dashoffset: -602;
  }
}
@keyframes ambient-signal-travel {
  from {
    stroke-dashoffset: 1000;
  }
  to {
    stroke-dashoffset: 0;
  }
}
@keyframes ambient-grid-slide {
  from {
    transform: translate(0, 0);
  }
  to {
    transform: translate(30px, 70px);
  }
}
@keyframes ambient-grid-points {
  from {
    opacity: 0.18;
    transform: translateY(-3px);
  }
  to {
    opacity: 0.45;
    transform: translateY(5px);
  }
}
@media (prefers-reduced-motion: reduce) {
  .ambient-scene svg * {
    animation: none !important;
  }
}
</style>
