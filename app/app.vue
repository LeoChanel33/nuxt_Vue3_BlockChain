<script setup lang="ts">
import { useWalletStore } from '~/stores/wallet'
const wallet = useWalletStore()
</script>

<template>
  <NuxtRouteAnnouncer />
  <NuxtPage />
  <ClientOnly>
    <p v-if="wallet.logoutPending" class="chat-save-notice" role="status">正在儲存聊天紀錄並登出…</p>
    <p v-if="wallet.logoutError" class="chat-save-notice" role="alert">{{ wallet.logoutError }}</p>
    <LlmChat v-if="wallet.isConnected" :key="`${wallet.userInfo.account}:${wallet.walletAddress}`" :user-context="{ account: wallet.userInfo.account, level: wallet.userInfo.level, walletAddress: wallet.walletAddress, isConnected: wallet.isConnected }" />
  </ClientOnly>
</template>

<style scoped>
.chat-save-notice{position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:5000;background:#fff4cf;color:#503600;padding:12px 18px;border:1px solid #e6cb78;border-radius:10px;max-width:90vw}
</style>
