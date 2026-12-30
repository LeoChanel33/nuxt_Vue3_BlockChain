import assert from 'node:assert/strict'
import { readFile, writeFile, unlink } from 'node:fs/promises'
import test from 'node:test'
import { parse, compileScript } from '@vue/compiler-sfc'
import { stripTypeScriptTypes } from 'node:module'
import { createRenderer, nextTick, defineComponent, h } from 'vue'
import { createPinia, setActivePinia } from 'pinia'

test('dedicated RAG window, independent history, and both chats saved before logout', async () => {
  const cached = name => new URL(`../node_modules/.cache/chat-${name}-${process.pid}.mjs`, import.meta.url)
  const helperUrl = cached('logout'), storeUrl = cached('wallet'), componentUrl = cached('component')
  const compile = async path => stripTypeScriptTypes(await readFile(new URL(path, import.meta.url), 'utf8')).replace("'../utils/chatLogout'", JSON.stringify(helperUrl.href))
  await writeFile(helperUrl, await compile('../app/utils/chatLogout.ts'))
  await writeFile(storeUrl, await compile('../app/stores/wallet.ts'))
  const { descriptor } = parse(await readFile(new URL('../app/components/LlmChat.vue', import.meta.url), 'utf8'), { filename: 'LlmChat.vue' })
  const script = compileScript(descriptor, { id: 'chat-test', inlineTemplate: true })
  await writeFile(componentUrl, stripTypeScriptTypes(script.content).replace("'../utils/chatLogout'", JSON.stringify(helperUrl.href)))
  const keys = ['WebSocket', 'useRuntimeConfig', 'document', 'localStorage', 'window']
  const originals = keys.map(key => globalThis[key])
  globalThis.document = { activeElement: null }
  const windowEvents = new Map()
  globalThis.window = { innerWidth: 1200, innerHeight: 800, addEventListener: (name, fn) => windowEvents.set(name, fn), removeEventListener: name => windowEvents.delete(name) }
  const storage = new Map()
  globalThis.localStorage = { getItem: k => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v) }
  globalThis.useRuntimeConfig = () => ({ public: { chatSocketUrl: 'ws://localhost:8080/ws/chat' } })
  const topics = [{ id: 'old-topic', title: '先前的錢包問題', category: 'wallet', primaryIndex: '餘額查詢', updatedAt: '2026-11-11T12:00:00Z' }]
  const oldMessages = [{ id: 'one', sequence: '1', role: 'user', content: '我偏好繁體中文', status: 'COMPLETE' }, { id: 'two', sequence: '2', role: 'assistant', content: '好的，我會使用繁體中文。', status: 'COMPLETE' }]
  const sockets = []
  let failLogout = false
  class Socket {
    static OPEN = 1
    readyState = 1
    sent = []
    constructor() { sockets.push(this) }
    send(data) {
      const r = JSON.parse(data); this.sent.push(r)
      let result
      if (r.type === 'memory.open') result = { conversationId: 'fresh', conversations: topics, hasMore: false }
      if (r.type === 'memory.list') result = { conversations: topics, hasMore: false }
      if (r.type === 'memory.load') result = { conversationId: 'old-topic', title: topics[0].title, messages: oldMessages, hasMore: false }
      if (r.type === 'memory.new') result = { conversationId: 'new-topic', title: r.title, messages: [], hasMore: false }
      if (r.type === 'memory.logout') {
        queueMicrotask(() => this.receive(failLogout && this === sockets[1] ? { id: r.id, type: 'error', message: 'database unavailable' } : { id: r.id, type: 'memory', data: { saved: true } })); return
      }
      if (result) queueMicrotask(() => this.receive({ id: r.id, type: 'memory', data: result }))
    }
    close() { this.closed = true; this.onclose?.() }
    receive(event) { this.onmessage({ data: JSON.stringify(event) }) }
  }
  globalThis.WebSocket = Socket
  function node(type, text = '') { return { type, text, props: {}, style: {}, children: [], parent: null, value: '', focus() { globalThis.document.activeElement = this }, scrollTo() {}, addEventListener() {}, get options() { return all(this).filter(n => n.type === 'option') } } }
  const renderer = createRenderer({
    createElement: type => node(type), createText: text => node('#text', text), createComment: text => node('#comment', text),
    setText: (n, t) => { n.text = t }, setElementText: (n, t) => { n.text = t; n.children = [] },
    patchProp: (n, k, old, v) => { n.props[k] = v; if (k === 'value') n.value = v },
    insert(n, p, a) { if (n.parent) n.parent.children.splice(n.parent.children.indexOf(n), 1); n.parent = p; const i = a ? p.children.indexOf(a) : -1; p.children.splice(i < 0 ? p.children.length : i, 0, n) },
    remove(n) { if (n.parent) n.parent.children.splice(n.parent.children.indexOf(n), 1) },
    parentNode: n => n.parent, nextSibling: n => n.parent?.children[n.parent.children.indexOf(n) + 1],
  })
  const root = node('root')
  const all = (n = root) => [n, ...n.children.flatMap(c => all(c))]
  const find = type => all().find(n => n.type === type)
  const text = () => all().map(n => n.text).join(' ')
  const settle = async () => { for (let i = 0; i < 6; i++) { await nextTick(); await Promise.resolve() } }
  let app
  try {
    const { default: Chat } = await import(componentUrl.href)
    const { useWalletStore } = await import(storeUrl.href)
    setActivePinia(createPinia())
    const wallet = useWalletStore()
    wallet.userInfo.account = 'chat_user'; wallet.userInfo.level = 2
    app = renderer.createApp(defineComponent({ setup: () => () => wallet.isConnected ? h(Chat, { userContext: { account: wallet.userInfo.account, level: wallet.userInfo.level, walletAddress: wallet.walletAddress, isConnected: wallet.isConnected, password: 'never-send' } }) : null }))
    app.mount(root)
    assert.equal(sockets.length, 0)
    await wallet.connectWallet(); await settle()
    sockets[0].onopen(); await settle()
    const open = sockets[0].sent[0]
    assert.equal(open.type, 'memory.open'); assert.equal(open.userContext.level, 2)
    assert.match(open.deviceKey, /^[0-9a-f]{64}$/)
    assert.ok(!JSON.stringify(open).includes('never-send'))
    assert.match(text(), /先前的錢包問題/)
    const historyWindow = all().find(n => n.props.role === 'dialog')
    const handle = all().find(n => n.props.class === 'history-drag-handle')
    const originalX = parseFloat(historyWindow.props.style.left)
    handle.props.onPointerdown({ button: 0, pointerId: 1, clientX: originalX + 10, clientY: 350, currentTarget: handle, preventDefault() {} })
    handle.props.onPointermove({ pointerId: 1, clientX: 5000, clientY: 5000 }); await settle()
    assert.equal(historyWindow.props.style.left, '852px', 'drag remains inside viewport')
    assert.equal(historyWindow.props.style.top, '432px')
    handle.props.onPointerup()
    handle.props.onKeydown({ key: 'ArrowLeft', preventDefault() {} }); await settle()
    assert.equal(historyWindow.props.style.left, '836px', 'keyboard can move history window')
    globalThis.window.innerWidth = 360; globalThis.window.innerHeight = 640
    windowEvents.get('resize')(); await settle()
    assert.ok(parseFloat(historyWindow.props.style.left) <= 24)
    assert.ok(parseFloat(historyWindow.props.style.top) <= 272)
    all().find(n => n.props['aria-label'] === '關閉歷史主題').props.onClick(); await settle()
    assert.equal(all().find(n => n.props.role === 'dialog'), undefined)
    all().find(n => n.props['aria-controls'] === 'chat-history-window').props.onClick(); await settle()
    assert.ok(all().find(n => n.props.role === 'dialog'))
    all().find(n => n.props.class === 'topic-item').props.onClick(); await settle()
    assert.match(text(), /我偏好繁體中文/)
    find('textarea').props['onUpdate:modelValue']('請繼續'); await settle()
    find('form').props.onSubmit({ preventDefault() {} }); await settle()
    const chat = sockets[0].sent.find(r => r.type === 'chat')
    assert.equal(chat.message, '請繼續'); assert.equal(chat.messages, undefined)
    assert.equal(chat.businessType, undefined, 'normal chat keeps the original API routing')
    sockets[0].receive({ type: 'delta', id: chat.id, content: '好的！' })
    sockets[0].receive({ type: 'done', id: chat.id }); await settle()
    assert.match(text(), /好的！/)
    const ragToggle = all().find(n => n.props['aria-controls'] === 'other-business-window')
    ragToggle.props.onClick(); await settle()
    assert.equal(sockets.length, 2, 'dedicated window opens a separate chat connection')
    const ragSocket = sockets[1]
    ragSocket.onopen(); await settle()
    const ragOpen = ragSocket.sent.find(r => r.type === 'memory.open')
    assert.notEqual(ragOpen.deviceKey, open.deviceKey, 'demo histories use distinct browser memory identities')
    assert.ok(!JSON.stringify(ragOpen).includes('never-send'))
    const ragDialog = all().find(n => n.props['aria-labelledby'] === 'other-business-chat-title')
    assert.ok(ragDialog)
    assert.match(all(ragDialog).map(n => n.text).join(' '), /其他業務專屬詢問/)
    const ragInput = all(ragDialog).find(n => n.type === 'textarea')
    const ragForm = all(ragDialog).find(n => n.type === 'form')
    ragInput.props['onUpdate:modelValue']('Gas limit 和 gas used 有何差別？'); await settle()
    ragForm.props.onSubmit({ preventDefault() {} }); await settle()
    const ragQuestion = ragSocket.sent.find(r => r.type === 'chat')
    assert.equal(ragQuestion.businessType, '其他業務')
    assert.equal(ragQuestion.message, 'Gas limit 和 gas used 有何差別？')
    assert.equal(sockets[0].sent.filter(r => r.type === 'chat').length, 1, 'RAG does not send through the main chat')
    ragSocket.receive({ type: 'delta', id: ragQuestion.id, content: 'Gas limit 是上限。來源：eth2-017' })
    ragSocket.receive({ type: 'done', id: ragQuestion.id }); await settle()
    assert.match(all(ragDialog).map(n => n.text).join(' '), /來源：eth2-017/)
    ragInput.props['onUpdate:modelValue']('下一個業務問題'); await settle()
    all(ragDialog).find(n => n.props['aria-label'] === '關閉其他業務詢問').props.onClick(); await settle()
    const backdrop = all().find(n => n.props.id === 'other-business-window')
    assert.equal(backdrop.props['aria-hidden'], true)
    assert.equal(ragSocket.closed, undefined)
    ragToggle.props.onClick(); await settle()
    assert.equal(sockets.length, 2, 'reopening preserves the existing connection and transcript')
    assert.equal(ragInput.value, '下一個業務問題')
    assert.ok(!all(find('aside')).map(n => n.text).join(' ').includes('eth2-017'), 'main conversation stays separate')
    backdrop.props.onKeydown({ key: 'Escape', preventDefault() {}, stopPropagation() {} }); await settle()
    assert.equal(backdrop.props['aria-hidden'], true)
    all().find(n => n.props['aria-label'] === '縮小聊天室').props.onClick(); await settle()
    assert.equal(sockets[0].closed, undefined)
    all().find(n => n.props['aria-expanded'] === 'false').props.onClick(); await settle()
    failLogout = true
    await wallet.disconnect(); await settle()
    assert.equal(wallet.isConnected, true); assert.match(wallet.logoutError, /尚未確認儲存/)
    assert.ok(sockets[0].sent.some(r => r.type === 'memory.logout'))
    assert.ok(ragSocket.sent.some(r => r.type === 'memory.logout'), 'logout saves both windows')
    failLogout = false
    await wallet.disconnect(); await settle()
    assert.equal(wallet.isConnected, false); assert.equal(sockets[0].closed, true); assert.equal(ragSocket.closed, true)
    assert.equal(sockets[0].sent.filter(r => r.type === 'memory.logout').length, 1, 'already saved main chat is not logged out twice')
    assert.equal(ragSocket.sent.filter(r => r.type === 'memory.logout').length, 2, 'failed RAG save can be retried')
    await wallet.connectWallet(); await settle(); sockets.at(-1).onopen(); await settle()
    assert.equal(sockets.at(-1).sent[0].deviceKey, open.deviceKey)
    assert.match(text(), /先前的錢包問題/); assert.doesNotMatch(text(), /請繼續/)
    await wallet.disconnect(); await settle()
  } finally {
    app?.unmount()
    keys.forEach((key, i) => { if (originals[i] === undefined) delete globalThis[key]; else globalThis[key] = originals[i] })
    await Promise.all([helperUrl, storeUrl, componentUrl].map(url => unlink(url)))
  }
})
