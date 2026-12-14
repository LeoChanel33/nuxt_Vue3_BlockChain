<script setup lang="ts">
withDefaults(defineProps<{ name: string; size?: number }>(), { size: 20 })
const paths: Record<string, string> = {
  grid: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  arrow: 'M5 12h14 M13 6l6 6-6 6',
  transfer: 'M4 7h15 M15 3l4 4-4 4 M20 17H5 M9 13l-4 4 4 4',
  history: 'M3 11a9 9 0 1 1 2 7 M3 4v7h7 M12 7v5l3 2',
  wallet:
    'M20 8V5a2 2 0 0 0-2-2H5a3 3 0 0 0 0 6h15v11H5a3 3 0 0 1-3-3V6 M20 12h-5v5h5 M17 14.5h.01',
  users:
    'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M16 3a4 4 0 0 1 0 8 M22 21v-2a4 4 0 0 0-3-3.87 M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  shield: 'M12 3l8 3v6c0 5-8 9-8 9s-8-4-8-9V6z M8 12l3 3 5-6',
  search: 'M21 21l-5-5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
  copy: 'M9 9h12v12H9z M15 5V3H3v12h2',
  refresh:
    'M20 7a9 9 0 0 0-15-2L3 7 M3 3v4h4 M4 17a9 9 0 0 0 15 2l2-2 M21 21v-4h-4',
  chevron: 'M9 5l7 7-7 7',
  plus: 'M12 5v14 M5 12h14',
  pause: 'M8 5v14 M16 5v14',
  play: 'M7 4l14 8-14 8z',
  external: 'M14 3h7v7 M21 3L10 14 M10 3H3v18h18v-7',
  check: 'M5 12l4 4L19 6',
  logout: 'M9 3H3v18h6 M10 12h11 M17 8l4 4-4 4',
  diamond: 'M12 2l7 10-7 4-7-4z M5 15l7 7 7-7-7 4z',
  close: 'M6 6l12 12 M18 6L6 18'
}
</script>

<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.6"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path :d="paths[name] || paths.diamond" />
  </svg>
</template>
