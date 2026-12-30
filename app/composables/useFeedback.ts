import { useNuxtApp } from '#app'

export function useFeedback() {
  return useNuxtApp().$feedback
}
