import assert from 'node:assert/strict'
import test from 'node:test'
import { readFile, writeFile, unlink } from 'node:fs/promises'
import { stripTypeScriptTypes } from 'node:module'
import { createJiti } from 'jiti'
import { compileScript, parse } from '@vue/compiler-sfc'
import { createRenderer, defineComponent, effectScope, h, nextTick, onUnmounted, ref } from 'vue'
import { createPinia, setActivePinia } from 'pinia'

const jiti = createJiti(import.meta.url)
const { workspaceModulesConfig: config } = await jiti.import('../app/config/workspaceModules.ts')
const { canAccessWorkspaceModule } = await jiti.import('../app/utils/workspaceAccess.ts')
const canAccess = (module, connected, access, mode) => canAccessWorkspaceModule(module, connected, access, mode, 0)
const { useWorkspaceModules } = await jiti.import('../app/composables/useWorkspaceModules.ts')
const { useWalletStore } = await jiti.import('../app/stores/wallet.ts')
const { registerChatLogout } = await jiti.import('../app/utils/chatLogout.ts')
const { createFeedbackService } = await jiti.import('../app/services/feedback.ts')
globalThis.useFeedback = () => createFeedbackService()
const ids = config.modules.map(module => module.id)
const protectedModules = config.modules.filter(module => !module.public)

test('帳號 level 0 才可進入管理頁；level 0、1 可用所有模組，未知 level 不開放', async () => {
  setActivePinia(createPinia())
  const wallet = useWalletStore()
  const scope = effectScope()
  const modules = scope.run(() => useWorkspaceModules())
  try {
    assert.equal(modules.canAccessAdmin.value, false, '未登入即使 level 是 0 仍不開放')
    await wallet.connectWallet()
    for (const [level, admin, count] of [[0, true, 4], [1, false, 4], [2, false, 0], [null, false, 0]]) {
      wallet.userInfo.level = level
      assert.equal(modules.canAccessAdmin.value, admin)
      assert.equal(modules.availableModules.value.length, count + 1)
      for (const module of config.modules) {
        assert.equal(canAccessWorkspaceModule(module, true, {}, config.defaultAccess, level), module.public === true || count === 4)
      }
    }
    wallet.userInfo.level = 1
    wallet.setModuleAccess({ permissions: ['*'], roles: ['admin'] })
    assert.equal(modules.canAccessAdmin.value, false, '模組角色不能繞過管理員 level 判斷')
    modules.openModule('transactionHistory')
    wallet.userInfo.level = null
    assert.equal(modules.activeModule.value, null, '失去帳號權限會關閉已開啟模組')
    wallet.userInfo.level = 0
    await wallet.disconnect()
    assert.equal(modules.canAccessAdmin.value, false)
  } finally { scope.stop() }
})

test('管理員路由守衛擋下訪客與 level 1，僅允許已登入 level 0', async () => {
  setActivePinia(createPinia())
  const wallet = useWalletStore()
  const originals = [globalThis.defineNuxtRouteMiddleware, globalThis.navigateTo]
  globalThis.defineNuxtRouteMiddleware = handler => handler
  globalThis.navigateTo = (path, options) => ({ path, options })
  try {
    const { default: guard } = await jiti.import('../app/middleware/admin.ts')
    assert.equal(guard().path, '/blockMain')
    await wallet.connectWallet()
    assert.equal(guard(), undefined)
    for (const level of [1, 2, null]) {
      wallet.userInfo.level = level
      assert.deepEqual(guard(), { path: '/blockMain', options: { replace: true } })
    }
  } finally {
    for (const [index, key] of ['defineNuxtRouteMiddleware', 'navigateTo'].entries()) {
      if (originals[index] === undefined) delete globalThis[key]
      else globalThis[key] = originals[index]
    }
  }
})

test('Config 註冊三個工作空間功能與 AI 聊天；未登入不可用，登入未提供權限時預設全開', () => {
  assert.deepEqual(ids, ['transactionHistory', 'accountManagement', 'partnerAccounts', 'aiChat', 'accountRegistration'])
  assert.equal(new Set(ids).size, ids.length)
  for (const module of protectedModules) {
    assert.equal(canAccess(module, false, {}, config.defaultAccess), false)
    assert.equal(canAccess(module, true, {}, config.defaultAccess), true)
    assert.equal(canAccess(module, true, {}, 'restricted'), false)
    assert.equal(canAccess({ ...module, enabled: false }, true, { permissions: ['*'] }, 'all'), false)
  }
})

test('明確權限優先於預設全開；空權限不開放，角色與萬用權限依 Config 判斷', () => {
  for (const module of protectedModules) {
    assert.equal(canAccess(module, true, { permissions: [] }, 'all'), false)
    assert.equal(canAccess(module, true, { roles: [] }, 'all'), false)
    assert.equal(canAccess(module, true, { permissions: [...module.permissions] }, 'restricted'), true)
    assert.equal(canAccess(module, true, { roles: ['admin'] }, 'restricted'), true)
    assert.equal(canAccess(module, true, { roles: ['unknown'] }, 'all'), false)
    assert.equal(canAccess(module, true, { permissions: ['*'] }, 'restricted'), true)
  }
  assert.equal(canAccess(config.modules[1], true, { permissions: ['transactions:read'] }, 'all'), false)
  const multi = { ...config.modules[0], permissions: ['one', 'two'] }
  assert.equal(canAccess(multi, true, { permissions: ['one'] }, 'all'), false)
})

test('註冊模組不受登入、level 或權限限制，停用設定仍然生效', async () => {
  const registration = config.modules.find(module => module.id === 'accountRegistration')
  for (const connected of [false, true]) {
    for (const level of [null, 0, 1, 2]) {
      assert.equal(canAccessWorkspaceModule(registration, connected, { permissions: [], roles: [] }, 'restricted', level), true)
    }
  }
  assert.equal(canAccessWorkspaceModule({ ...registration, enabled: false }, false, {}, 'all', null), false)
  setActivePinia(createPinia())
  const wallet = useWalletStore()
  const scope = effectScope()
  const modules = scope.run(() => useWorkspaceModules())
  try {
    assert.equal(modules.openModule('accountRegistration'), true)
    await wallet.connectWallet({ permissions: [] })
    wallet.userInfo.level = null
    await wallet.disconnect()
    assert.equal(modules.activeModule.value.id, 'accountRegistration')
    modules.closeModule()
    assert.equal(modules.activeModule.value, null)
  } finally { scope.stop() }
})

test('登入、切換功能、收回權限、登出與重新登入共用同一套 hook 判斷', async () => {
  setActivePinia(createPinia())
  const wallet = useWalletStore()
  const scope = effectScope()
  const modules = scope.run(() => useWorkspaceModules())
  const second = scope.run(() => useWorkspaceModules())
  try {
    assert.deepEqual(modules.availableModules.value.map(module => module.id), ['accountRegistration'])
    assert.equal(modules.navigationModules.value.length, 4)
    assert.equal(modules.openModule('transactionHistory'), false)
    await wallet.connectWallet()
    assert.deepEqual(modules.availableModules.value.map(module => module.id), ids)
    assert.equal(modules.navigationModules.value.length, 4, '全站模組不加入視窗功能選單')
    assert.deepEqual(modules.globalModules.value.map(module => module.id), ['aiChat'])
    assert.equal(modules.canOpenModule('aiChat'), true)
    assert.equal(modules.openModule('aiChat'), false, '全站模組由全站容器掛載')
    assert.equal(modules.openModule('transactionHistory'), true)
    assert.equal(second.activeModule.value, null, '視窗狀態不跨工作空間共用')
    assert.equal(modules.openModule('accountManagement'), true)
    assert.equal(modules.activeModule.value.id, 'accountManagement')
    const permissions = ['transactions:read']
    wallet.setModuleAccess({ permissions })
    permissions.push('accounts:manage')
    assert.equal(modules.activeModule.value, null, '收回權限立即關閉視窗')
    assert.deepEqual(modules.navigationModules.value.map(module => module.id), ['transactionHistory', 'accountRegistration'])
    assert.equal(modules.openModule('accountManagement'), false)
    assert.equal(modules.openModule('unregistered'), false)
    wallet.setModuleAccess({ permissions: ['accounts:manage'] })
    assert.equal(modules.activeModule.value, null, '恢復權限不會重新開啟舊視窗')
    assert.equal(modules.openModule('accountManagement'), true)
    await wallet.disconnect()
    assert.equal(modules.activeModule.value, null)
    assert.deepEqual(wallet.moduleAccess, {})
    await wallet.connectWallet({ permissions: [] })
    assert.deepEqual(modules.availableModules.value.map(module => module.id), ['accountRegistration'])
    await wallet.disconnect()
    await wallet.connectWallet()
    assert.equal(modules.availableModules.value.length, 5, '重新登入重設上一個使用者的權限')
  } finally {
    scope.stop()
  }
})

test('聊天儲存失敗時保留登入狀態、權限及已開啟功能，成功後一併清除', async () => {
  setActivePinia(createPinia())
  const wallet = useWalletStore()
  const scope = effectScope()
  const modules = scope.run(() => useWorkspaceModules())
  let fail = true
  const unregister = registerChatLogout(async () => { if (fail) throw new Error('save failed') })
  try {
    await wallet.connectWallet({ permissions: ['transactions:read'] })
    modules.openModule('transactionHistory')
    await wallet.disconnect()
    assert.equal(wallet.isConnected, true)
    assert.deepEqual(wallet.moduleAccess.permissions, ['transactions:read'])
    assert.equal(modules.activeModule.value.id, 'transactionHistory')
    fail = false
    await wallet.disconnect()
    assert.equal(wallet.isConnected, false)
    assert.equal(modules.activeModule.value, null)
  } finally {
    unregister()
    scope.stop()
  }
})

// 編譯實際 SFC，以 Vue renderer 驗證延遲掛載與視窗生命週期，不需新增測試套件。
async function withComponent(name, run) {
  const componentUrl = new URL(`../node_modules/.cache/workspace-${name}-${process.pid}.mjs`, import.meta.url)
  const walletUrl = new URL('../app/stores/wallet.ts', import.meta.url)
  const composableUrl = new URL('../app/composables/useWorkspaceModules.ts', import.meta.url)
  const { descriptor } = parse(await readFile(new URL(`../app/components/${name}.vue`, import.meta.url), 'utf8'))
  let source = stripTypeScriptTypes(compileScript(descriptor, { id: name, inlineTemplate: true }).content)
  source = source.replace(/import ['"]\.\.\/css\/[^'"]+['"];?/g, '')
    .replace(/import \{ enterpriseLabel \} from ['"]#shared\/utils\/registration['"];?/, `import { createJiti } from 'jiti'; const { enterpriseLabel } = await createJiti(import.meta.url).import(${JSON.stringify(new URL('../shared/utils/registration.ts', import.meta.url).href)});`)
    .replace(/import \{ useWalletStore \} from ['"]~\/stores\/wallet['"];?/, `import { createJiti } from 'jiti'; const { useWalletStore } = await createJiti(import.meta.url).import(${JSON.stringify(walletUrl.href)});`)
    .replace(/import \{ useWorkspaceModules \} from ['"]\.\.\/composables\/useWorkspaceModules['"];?/, `import { createJiti } from 'jiti'; const { useWorkspaceModules } = await createJiti(import.meta.url).import(${JSON.stringify(composableUrl.href)});`)
  await writeFile(componentUrl, source)
  try {
    await run((await import(componentUrl.href)).default)
  } finally {
    await unlink(componentUrl)
  }
}

function mount(component, props, components = {}) {
  const createNode = type => ({
    type, tagName: type.toUpperCase(), children: [], props: {}, parent: null, text: '',
    addEventListener() {}, removeEventListener() {},
    showModal() { this.open = true }, close() { if (this.open) { this.open = false; this.props.onClose?.() } },
    get options() { const walk = node => node.children.flatMap(child => child.type === 'option' ? [child] : walk(child)); return walk(this) },
  })
  const renderer = createRenderer({
    createElement: createNode,
    createText: text => ({ ...createNode('#text'), text }),
    createComment: text => ({ ...createNode('#comment'), text }),
    setText: (node, text) => { node.text = text },
    setElementText: (node, text) => { node.text = text },
    patchProp: (node, key, prev, value) => { node.props[key] = value; if (key === 'value') { node.value = value; node._value = value } },
    insert(node, parent, anchor) {
      if (node.parent) node.parent.children.splice(node.parent.children.indexOf(node), 1)
      node.parent = parent
      const index = anchor ? parent.children.indexOf(anchor) : -1
      if (index < 0) parent.children.push(node)
      else parent.children.splice(index, 0, node)
    },
    remove(node) {
      if (node.parent) node.parent.children.splice(node.parent.children.indexOf(node), 1)
      node.parent = null
    },
    parentNode: node => node.parent,
    nextSibling: node => node.parent?.children[node.parent.children.indexOf(node) + 1],
    querySelector: () => body,
  })
  const body = createNode('body')
  const root = createNode('root')
  const app = renderer.createApp({ render: () => h(component, props()) })
  app.component('ClientOnly', defineComponent({ setup: (_, { slots }) => () => slots.default?.() }))
  app.component('NexusIcon', defineComponent({ render: () => h('svg') }))
  for (const [name, implementation] of Object.entries(components)) app.component(name, implementation)
  app.use(createPinia())
  app.mount(root)
  const all = (node = body) => [node, ...node.children.flatMap(child => all(child))]
  return { app, all, root, wallet: useWalletStore() }
}

const settle = async () => { for (let i = 0; i < 12; i++) await nextTick() }

test('註冊表單搜尋企業、擋下密碼不符與重複送出，失敗保留內容，成功只在 API 回應後顯示', async () => {
  const original = globalThis.useApiGateway
  const originalFeedback = globalThis.useFeedback
  const feedback = createFeedbackService()
  globalThis.useFeedback = () => feedback
  const originalDocument = globalThis.document
  globalThis.document = { activeElement: null }
  const enterprises = [
    { enterprises_name: '測試企業甲', enterprises_number: '12345678' },
    { enterprises_name: '測試企業乙', enterprises_number: '87654321' },
  ]
  let sends = 0
  let resolveRequest
  let rejectRequest
  globalThis.useApiGateway = () => ({
    async call(request) {
      if (request.module === 'registrationEnterprises') return enterprises
      assert.equal('certification' in request.params, false, '表單 POST 不傳遞認證狀態')
      sends++
      return new Promise((resolve, reject) => { resolveRequest = resolve; rejectRequest = reject })
    }
  })
  try {
    await withComponent('AccountRegistrationModal', async Registration => {
      let closed = 0
      const mounted = mount(Registration, () => ({ isOpen: true, onClose: () => { closed++ } }))
      const find = id => mounted.all().find(node => node.props.id === id)
      const input = async (id, value) => { find(id).props['onUpdate:modelValue'](value); await nextTick() }
      const submit = () => mounted.all().find(node => node.type === 'form').props.onSubmit({ preventDefault() {} })
      try {
        await settle()
        assert.equal(mounted.all().find(node => node.type === 'dialog').open, true)
        await input('registration-company-search', '8765')
        assert.equal(mounted.all().filter(node => node.type === 'option').length, 2)
        await input('registration-company', '測試企業乙 / 87654321')
        await input('registration-company-search', '找不到')
        const select = find('registration-company')
        assert.equal(select.options[select.selectedIndex].value, '測試企業乙 / 87654321')
        await input('registration-account', 'new-user')
        await input('registration-password', 'secure-password')
        await input('registration-confirm-password', 'different-password')
        await input('registration-mail', 'user@example.com')
        await input('registration-phone', '0912345678')
        await input('registration-address', '測試地址')
        await submit()
        assert.equal(sends, 0)
        assert.equal(feedback.current.value.variant, 'error')
        feedback.dismiss(feedback.current.value.id)
        await input('registration-confirm-password', 'secure-password')
        const first = submit()
        await nextTick()
        await submit()
        assert.equal(sends, 1)
        assert.equal(mounted.all().find(node => node.type === 'fieldset').props.disabled, true)
        rejectRequest({ statusCode: 409, code: 14002, data: { code: 14002, message: '此帳號已註冊' } })
        await first
        await nextTick()
        assert.ok(mounted.all().some(node => node.props.role === 'alert' && node.text === '此帳號已註冊'))
        assert.equal(find('registration-account').value, 'new-user')
        assert.equal(closed, 0)
        assert.equal(feedback.current.value.variant, 'error')
        assert.equal(feedback.current.value.code, 14002)
        feedback.dismiss(feedback.current.value.id)
        const second = submit()
        resolveRequest({ code: 14002, message: '此帳號已存在', data: null })
        await second
        await nextTick()
        assert.equal(closed, 0, 'HTTP 成功但業務碼失敗仍保留表單')
        assert.equal(feedback.current.value.variant, 'error')
        feedback.dismiss(feedback.current.value.id)
        const third = submit()
        resolveRequest({ code: 12000, message: '註冊成功', data: { id: 10, account: 'verified-user', certification: false } })
        await third
        await nextTick()
        assert.equal(feedback.current.value.variant, 'success')
        assert.equal(feedback.current.value.greeting, '您好：verified-user', '提示使用回傳帳號')
        assert.equal(feedback.current.value.message, '您的帳號正在審核中，通過時會寄送 Mail 通知。')
        assert.equal(find('registration-password').value, '')
        assert.equal(closed, 1)
      } finally { mounted.app.unmount() }
    })
  } finally {
    if (original === undefined) delete globalThis.useApiGateway
    else globalThis.useApiGateway = original
    globalThis.useFeedback = originalFeedback
    if (originalDocument === undefined) delete globalThis.document
    else globalThis.document = originalDocument
  }
})

test('全站提示依序顯示 Success / Error，Escape 可關閉，輸入視窗回傳確認文字', async () => {
  const originalFeedback = globalThis.useFeedback
  const originalDocument = globalThis.document
  const feedback = createFeedbackService()
  globalThis.useFeedback = () => feedback
  globalThis.document = { activeElement: null }
  try {
    await withComponent('AppFeedback', async Feedback => {
      const mounted = mount(Feedback, () => ({}))
      try {
        const first = feedback.success({ title: '註冊成功', greeting: '您好：test-user', message: '正在審核中' })
        const second = feedback.error({ message: '帳號已存在', code: 14002 })
        await settle()
        const dialog = () => mounted.all().find(node => node.type === 'dialog')
        assert.equal(dialog().open, true)
        assert.ok(mounted.all().some(node => node.text === 'Success'))
        assert.ok(mounted.all().some(node => node.text === '您好：test-user'))
        mounted.all().find(node => node.type === 'form').props.onSubmit({ preventDefault() {} })
        await first
        await settle()
        assert.equal(dialog().props.role, 'alertdialog')
        assert.ok(mounted.all().some(node => node.text === 'Error'))
        assert.ok(mounted.all().some(node => node.text.includes('14002')))
        dialog().props.onCancel({ preventDefault() {} })
        await second
        await settle()
        assert.equal(dialog().open, false)
        const prompt = feedback.prompt({ title: '新增功能', message: '功能名稱' })
        await settle()
        mounted.all().find(node => node.type === 'input').props['onUpdate:modelValue']('  測試報表  ')
        await nextTick()
        mounted.all().find(node => node.type === 'form').props.onSubmit({ preventDefault() {} })
        assert.equal(await prompt, '測試報表')
        await settle()
        assert.equal(dialog().open, false)
      } finally { mounted.app.unmount() }
    })
  } finally {
    globalThis.useFeedback = originalFeedback
    if (originalDocument === undefined) delete globalThis.document
    else globalThis.document = originalDocument
  }
})

test('全站容器依 Config 載入 AI 聊天，權限收回時銷毀並保留登出前儲存順序', async () => {
  await withComponent('WorkspaceModuleHost', async Host => {
    await withComponent('WorkspaceGlobalModules', async GlobalModules => {
      const chat = config.modules.find(module => module.id === 'aiChat')
      const originalLoad = chat.load
      let loads = 0
      let destroyed = 0
      const events = []
      const fake = defineComponent({
        props: ['isOpen'],
        setup() {
          const unregister = registerChatLogout(async () => { events.push('save') })
          onUnmounted(() => { unregister(); destroyed++; events.push('unmount') })
          return () => h('div', { 'data-chat': true })
        }
      })
      chat.load = async () => { loads++; return { default: fake } }
      let mounted
      try {
        mounted = mount(GlobalModules, () => ({}), { WorkspaceModuleHost: Host })
        assert.equal(loads, 0, '訪客不載入聊天室')
        mounted.wallet.userInfo.level = 1
        await mounted.wallet.connectWallet()
        await settle()
        assert.equal(loads, 1)
        assert.ok(mounted.all(mounted.root).some(node => node.props['data-chat']))
        mounted.wallet.userInfo.level = 2
        await settle()
        assert.equal(destroyed, 1)
        mounted.wallet.userInfo.level = 0
        await settle()
        assert.equal(loads, 2)
        mounted.wallet.setModuleAccess({ permissions: [] })
        await settle()
        assert.equal(destroyed, 2)
        mounted.wallet.setModuleAccess({ permissions: ['chat:use'] })
        await settle()
        assert.equal(loads, 3)
        events.length = 0
        await mounted.wallet.disconnect()
        await settle()
        assert.deepEqual(events, ['save', 'unmount'], '儲存成功後才移除全站聊天室')
        assert.equal(destroyed, 3)
      } finally {
        mounted?.app.unmount()
        chat.load = originalLoad
      }
    })
  })
})

test('AI 模組傳入真實帳號權限，切換權限時重建對話連線的元件', async () => {
  await withComponent('AiChatModule', async ChatModule => {
    let destroyed = 0
    const Chat = defineComponent({
      props: ['userContext'],
      setup(props) {
        onUnmounted(() => { destroyed++ })
        return () => h('div', {
          'data-level': props.userContext.level,
          'data-account': props.userContext.account,
          'data-wallet': props.userContext.walletAddress
        })
      }
    })
    const mounted = mount(ChatModule, () => ({ isOpen: true }), { LlmChat: Chat })
    try {
      mounted.wallet.userInfo.level = 1
      await mounted.wallet.connectWallet()
      await nextTick()
      const node = mounted.all(mounted.root).find(node => node.props['data-level'] === 1)
      assert.equal(node.props['data-account'], mounted.wallet.userInfo.account)
      assert.equal(node.props['data-wallet'], mounted.wallet.walletAddress)
      const before = destroyed
      mounted.wallet.userInfo.level = 0
      await nextTick()
      assert.equal(destroyed, before + 1)
      assert.ok(mounted.all(mounted.root).some(node => node.props['data-level'] === 0))
    } finally { mounted.app.unmount() }
  })
})

test('模組容器在開啟時才載入元件，關閉時銷毀元件與其子視窗', async () => {
  await withComponent('WorkspaceModuleHost', async Host => {
    let loads = 0
    let destroyed = 0
    const active = ref(null)
    const fake = defineComponent({
      props: ['isOpen'],
      setup(props) {
        onUnmounted(() => { destroyed++ })
        return () => h('div', { 'data-open': props.isOpen }, 'module')
      }
    })
    const module = { ...config.modules[0], load: async () => { loads++; return { default: fake } } }
    const mounted = mount(Host, () => ({ module: active.value }))
    try {
      assert.equal(loads, 0)
      active.value = module
      await settle()
      assert.equal(loads, 1)
      assert.ok(mounted.all(mounted.root).some(node => node.props['data-open'] === true))
      active.value = null
      await settle()
      assert.equal(destroyed, 1)
    } finally { mounted.app.unmount() }
  })
})

test('帳戶模組第一次延遲掛載就帶入個人資料，關閉交易紀錄會清除交易明細', async () => {
  await withComponent('AccountEditModal', async Account => {
    const mounted = mount(Account, () => ({ isOpen: true }))
    try {
      const values = mounted.all().map(node => node.props.value ?? node.value)
      assert.ok(values.includes(mounted.wallet.userInfo.account))
      assert.ok(values.includes(mounted.wallet.userInfo.phone))
      assert.ok(values.includes(mounted.wallet.userInfo.email))
    } finally { mounted.app.unmount() }
  })
  await withComponent('TransactionHistoryModal', async History => {
    const isOpen = ref(true)
    const mounted = mount(History, () => ({ isOpen: isOpen.value }))
    try {
      mounted.all().find(node => node.type === 'tr' && node.props.onClick).props.onClick()
      await nextTick()
      assert.ok(mounted.all().some(node => node.props.id === 'detail-modal'))
      isOpen.value = false
      await nextTick()
      assert.ok(!mounted.all().some(node => node.props.id === 'detail-modal'))
      isOpen.value = true
      await nextTick()
      assert.ok(!mounted.all().some(node => node.props.id === 'detail-modal'))
    } finally { mounted.app.unmount() }
  })
})
