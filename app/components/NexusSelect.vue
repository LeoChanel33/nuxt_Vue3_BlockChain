<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

type Value = string | number
const props = withDefaults(
  defineProps<{
    id: string
    label: string
    modelValue: Value
    options: { value: Value; label: string }[]
    placeholder?: string
    icon?: string
    disabled?: boolean
  }>(),
  { placeholder: '請選擇', icon: 'users', disabled: false }
)
const emit = defineEmits<{
  'update:modelValue': [value: Value]
  change: [value: Value]
}>()
const host = ref<HTMLElement>()
const open = ref(false)
const activeIndex = ref(-1)
const selected = computed(() =>
  props.options.find((option) => option.value === props.modelValue)
)
let typed = ''
let lastTyped = 0

const revealActive = () =>
  nextTick(() => {
    host.value
      ?.querySelector('[data-active="true"]')
      ?.scrollIntoView({ block: 'nearest' })
  })
function expand(last = false) {
  if (props.disabled || !props.options.length) return
  open.value = true
  const index = props.options.findIndex(
    (option) => option.value === props.modelValue
  )
  activeIndex.value = index >= 0 ? index : last ? props.options.length - 1 : 0
  void revealActive()
}
function choose(index: number) {
  const option = props.options[index]
  if (!option) return
  if (option.value !== props.modelValue) {
    emit('update:modelValue', option.value)
    emit('change', option.value)
  }
  open.value = false
}
function onKeydown(event: KeyboardEvent) {
  if (props.disabled) return
  const key = event.key
  if (key === 'Tab' || key === 'Escape') {
    if (open.value && key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
    }
    open.value = false
    return
  }
  if (['ArrowDown', 'ArrowUp', 'Home', 'End', 'Enter', ' '].includes(key)) {
    event.preventDefault()
    if (!open.value) {
      expand(key === 'ArrowUp' || key === 'End')
      return
    }
    if (key === 'Enter' || key === ' ') {
      choose(activeIndex.value)
      return
    }
    if (key === 'Home') activeIndex.value = 0
    else if (key === 'End') activeIndex.value = props.options.length - 1
    else
      activeIndex.value = Math.max(
        0,
        Math.min(
          props.options.length - 1,
          activeIndex.value + (key === 'ArrowDown' ? 1 : -1)
        )
      )
    void revealActive()
  } else if (
    key.length === 1 &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.altKey
  ) {
    const now = performance.now()
    typed = now - lastTyped > 600 ? key : typed + key
    lastTyped = now
    const index = props.options.findIndex((option) =>
      option.label.toLocaleLowerCase().startsWith(typed.toLocaleLowerCase())
    )
    if (index >= 0) {
      if (!open.value) expand()
      activeIndex.value = index
      void revealActive()
    }
  }
}
function onOutside(event: PointerEvent) {
  if (event.target instanceof Node && !host.value?.contains(event.target))
    open.value = false
}
function onFocusOut(event: FocusEvent) {
  if (
    !(event.relatedTarget instanceof Node) ||
    !host.value?.contains(event.relatedTarget)
  )
    open.value = false
}
watch(
  () => [props.disabled, props.options] as const,
  () => {
    open.value = false
  }
)
onMounted(() => document.addEventListener('pointerdown', onOutside))
onBeforeUnmount(() => document.removeEventListener('pointerdown', onOutside))
</script>

<template>
  <div
    ref="host"
    class="nexus-select"
    :class="{ 'is-open': open }"
    @focusout="onFocusOut"
  >
    <button
      :id="id"
      type="button"
      class="nexus-select-trigger"
      :class="{ 'has-selection': selected }"
      role="combobox"
      :disabled="disabled"
      :aria-label="`${label}，${selected?.label || placeholder}`"
      :aria-expanded="open"
      aria-haspopup="listbox"
      :aria-controls="`${id}-options`"
      :aria-activedescendant="
        open && activeIndex >= 0 ? `${id}-option-${activeIndex}` : undefined
      "
      @click="open ? (open = false) : expand()"
      @keydown="onKeydown"
    >
      <span class="nexus-select-leading"
        ><NexusIcon :name="icon" :size="17"
      /></span>
      <span class="nexus-select-value">{{
        selected?.label || placeholder
      }}</span>
      <svg
        class="nexus-select-chevron"
        width="14"
        height="14"
        viewBox="0 0 16 16"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="m4 6 4 4 4-4"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </button>
    <div
      v-if="open"
      :id="`${id}-options`"
      class="nexus-select-options"
      role="listbox"
      :aria-label="label"
    >
      <div
        v-for="(option, index) in options"
        :id="`${id}-option-${index}`"
        :key="option.value"
        class="nexus-select-option"
        :class="{ 'is-selected': option.value === modelValue }"
        role="option"
        :aria-selected="option.value === modelValue"
        :data-active="index === activeIndex"
        @pointermove="activeIndex = index"
        @mousedown.prevent
        @click="choose(index)"
      >
        <span>{{ option.label }}</span><NexusIcon
          v-if="option.value === modelValue"
          name="check"
          :size="15"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.nexus-select {
  position: relative;
  min-width: 0;
}
.nexus-select.is-open {
  z-index: 5;
}
.nexus-select-trigger {
  display: flex;
  align-items: center;
  gap: 11px;
  width: 100%;
  min-height: 49px;
  border: 1px solid #dce5d3;
  border-radius: 9px;
  padding: 0 13px;
  background: #fcfdf9;
  color: #9ca98f;
  font: inherit;
  font-size: 12px;
  cursor: pointer;
  text-align: left;
  transition:
    border-color 0.15s,
    box-shadow 0.15s,
    background 0.15s;
}
.nexus-select-trigger:hover:not(:disabled) {
  border-color: #a7bb91;
  background: #f8fbf2;
}
.nexus-select-trigger.has-selection {
  color: #35563d;
}
.nexus-select-trigger:focus-visible,
.is-open .nexus-select-trigger {
  outline: none;
  border-color: #839f68;
  box-shadow: 0 0 0 3px #8ba86e18;
}
.nexus-select-trigger:disabled {
  background: #f2f5ee;
  color: #adb7a2;
  border-color: #e5eadf;
  cursor: not-allowed;
}
.nexus-select-leading {
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  color: #92a67d;
}
.nexus-select-trigger:disabled .nexus-select-leading {
  color: #b2bea6;
}
.nexus-select-value {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.nexus-select-chevron {
  flex: 0 0 auto;
  color: #92a57d;
  transition: transform 0.15s;
}
.is-open .nexus-select-chevron {
  transform: rotate(180deg);
}
.nexus-select-options {
  position: absolute;
  top: calc(100% + 7px);
  left: 0;
  right: 0;
  padding: 6px;
  border: 1px solid #dbe5cf;
  border-radius: 10px;
  background: #fffefa;
  box-shadow:
    0 12px 30px #27463115,
    0 3px 8px #27463108;
  max-height: min(240px, 35dvh);
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: #bdcba9 transparent;
}
.nexus-select-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 11px 10px;
  border-radius: 6px;
  color: #65785a;
  font-size: 12px;
  line-height: 1.6;
  cursor: pointer;
  overflow-wrap: anywhere;
}
.nexus-select-option[data-active='true'] {
  background: #f0f5e7;
  color: #36543a;
}
.nexus-select-option.is-selected {
  color: #365e3c;
  font-weight: 500;
}
.nexus-select-option > svg {
  flex: 0 0 auto;
  color: #6a8b4a;
}
@media (prefers-reduced-motion: reduce) {
  .nexus-select-trigger,
  .nexus-select-chevron {
    transition: none;
  }
}
</style>
