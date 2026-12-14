<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{ tone?: 'light' | 'dark'; paused?: boolean }>(),
  { tone: 'light', paused: false }
)
const host = ref<HTMLElement>()
const video = ref<HTMLVideoElement>()
const canLoad = ref(false)
let cleanup = () => {}

onMounted(() => {
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
  let inView = false
  let disposed = false
  const sync = async () => {
    if (disposed) return
    if (!preference.matches && inView) canLoad.value = true
    await nextTick()
    const player = video.value
    if (!player || disposed) return
    if (props.paused || preference.matches || !inView || document.hidden)
      player.pause()
    else {
      player.muted = true
      await player.play().catch(() => {
        /* The poster remains visible if autoplay is unavailable. */
      })
    }
  }
  const observer = new IntersectionObserver(([entry]) => {
    inView = entry?.isIntersecting ?? false
    void sync()
  })
  if (host.value) observer.observe(host.value)
  const stopWatch = watch(
    () => props.paused,
    () => {
      void sync()
    }
  )
  preference.addEventListener('change', sync)
  document.addEventListener('visibilitychange', sync)
  cleanup = () => {
    disposed = true
    video.value?.pause()
    observer.disconnect()
    stopWatch()
    preference.removeEventListener('change', sync)
    document.removeEventListener('visibilitychange', sync)
  }
})
onBeforeUnmount(() => cleanup())
</script>

<template>
  <div
    ref="host"
    class="flow-backdrop"
    :class="`flow-backdrop-${tone}`"
    aria-hidden="true"
  >
    <img
      :src="`/nexus-flow-${tone}.webp`"
      alt=""
      width="1440"
      height="810"
      decoding="async"
    />
    <video
      v-if="canLoad"
      ref="video"
      :poster="`/nexus-flow-${tone}.webp`"
      :src="`/nexus-flow-${tone}.webm`"
      muted
      loop
      playsinline
      preload="metadata"
      tabindex="-1"
    />
  </div>
</template>

<style scoped>
.flow-backdrop {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  background: #f4f5ef;
}
.flow-backdrop-dark {
  background: #102e28;
}
.flow-backdrop img,
.flow-backdrop video {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.flow-backdrop video {
  opacity: 0.95;
}
@media (prefers-reduced-motion: reduce) {
  .flow-backdrop video {
    visibility: hidden;
  }
}
</style>
