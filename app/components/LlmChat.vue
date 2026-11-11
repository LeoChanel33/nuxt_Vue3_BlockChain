<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { registerChatLogout } from '../utils/chatLogout'

type Message = { id?: string; sequence?: string; role: 'user' | 'assistant'; content: string; complete: boolean; status?: string; category?: string; primaryIndex?: string }
type Conversation = { id: string; title: string; category: string; primaryIndex: string; updatedAt: string }
const props = defineProps<{ userContext?: { account: string; level?: number | null; walletAddress: string; isConnected: boolean } }>()
const config = useRuntimeConfig()
const expanded = ref(true)
const status = ref('連線中')
const connected = ref(false)
const busy = ref(false)
const draft = ref('')
const error = ref('')
const messages = ref<Message[]>([])
const transcript = ref<HTMLElement>()
const ready = ref(false)
const historyVisible = ref(true)
const historyPanel = ref<HTMLElement>()
const historyToggle = ref<HTMLButtonElement>()
const historyPosition = ref({ x: 16, y: 80 })
const historyDragging = ref(false)
let historyPlaced = false
let historyDrag: { pointerId: number; offsetX: number; offsetY: number } | undefined
const conversations = ref<Conversation[]>([])
const conversationId = ref('')
const topic = ref('新對話')
const category = ref('')
const query = ref('')
const newTitle = ref('')
const newCategory = ref('general')
const newIndex = ref('')
const historyBusy = ref(false)
const hasMoreTopics = ref(false)
const hasOlder = ref(false)
const categories = [{ value: 'general', label: '一般詢問' }, { value: 'account', label: '帳戶管理' }, { value: 'wallet', label: '錢包' }, { value: 'transfer', label: '轉帳' }, { value: 'blockchain', label: '區塊鏈' }, { value: 'preference', label: '偏好與習慣' }]
const pending = new Map<string, { resolve: (data: any) => void; reject: (error: Error) => void; timer: ReturnType<typeof setTimeout> }>()
let unregisterLogout: (() => void) | undefined
let sessionOpened = false
let socket: WebSocket | undefined
let activeId = ''
let timer: ReturnType<typeof setTimeout> | undefined

function fitHistory() {
  if (typeof window === 'undefined') return
  const width = historyPanel.value?.offsetWidth || Math.min(340, window.innerWidth - 32)
  const height = historyPanel.value?.offsetHeight || Math.min(360, window.innerHeight - 32)
  historyPosition.value = {
    x: Math.max(8, Math.min(historyPosition.value.x, window.innerWidth - width - 8)),
    y: Math.max(8, Math.min(historyPosition.value.y, window.innerHeight - height - 8)),
  }
}
function placeHistory() {
  if (typeof window === 'undefined') return
  historyPosition.value = { x: window.innerWidth - 752, y: Math.max(16, window.innerHeight - 460) }
  if (window.innerWidth < 780) historyPosition.value = { x: 16, y: 80 }
  historyPlaced = true
  fitHistory()
}
function startHistoryDrag(event: PointerEvent) {
  if (event.button !== 0) return
  event.preventDefault()
  historyDrag = { pointerId: event.pointerId, offsetX: event.clientX - historyPosition.value.x, offsetY: event.clientY - historyPosition.value.y }
  historyDragging.value = true
  ;(event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId)
}
function moveHistory(event: PointerEvent) {
  if (!historyDrag || event.pointerId !== historyDrag.pointerId) return
  historyPosition.value = { x: event.clientX - historyDrag.offsetX, y: event.clientY - historyDrag.offsetY }
  fitHistory()
}
function stopHistoryDrag() { historyDrag = undefined; historyDragging.value = false }
function moveHistoryByKey(event: KeyboardEvent) {
  const directions: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
  const direction = directions[event.key]
  if (!direction) return
  event.preventDefault()
  const step = event.shiftKey ? 32 : 16
  historyPosition.value = { x: historyPosition.value.x + direction[0] * step, y: historyPosition.value.y + direction[1] * step }
  fitHistory()
}
function closeHistory() {
  historyVisible.value = false
  nextTick(() => historyToggle.value?.focus?.())
}
watch(() => [historyVisible.value, ready.value, expanded.value], async () => {
  await nextTick()
  if (historyVisible.value && ready.value && expanded.value) {
    if (!historyPlaced) placeHistory()
    else fitHistory()
  } else stopHistoryDrag()
})

function context() {
  return props.userContext ? { account: props.userContext.account, level: props.userContext.level ?? null,
    walletAddress: props.userContext.walletAddress, isConnected: props.userContext.isConnected } : undefined
}
function deviceKey() {
  const keyName = 'chat-memory-device-v1'
  let key = localStorage.getItem(keyName)
  if (!key || !/^[0-9a-f]{64}$/.test(key)) {
    key = Array.from(crypto.getRandomValues(new Uint8Array(32)), byte => byte.toString(16).padStart(2, '0')).join('')
    localStorage.setItem(keyName, key)
  }
  return key
}
function request(type: string, data: Record<string, unknown> = {}): Promise<any> {
  if (socket?.readyState !== WebSocket.OPEN) return Promise.reject(new Error('請先重新連線聊天室。'))
  const id = crypto.randomUUID()
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => { pending.delete(id); reject(new Error('聊天記憶操作逾時，請重新連線或重試。')) }, 30000)
    pending.set(id, { resolve, reject, timer: timeout })
    try { socket!.send(JSON.stringify({ type, id, ...data })) }
    catch { clearTimeout(timeout); pending.delete(id); reject(new Error('無法傳送記憶操作。')) }
  })
}
function rejectRequests() {
  for (const entry of pending.values()) { clearTimeout(entry.timer); entry.reject(new Error('連線中斷，尚未確認儲存成功。')) }
  pending.clear()
}
async function initialize() {
  try {
    const data = await request('memory.open', { userContext: context(), deviceKey: deviceKey() })
    sessionOpened = true
    conversationId.value = data.conversationId
    messages.value = []; topic.value = '新對話'; hasOlder.value = false; historyVisible.value = true
    if (data.current) { applyConversation(data.current); historyVisible.value = true }
    conversations.value = data.conversations
    hasMoreTopics.value = data.hasMore
    ready.value = true
    status.value = '記憶已載入'
  } catch (e) { error.value = e instanceof Error ? e.message : '無法載入聊天記憶。'; status.value = '記憶載入失敗' }
}
async function refreshHistory(append = false) {
  historyBusy.value = true
  try {
    const data = await request('memory.list', { category: category.value, query: query.value, offset: append ? conversations.value.length : 0 })
    conversations.value = append ? [...conversations.value, ...data.conversations] : data.conversations
    hasMoreTopics.value = data.hasMore
  } catch (e) { error.value = (e as Error).message }
  finally { historyBusy.value = false }
}
function mapMessages(data: any): Message[] {
  return data.messages.map((m: any) => ({ ...m, complete: m.status === 'COMPLETE' }))
}
function applyConversation(data: any) {
  conversationId.value = data.conversationId
  topic.value = data.title || '新對話'
  messages.value = mapMessages(data)
  hasOlder.value = data.hasMore
  historyVisible.value = false
}
async function loadConversation(id: string) {
  if (busy.value || historyBusy.value) return
  historyBusy.value = true; error.value = ''
  try { applyConversation(await request('memory.load', { conversationId: id })) }
  catch (e) { error.value = (e as Error).message }
  finally { historyBusy.value = false }
}
async function startNew() {
  if (busy.value || historyBusy.value) return
  historyBusy.value = true; error.value = ''
  try { applyConversation(await request('memory.new', { title: newTitle.value, category: newCategory.value, primaryIndex: newIndex.value })) }
  catch (e) { error.value = (e as Error).message }
  finally { historyBusy.value = false }
}
async function loadOlder() {
  const first = messages.value[0]?.sequence
  if (!first || historyBusy.value) return
  historyBusy.value = true
  try {
    const data = await request('memory.older', { beforeSequence: first })
    messages.value = [...mapMessages(data), ...messages.value]
    hasOlder.value = data.hasMore
  } catch (e) { error.value = (e as Error).message }
  finally { historyBusy.value = false }
}
async function saveBeforeLogout() {
  if (!sessionOpened) {
    if (!ready.value && messages.value.length) throw new Error('記憶服務尚未連線。')
    return
  }
  try {
    const result = await request('memory.logout')
    if (!result.saved) throw new Error('尚未確認儲存成功。')
    sessionOpened = false; ready.value = false; finish()
    messages.value = []; conversations.value = []; topic.value = '新對話'
  } catch (e) { ready.value = false; error.value = '登出儲存失敗，請重新連線後再試。'; throw e }
}

function finish() {
  busy.value = false
  activeId = ''
  clearTimeout(timer)
}
function connect() {
  if (socket) { socket.onclose = null; socket.close() }
  rejectRequests()
  finish()
  error.value = ''
  connected.value = false
  ready.value = false
  status.value = '連線中'
  try {
    socket = new WebSocket(config.public.chatSocketUrl)
    socket.onopen = () => { connected.value = true; status.value = '載入聊天記憶中'; void initialize() }
    socket.onclose = () => {
      connected.value = false
      ready.value = false
      rejectRequests()
      status.value = '已離線'
      if (busy.value) error.value = '連線中斷，回覆尚未完成。請重新連線後再試。'
      finish()
    }
    socket.onerror = () => { error.value = '無法連接聊天室，請確認後端服務已啟動。' }
    socket.onmessage = ({ data }) => {
      try {
        const event = JSON.parse(data)
        const operation = pending.get(event.id)
        if (operation) {
          pending.delete(event.id); clearTimeout(operation.timer)
          if (event.type === 'memory') operation.resolve(event.data)
          else operation.reject(new Error(typeof event.message === 'string' ? event.message : '記憶操作失敗。'))
          return
        }
        if (event.id !== activeId || !busy.value) return
        const reply = messages.value[messages.value.length - 1]
        if (event.type === 'delta' && typeof event.content === 'string' && reply) {
          reply.content += event.content
        } else if (event.type === 'done' && reply) {
          reply.complete = true
          finish()
          void refreshHistory()
        } else if (event.type === 'error') {
          error.value = typeof event.message === 'string' ? event.message : '回覆失敗，請稍後再試。'
          finish()
        }
      } catch { error.value = '收到無法讀取的聊天室訊息。'; finish() }
    }
  } catch { status.value = '已離線'; error.value = '聊天室連線設定無效。' }
}
function send() {
  const content = draft.value.trim()
  if (!content || busy.value || historyBusy.value || !ready.value || !connected.value || socket?.readyState !== WebSocket.OPEN) return
  if (content.length > 4000) { error.value = '每則訊息最多 4000 字。'; return }
  activeId = crypto.randomUUID()
  error.value = ''
  busy.value = true
  try {
    // Explicit allowlist: never serialize the full wallet store/userInfo (contains a password).
    socket.send(JSON.stringify({ type: 'chat', id: activeId, message: content, userContext: context() }))
    if (!messages.value.length && topic.value === '新對話') topic.value = content.slice(0, 80)
    historyVisible.value = false
    messages.value.push({ role: 'user', content, complete: true }, { role: 'assistant', content: '', complete: false })
    draft.value = ''
    timer = setTimeout(() => {
      error.value = '回覆逾時，請重新連線後再試。'
      socket?.close()
      finish()
    }, 125000)
  } catch { error.value = '傳送失敗，請重新連線。'; finish() }
}
watch(() => [messages.value.map(m => m.content).join(''), expanded.value], async () => {
  await nextTick()
  transcript.value?.scrollTo({ top: transcript.value.scrollHeight })
})
onMounted(() => { unregisterLogout = registerChatLogout(saveBeforeLogout); if (typeof window !== 'undefined') window.addEventListener('resize', fitHistory); connect() })
onBeforeUnmount(() => { if (typeof window !== 'undefined') window.removeEventListener('resize', fitHistory); stopHistoryDrag(); unregisterLogout?.(); rejectRequests(); clearTimeout(timer); if (socket) { socket.onclose = null; socket.close() } })
</script>

<template>
  <aside class="llm-chat" aria-label="AI 聊天助手">
    <button v-if="!expanded" class="launcher" aria-expanded="false" @click="expanded = true">💬 AI 聊天</button>
    <section v-else class="panel">
      <header>
        <div><strong>AI 聊天助手</strong><small role="status">{{ status }}</small></div>
        <button aria-label="縮小聊天室" @click="expanded = false">－</button>
      </header>
      <nav class="memory-nav">
        <button ref="historyToggle" :disabled="!ready || busy" aria-controls="chat-history-window" :aria-expanded="historyVisible && ready" @click="historyVisible = !historyVisible">{{ historyVisible ? '收起歷史' : '歷史主題' }}</button>
        <span>{{ topic }}</span>
      </nav>
      <div v-if="historyVisible && ready" id="chat-history-window" ref="historyPanel" class="memory-history" :class="{ 'is-dragging': historyDragging }" role="dialog" aria-labelledby="chat-history-title" :style="{ left: `${historyPosition.x}px`, top: `${historyPosition.y}px` }" @keydown.esc.stop="closeHistory">
        <div class="history-heading">
          <div class="history-drag-handle" tabindex="0" role="button" aria-label="拖曳移動歷史視窗，也可使用方向鍵" title="拖曳移動 · 方向鍵微調位置" @pointerdown="startHistoryDrag" @pointermove="moveHistory" @pointerup="stopHistoryDrag" @pointercancel="stopHistoryDrag" @lostpointercapture="stopHistoryDrag" @keydown="moveHistoryByKey">
            <span class="drag-grip" aria-hidden="true">⠿</span><strong id="chat-history-title">過往對話</strong><span class="history-count">{{ conversations.length }}{{ hasMoreTopics ? '+' : '' }}</span>
          </div>
          <div class="history-actions"><button class="new-chat-button" :disabled="busy || historyBusy" @click="startNew">＋ 新對話</button><button class="history-close" aria-label="關閉歷史主題" @click="closeHistory">×</button></div>
        </div>
        <div class="memory-filters">
          <select v-model="category" aria-label="依詢問類別篩選"><option value="">全部類別</option><option v-for="item in categories" :key="item.value" :value="item.value">{{ item.label }}</option></select>
          <input v-model="query" aria-label="搜尋主題或主要索引" maxlength="80" placeholder="搜尋對話…" @keydown.enter.prevent="refreshHistory(false)" />
          <button :disabled="historyBusy" @click="refreshHistory(false)">搜尋</button>
        </div>
        <div class="topic-list" :aria-busy="historyBusy">
          <p v-if="!conversations.length" class="history-empty">還沒有對話，從新的問題開始吧。</p>
          <button v-for="item in conversations" :key="item.id" class="topic-item" :aria-current="item.id === conversationId ? 'true' : undefined" :title="`${item.title}\n索引：${item.primaryIndex}`" :disabled="busy || historyBusy" @click="loadConversation(item.id)">
            <span class="topic-title-row"><strong>{{ item.title }}</strong><time :datetime="item.updatedAt">{{ new Date(item.updatedAt).toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }) }}</time></span>
            <span class="topic-detail-row"><small class="category-tag">{{ categories.find(c => c.value === item.category)?.label || item.category }}</small><small class="topic-index">{{ item.primaryIndex }}</small></span>
          </button>
          <button v-if="hasMoreTopics" class="more-topics" :disabled="historyBusy" @click="refreshHistory(true)">載入更多對話</button>
        </div>
        <details class="new-topic" @toggle="nextTick(fitHistory)">
          <summary>新對話設定 <span>主題・分類・索引</span></summary>
          <div class="new-topic-fields">
          <input v-model="newTitle" aria-label="新對話主題" maxlength="160" placeholder="新主題（可留空，自動取第一個問題）" />
          <select v-model="newCategory" aria-label="新對話類別"><option v-for="item in categories" :key="item.value" :value="item.value">{{ item.label }}</option></select>
          <input v-model="newIndex" aria-label="新對話主要索引" maxlength="191" placeholder="主要索引（可留空）" />
          <button :disabled="busy || historyBusy" @click="startNew">開始新對話</button>
          </div>
        </details>
      </div>
      <div ref="transcript" class="transcript" role="log" aria-live="polite" aria-relevant="additions text">
        <button v-if="hasOlder" :disabled="historyBusy || busy" @click="loadOlder">載入更早訊息</button>
        <p v-if="!messages.length" class="welcome">你好！有什麼想詢問的嗎？</p>
        <article v-for="(message, index) in messages" :key="index" :class="message.role">
          <small>{{ message.role === 'user' ? '你' : 'AI' }}</small>
          <small v-if="message.role === 'user' && message.category"> · {{ categories.find(c => c.value === message.category)?.label || message.category }} · {{ message.primaryIndex }}</small>
          <p>{{ message.content || (busy ? '思考中…' : '未取得回覆') }}</p>
          <small v-if="message.role === 'assistant' && !message.complete && !busy">回覆未完成</small>
        </article>
      </div>
      <div v-if="error" class="error" role="alert">{{ error }}</div>
      <button v-if="!connected || !ready" class="reconnect" @click="connect">重新連線</button>
      <form @submit.prevent="send">
        <label class="sr-only" for="chat-message">輸入訊息</label>
        <textarea id="chat-message" v-model="draft" rows="2" maxlength="4000" placeholder="輸入訊息…" :disabled="busy" @keydown.enter.exact="!$event.isComposing && ($event.preventDefault(), send())" />
        <button type="submit" :disabled="!ready || busy || historyBusy || !draft.trim()">{{ busy ? '回覆中…' : '傳送' }}</button>
      </form>
      <footer>Enter 傳送 · Shift+Enter 換行</footer>
    </section>
  </aside>
</template>

<style scoped>
.memory-nav{display:flex;align-items:center;gap:10px;padding:7px 12px;border-bottom:1px solid #e5ebf2;font-size:12px}
.memory-nav button{padding:5px 9px;background:#edf3f8;color:#315574;font-size:11px;flex-shrink:0}
.memory-nav>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#63758a}
.memory-history{position:fixed;z-index:2100;display:flex;flex-direction:column;box-sizing:border-box;width:min(340px,calc(100vw - 32px));min-height:0;max-height:calc(100dvh - 32px);padding:10px 12px 0;border:1px solid #dce5ee;border-radius:14px;background:#f8fafc;box-shadow:0 16px 48px #17243b26,0 2px 8px #17243b0d;overflow:auto}
.memory-history.is-dragging{box-shadow:0 22px 56px #17243b38;user-select:none}
.history-drag-handle{flex:1;min-width:0;align-self:stretch;cursor:grab;touch-action:none;user-select:none;outline-offset:3px;border-radius:4px;padding:5px 0}
.is-dragging .history-drag-handle{cursor:grabbing}.history-drag-handle:focus-visible{outline:2px solid #39a7b8}.drag-grip{font-size:18px;color:#91a3b7}
.history-actions{display:flex;align-items:center;gap:5px}.history-heading .history-close{padding:2px 7px;background:transparent;color:#6d8096;font-size:20px;line-height:1;border-radius:5px}.history-heading .history-close:hover{background:#e8eef5}
.history-heading{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-shrink:0}
.history-heading>div{display:flex;align-items:center;gap:7px}.history-heading strong{font-size:12px;color:#334c65}
.history-count{font-size:10px;background:#e8eef5;color:#61768e;border-radius:12px;padding:2px 6px}
.history-heading .new-chat-button{padding:5px 8px;background:#e5f0ee;color:#226455;font-size:11px;font-weight:600;border-radius:6px}
.memory-filters{display:grid;grid-template-columns:90px minmax(0,1fr) auto;gap:5px;margin:8px 0;flex-shrink:0}
.memory-history input,.memory-history select{width:100%;min-width:0;box-sizing:border-box;padding:6px 7px;border:1px solid #dce4ee;border-radius:6px;font:inherit;font-size:11px;color:#41576f;background:white}
.memory-filters button{padding:5px 8px;border-radius:6px;background:#e8eef5;color:#355778;font-size:11px}
.topic-list{overflow:auto;min-height:0;max-height:min(240px,40dvh);flex-shrink:0;scrollbar-width:thin;scrollbar-color:#cbd6e2 transparent;overscroll-behavior:contain}
.topic-item{display:block;box-sizing:border-box;text-align:left;width:100%;margin:0 0 4px;padding:7px 8px;background:white;color:#17243b;border:1px solid #e7edf3;border-radius:8px;transition:background .15s,border-color .15s}
.topic-item:hover:not(:disabled){background:#eff5fa;border-color:#bfcede}.topic-item[aria-current=true]{background:#edf5f4;border-color:#bad8d2}
.topic-title-row,.topic-detail-row{display:flex;align-items:center;gap:7px;min-width:0}.topic-title-row strong{font-size:12px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1}
.topic-title-row time{font-size:9px;color:#8190a1;flex-shrink:0}.topic-detail-row{margin-top:4px}
.category-tag{background:#edf2f7;color:#62798f;padding:1px 5px;border-radius:4px;font-size:9px;flex-shrink:0}.topic-index{font-size:10px;color:#8b98a8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.history-empty{font-size:11px;color:#8391a3;text-align:center;padding:10px 0;margin:0}.more-topics{width:100%;font-size:11px;padding:5px;background:transparent;color:#496c8c}
.new-topic{flex-shrink:0;margin-top:5px;border-top:1px solid #e5ebf2}.new-topic summary{cursor:pointer;padding:7px 0;font-size:10px;color:#58718a}.new-topic summary span{color:#8c9aaa;margin-left:7px;font-size:9px}
.new-topic-fields{display:grid;grid-template-columns:1fr 90px;gap:5px;padding:0 0 8px}.new-topic-fields input:nth-of-type(2){grid-column:1/-1}.new-topic-fields button{grid-column:1/-1;padding:6px;background:#e5f0ee;color:#226455;font-size:11px;border-radius:6px}
@media(max-height:600px){.topic-list{max-height:120px}}
.llm-chat{position:fixed;right:20px;bottom:20px;z-index:2000;font-family:system-ui,sans-serif;color:#17243b}
.panel{width:min(380px,calc(100vw - 32px));height:min(550px,calc(100dvh - 40px));display:flex;flex-direction:column;background:#fff;border:1px solid #dce4ee;border-radius:18px;box-shadow:0 12px 48px #17243b33;overflow:hidden}
header{display:flex;align-items:center;justify-content:space-between;background:#153a61;color:white;padding:16px}header small{display:block;margin-top:4px;color:#bce4dd}button{font:inherit;cursor:pointer;border:0;border-radius:10px;padding:10px 14px}header button{background:transparent;color:white;font-size:22px}.launcher,form button{background:#153a61;color:white}.launcher{box-shadow:0 6px 20px #17243b33}.transcript{flex:1;overflow:auto;padding:16px;min-height:0;overscroll-behavior:contain}article{max-width:90%;padding:10px 12px;border-radius:12px;margin:12px 0;background:#f0f4f8;overflow-wrap:anywhere}article.user{margin-left:auto;background:#e0f2ef}article p{white-space:pre-wrap;margin:5px 0;line-height:1.6}article small{font-size:11px;color:#52647a}.welcome{color:#52647a;line-height:1.7}form{display:flex;gap:8px;padding:12px 12px 4px;border-top:1px solid #e5ebf2}textarea{flex:1;min-width:0;resize:none;padding:10px;border:1px solid #c6d1df;border-radius:10px;font:inherit;color:inherit;background:white}button:disabled{opacity:.5;cursor:not-allowed}footer{padding:4px 12px 10px;color:#66778b;font-size:11px}.error{background:#fff1f0;color:#a22b22;padding:10px;font-size:13px}.reconnect{margin:8px;background:#edf3f9;color:#153a61}.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}button:focus-visible,textarea:focus-visible{outline:3px solid #39a7b8;outline-offset:2px}@media(max-width:480px){.llm-chat{right:16px;bottom:16px}}
</style>
