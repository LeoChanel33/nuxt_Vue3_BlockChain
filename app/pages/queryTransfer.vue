<script setup lang="ts">
// 保留舊網址；功能統一由工作空間的模組入口與權限判斷處理。
definePageMeta({
  middleware: () => navigateTo('/blockMain', { replace: true })
})
</script>

<template>
  <div />
</template>
