let handler: (() => Promise<void>) | undefined

export function registerChatLogout(callback: () => Promise<void>) {
  handler = callback
  return () => { if (handler === callback) handler = undefined }
}

export async function saveChatBeforeLogout() {
  await handler?.()
}
