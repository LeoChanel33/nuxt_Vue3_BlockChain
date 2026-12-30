<script setup lang="ts">
import { useWorkspaceModules } from '../composables/useWorkspaceModules'

const { globalModules } = useWorkspaceModules()
</script>

<template>
  <WorkspaceModuleHost
    v-for="module in globalModules"
    :key="module.id"
    :module="module"
  />
</template>
