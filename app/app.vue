<script setup lang="ts">
import { useWalletStore } from '~/stores/wallet'
import { watch } from 'vue'
const wallet = useWalletStore()
watch(() => wallet.isConnected, (connected, previous) => {
  if (import.meta.client && previous && !connected) void $fetch('/api/admin/logout', { method: 'POST', retry: 0 }).catch(() => {})
})
</script>

<template>
  <NuxtRouteAnnouncer />
  <NuxtPage />
  <ClientOnly>
    <AppFeedback />
    <p v-if="wallet.logoutPending" class="chat-save-notice" role="status">正在儲存聊天紀錄並登出…</p>
    <p v-if="wallet.logoutError" class="chat-save-notice" role="alert">{{ wallet.logoutError }}</p>
    <WorkspaceGlobalModules />
  </ClientOnly>
</template>

<style scoped>
.chat-save-notice{position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:5000;background:#fff4cf;color:#503600;padding:12px 18px;border:1px solid #e6cb78;border-radius:10px;max-width:90vw}
</style>
