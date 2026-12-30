<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const feedback = useFeedback()
const notice = feedback.current
const dialog = ref<HTMLDialogElement>()
const input = ref('')
let mounted = false
const label = computed(() => ({ success: 'Success', error: 'Error', info: 'Notice' })[notice.value?.variant ?? 'info'])
const title = computed(() => notice.value?.title || ({ success: '操作成功', error: '操作未完成', info: '提示訊息' })[notice.value?.variant ?? 'info'])

async function syncDialog() {
  if (!mounted) return
  const id = notice.value?.id
  dialog.value?.close()
  input.value = notice.value?.defaultValue ?? ''
  await nextTick()
  if (id && notice.value?.id === id && !dialog.value?.open) dialog.value?.showModal()
}

function dismiss(value: string | null = null) {
  if (notice.value) feedback.dismiss(notice.value.id, value)
}
function confirm() {
  if (notice.value?.mode === 'prompt') {
    const value = input.value.trim()
    if (!value) return
    dismiss(value)
  } else dismiss()
}
function onBackdropClick(event: MouseEvent) {
  if (event.target !== dialog.value || !dialog.value) return
  const bounds = dialog.value.getBoundingClientRect()
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dismiss()
}

watch(() => notice.value?.id, syncDialog, { flush: 'post' })
onMounted(() => { mounted = true; void syncDialog() })
onBeforeUnmount(() => { mounted = false; dialog.value?.close() })
</script>

<template>
  <Teleport to="body">
    <dialog
      ref="dialog"
      class="nexus-feedback"
      :class="`is-${notice?.variant ?? 'info'}`"
      :role="notice?.variant === 'error' ? 'alertdialog' : 'dialog'"
      aria-modal="true"
      aria-labelledby="feedback-title"
      aria-describedby="feedback-message"
      @cancel.prevent="dismiss()"
      @click="onBackdropClick"
    >
      <div v-if="notice" class="feedback-content">
        <div class="feedback-brand"><span class="feedback-brand-mark" aria-hidden="true">N</span>NEXUS<span>®</span></div>
        <button class="feedback-close" type="button" aria-label="關閉提示" @click="dismiss()"><NexusIcon name="close" :size="18" /></button>
        <div class="feedback-symbol" aria-hidden="true">
          <svg viewBox="0 0 48 48" fill="none"><circle cx="24" cy="24" r="20" stroke="currentColor" stroke-width="1.5" /><path v-if="notice.variant === 'success'" d="m15 24 6 6 13-14" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" /><path v-else-if="notice.variant === 'error'" d="m18 18 12 12m0-12L18 30" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" /><path v-else d="M24 22v11m0-18h.01" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" /></svg>
          <span class="feedback-spark feedback-spark-one" /><span class="feedback-spark feedback-spark-two" />
        </div>
        <span class="feedback-label">{{ label }}</span>
        <h2 id="feedback-title">{{ title }}</h2>
        <div class="feedback-copy">
          <p v-if="notice.greeting" class="feedback-greeting">{{ notice.greeting }}</p>
          <p id="feedback-message">{{ notice.message }}</p>
        </div>
        <form class="feedback-actions" @submit.prevent="confirm">
          <div v-if="notice.mode === 'prompt'" class="feedback-input">
            <label class="feedback-sr-only" for="feedback-input">{{ notice.message }}</label>
            <input id="feedback-input" v-model="input" :placeholder="notice.placeholder" maxlength="80" autocomplete="off" required autofocus />
          </div>
          <div class="feedback-button-row">
            <button v-if="notice.mode === 'prompt'" type="button" class="feedback-secondary" @click="dismiss()">取消</button>
            <button class="feedback-confirm" type="submit" :autofocus="notice.mode !== 'prompt'">
              {{ notice.confirmLabel || (notice.mode === 'prompt' ? '確認新增' : notice.variant === 'error' ? '返回確認' : '我知道了') }}<NexusIcon :name="notice.variant === 'error' ? 'refresh' : 'arrow'" :size="16" />
            </button>
          </div>
        </form>
        <p v-if="notice.variant === 'error' && notice.code !== undefined" class="feedback-code">錯誤代碼 {{ notice.code }}</p>
        <div class="feedback-footnote"><i />CONNECTED BY TRUST</div>
      </div>
    </dialog>
  </Teleport>
</template>

<style scoped>
.nexus-feedback { --feedback-accent: #52743e; --feedback-soft: #edf3e3; --feedback-ring: #dce8cc; box-sizing: border-box; width: min(440px, calc(100% - 32px)); max-height: calc(100dvh - 32px); margin: auto; padding: 0; overflow-y: auto; overscroll-behavior: contain; border: 1px solid #dfe5d6; border-radius: 20px; background: #fffef9; color: #193d33; box-shadow: 0 32px 100px #0b281d3d; font-family: 'DM Sans', 'Noto Sans TC', sans-serif; }
.nexus-feedback *, .nexus-feedback *::before, .nexus-feedback *::after { box-sizing: border-box; }
.nexus-feedback::backdrop { background: #102f28a6; backdrop-filter: blur(7px); }
.nexus-feedback[open] { animation: feedback-arrive .22s ease-out; }
.nexus-feedback.is-error { --feedback-accent: #a25643; --feedback-soft: #faeee7; --feedback-ring: #f0d8cb; }
.nexus-feedback.is-info { --feedback-accent: #526a51; --feedback-soft: #eff2e9; --feedback-ring: #dee5d5; }
.feedback-content { position: relative; padding: 27px 32px 22px; text-align: center; background: radial-gradient(ellipse at 50% 28%, var(--feedback-soft), transparent 49%); }
.feedback-brand { display: flex; align-items: center; gap: 6px; color: #54715a; font-size: 10px; font-weight: 700; letter-spacing: 1.5px; text-align: left; }
.feedback-brand > span:last-child { align-self: flex-start; font-size: 6px; letter-spacing: 0; }
.feedback-brand-mark { display: grid; place-items: center; width: 17px; height: 19px; border: 1px solid #839879; font-size: 12px; letter-spacing: 0; }
.feedback-close { position: absolute; top: 21px; right: 23px; display: grid; place-items: center; width: 30px; height: 30px; border: 1px solid transparent; border-radius: 50%; background: transparent; color: #81917a; cursor: pointer; }
.feedback-close:hover { background: #edf1e7; color: #193d33; }
.feedback-symbol { position: relative; display: grid; place-items: center; width: 100px; height: 100px; margin: 27px auto 22px; border: 1px solid var(--feedback-ring); border-radius: 50%; background: var(--feedback-soft); color: var(--feedback-accent); box-shadow: inset 0 0 0 9px #fffef9b3; }
.feedback-symbol > svg { width: 58px; height: 58px; }
.feedback-spark { position: absolute; width: 7px; height: 7px; border-radius: 2px; background: var(--feedback-accent); opacity: .55; transform: rotate(45deg); }
.feedback-spark-one { top: 3px; right: -12px; }
.feedback-spark-two { bottom: 4px; left: -18px; width: 4px; height: 4px; opacity: .3; }
.feedback-label { display: inline-flex; padding: 4px 11px; border: 1px solid var(--feedback-ring); border-radius: 30px; background: var(--feedback-soft); color: var(--feedback-accent); font-size: 10px; line-height: 1.5; font-weight: 600; letter-spacing: 1px; }
.feedback-content h2 { margin: 14px 0 18px; padding: 0; border: 0; color: #193d33; font-size: 25px; line-height: 1.4; font-weight: 600; letter-spacing: -.7px; }
.feedback-copy { color: #64715e; font-size: 13px; line-height: 1.95; overflow-wrap: anywhere; }
.feedback-copy p { margin: 0; white-space: pre-line; }
.feedback-copy .feedback-greeting { margin-bottom: 9px; color: #365640; font-size: 15px; font-weight: 600; }
.feedback-actions { margin-top: 26px; }
.feedback-button-row { display: flex; gap: 10px; }
.feedback-confirm, .feedback-secondary { display: flex; align-items: center; justify-content: center; gap: 12px; flex: 1; min-height: 45px; padding: 11px 15px; border: 1px solid #193d33; border-radius: 9px; background: #193d33; color: #fcfff6; font: inherit; font-size: 13px; font-weight: 500; cursor: pointer; transition: background .15s; }
.feedback-confirm:hover { background: #2c5843; }
.feedback-secondary { border-color: #dce3d3; background: transparent; color: #607357; }
.feedback-input { margin-bottom: 14px; }
.feedback-input input { width: 100%; padding: 12px 14px; border: 1px solid #dce3d3; border-radius: 8px; background: #fafbf7; color: #193d33; font: inherit; font-size: 14px; }
.nexus-feedback button:focus-visible, .feedback-input input:focus-visible { outline: 2px solid var(--feedback-accent); outline-offset: 4px; }
.feedback-code { margin: 12px 0 0; color: #78665c; font-size: 10px; }
.feedback-footnote { display: flex; align-items: center; justify-content: center; gap: 6px; margin-top: 26px; padding-top: 17px; border-top: 1px solid #e9eddf; color: #9aa58b; font-size: 8px; letter-spacing: 1.5px; }
.feedback-footnote i { width: 4px; height: 4px; border-radius: 50%; background: #9eb28c; }
.feedback-sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@keyframes feedback-arrive { from { opacity: 0; transform: translateY(8px) scale(.98); } to { opacity: 1; transform: translateY(0) scale(1); } }
@media (max-width: 480px) { .feedback-content { padding: 24px 23px 20px; } .feedback-content h2 { font-size: 23px; } .feedback-symbol { margin-top: 22px; } }
@media (prefers-reduced-motion: reduce) { .nexus-feedback[open] { animation: none; } .feedback-confirm { transition: none; } }
</style>
