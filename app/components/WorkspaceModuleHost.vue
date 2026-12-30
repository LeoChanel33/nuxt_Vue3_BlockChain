<script setup lang="ts">
import { computed, defineAsyncComponent } from 'vue'
import type { WorkspaceModuleDefinition } from '../types/workspace'

const props = defineProps<{ module: WorkspaceModuleDefinition | null }>()
const emit = defineEmits<{ close: [] }>()
const component = computed(() => {
  const load = props.module?.load
  return load ? defineAsyncComponent(async () => (await load()).default) : null
})
</script>

<template>
  <ClientOnly>
    <component
      :is="component"
      v-if="module && component"
      :key="module.id"
      :is-open="true"
      @close="emit('close')"
    />
  </ClientOnly>
</template>
