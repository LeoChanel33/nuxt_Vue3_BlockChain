const handlers = new Set<() => Promise<void>>()

export function registerChatLogout(callback: () => Promise<void>) {
  handlers.add(callback)
  return () => { handlers.delete(callback) }
}

export async function saveChatBeforeLogout() {
  const results = await Promise.allSettled([...handlers].map(callback => Promise.resolve().then(callback)))
  const failure = results.find(result => result.status === 'rejected')
  if (failure?.status === 'rejected') throw failure.reason
}
