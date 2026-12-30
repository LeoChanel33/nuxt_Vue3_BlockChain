<script setup lang="ts">
import { useWalletStore } from '~/stores/wallet'

defineProps<{ isOpen: boolean }>()
const wallet = useWalletStore()
</script>

<template>
  <LlmChat
    v-if="isOpen"
    :key="`${wallet.userInfo.account}:${wallet.walletAddress}:${wallet.userInfo.level}`"
    :user-context="{
      account: wallet.userInfo.account,
      level: wallet.userInfo.level,
      walletAddress: wallet.walletAddress,
      isConnected: wallet.isConnected
    }"
  />
</template>
