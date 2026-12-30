import { computed, ref } from 'vue'

export type FeedbackVariant = 'success' | 'error' | 'info'
export interface FeedbackOptions {
  message: string
  title?: string
  greeting?: string
  code?: number
  confirmLabel?: string
}
export interface FeedbackNotice extends FeedbackOptions {
  id: number
  variant: FeedbackVariant
  mode: 'notice' | 'prompt'
  placeholder?: string
  defaultValue?: string
}

/** Created once per Nuxt app, so SSR requests never share messages or callbacks. */
export function createFeedbackService() {
  const queue = ref<FeedbackNotice[]>([])
  const current = computed(() => queue.value[0] ?? null)
  const pending = new Map<number, (value: string | null) => void>()
  let sequence = 0

  function open(variant: FeedbackVariant, input: string | FeedbackOptions, prompt?: { placeholder?: string; defaultValue?: string }) {
    const options = typeof input === 'string' ? { message: input } : input
    const id = ++sequence
    const result = new Promise<string | null>(resolve => pending.set(id, resolve))
    queue.value.push({ ...options, id, variant, mode: prompt ? 'prompt' : 'notice', ...prompt })
    return result
  }

  function dismiss(id: number, value: string | null = null) {
    if (current.value?.id !== id) return
    queue.value.shift()
    pending.get(id)?.(value)
    pending.delete(id)
  }

  return {
    current,
    success: (input: string | FeedbackOptions) => open('success', input),
    error: (input: string | FeedbackOptions) => open('error', input),
    info: (input: string | FeedbackOptions) => open('info', input),
    prompt: (options: FeedbackOptions & { placeholder?: string; defaultValue?: string }) => open('info', options, options),
    dismiss,
  }
}

export type FeedbackService = ReturnType<typeof createFeedbackService>
