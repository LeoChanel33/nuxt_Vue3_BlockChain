<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { enterpriseLabel } from '#shared/utils/registration'
import type { EnterpriseOption } from '../../shared/types/registration'
import '../css/accountResModal.css'

const props = defineProps<{ isOpen: boolean }>()
const emit = defineEmits<{ close: [] }>()
const gateway = useApiGateway()
const feedback = useFeedback()
const dialog = ref<HTMLDialogElement>()
const form = ref({ account: '', password: '', confirmPassword: '', mail: '', phone: '', address: '', main_company: '' })
const enterprises = ref<EnterpriseOption[]>([])
const search = ref('')
const loading = ref(false)
const pending = ref(false)
const error = ref('')
const enterpriseError = ref('')
const filteredEnterprises = computed(() => {
  const term = search.value.trim().toLocaleLowerCase()
  return enterprises.value.filter(enterprise => enterpriseLabel(enterprise).toLocaleLowerCase().includes(term))
})
const selectionOutsideResults = computed(() => form.value.main_company &&
  !filteredEnterprises.value.some(enterprise => enterpriseLabel(enterprise) === form.value.main_company))

async function loadEnterprises() {
  loading.value = true
  enterpriseError.value = ''
  try {
    enterprises.value = await gateway.call({ module: 'registrationEnterprises', params: {} })
  } catch {
    enterpriseError.value = '企業清單載入失敗，請重新載入。'
    void feedback.error({ title: '企業清單載入失敗', message: enterpriseError.value })
  } finally {
    loading.value = false
  }
}

function close() {
  if (!pending.value) dialog.value?.close()
}

function showError(message: string, code?: number) {
  error.value = message
  void feedback.error({ title: '註冊未完成', message, code })
}

function onBackdropClick(event: MouseEvent) {
  if (event.target !== dialog.value || !dialog.value) return
  const bounds = dialog.value.getBoundingClientRect()
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) close()
}

async function submit() {
  if (pending.value || loading.value || enterpriseError.value) return
  error.value = ''
  if (form.value.password !== form.value.confirmPassword) {
    showError('兩次輸入的密碼不一致，請重新確認。')
    return
  }
  if (!enterprises.value.some(enterprise => enterpriseLabel(enterprise) === form.value.main_company)) {
    showError('請從清單選擇所屬企業。')
    return
  }
  pending.value = true
  try {
    const result = await gateway.call({
      module: 'registration',
      params: {
        account: form.value.account.trim(), password: form.value.password,
        mail: form.value.mail.trim(), phone: form.value.phone.trim(), address: form.value.address.trim(),
        main_company: form.value.main_company,
      },
    })
    if (result.code !== 12000 || !result.data?.account || result.data.certification !== false) {
      showError(result.message || '註冊未完成，請確認資料後再試。', result.code)
      return
    }
    form.value.password = ''
    form.value.confirmPassword = ''
    emit('close')
    void feedback.success({
      title: '帳號註冊成功',
      greeting: `您好：${result.data.account}`,
      message: '您的帳號正在審核中，通過時會寄送 Mail 通知。',
      confirmLabel: '返回工作空間',
    })
  } catch (cause) {
    const failure = cause as { code?: number; data?: { message?: string; code?: number }; statusCode?: number; status?: number }
    const status = failure.statusCode ?? failure.status
    const message = [400, 409, 422, 429, 502, 503].includes(status ?? 0)
      ? failure.data?.message || '註冊失敗，請確認資料後再試。'
      : '註冊失敗，請稍後再試。'
    showError(message, failure.code ?? failure.data?.code)
  } finally {
    pending.value = false
  }
}

watch(() => props.isOpen, open => {
  if (open && !dialog.value?.open) dialog.value?.showModal()
  else if (!open) dialog.value?.close()
})
onMounted(() => {
  if (props.isOpen) dialog.value?.showModal()
  void loadEnterprises()
})
onBeforeUnmount(() => dialog.value?.close())
</script>

<template>
  <Teleport to="body">
    <dialog
      ref="dialog"
      class="acc-res-modal-content registration-dialog"
      aria-labelledby="registration-title"
      aria-describedby="registration-description"
      :aria-busy="pending"
      @close="emit('close')"
      @cancel="pending && $event.preventDefault()"
      @click="onBackdropClick"
    >
      <button class="registration-close" type="button" aria-label="關閉註冊表單" :disabled="pending" @click="close">
        <NexusIcon name="close" :size="20" />
      </button>
      <div class="acc-res-brand"><NexusIcon name="users" :size="24" /><span>NEXUS<span class="acc-res-brand-dot">®</span></span></div>
      <span class="acc-res-eyebrow">CREATE YOUR ACCOUNT</span>
      <h2 id="registration-title">註冊帳號</h2>
      <p id="registration-description" class="acc-res-intro">填寫帳號資料，建立你的鏈上工作空間。</p>

      <form @submit.prevent="submit">
        <fieldset :disabled="pending">
          <legend class="registration-sr-only">註冊帳號資料</legend>
          <div class="registration-grid">
            <div class="acc-res-form-group">
              <label for="registration-account">帳號</label>
              <input id="registration-account" v-model="form.account" autocomplete="username" maxlength="255" required placeholder="請輸入帳號" autofocus />
            </div>
            <div class="acc-res-form-group">
              <label for="registration-mail">電子郵件</label>
              <input id="registration-mail" v-model="form.mail" type="email" autocomplete="email" maxlength="255" required placeholder="name@example.com" />
            </div>
            <div class="acc-res-form-group">
              <label for="registration-password">密碼</label>
              <input id="registration-password" v-model="form.password" type="password" autocomplete="new-password" minlength="8" maxlength="128" required placeholder="請輸入 8 至 128 字密碼" />
            </div>
            <div class="acc-res-form-group">
              <label for="registration-confirm-password">確認密碼</label>
              <input id="registration-confirm-password" v-model="form.confirmPassword" type="password" autocomplete="new-password" minlength="8" maxlength="128" required placeholder="請再次輸入密碼" />
            </div>
            <div class="acc-res-form-group">
              <label for="registration-phone">聯絡電話</label>
              <input id="registration-phone" v-model="form.phone" type="tel" autocomplete="tel" maxlength="255" required placeholder="請輸入聯絡電話" />
            </div>
            <div class="acc-res-form-group">
              <label for="registration-address">通訊地址</label>
              <input id="registration-address" v-model="form.address" autocomplete="street-address" maxlength="255" required placeholder="請輸入通訊地址" />
            </div>
          </div>
          <div class="registration-company">
            <div class="acc-res-form-group">
              <label for="registration-company-search">快速搜尋企業</label>
              <input id="registration-company-search" v-model="search" type="search" placeholder="輸入企業名稱或編號" aria-controls="registration-company" />
            </div>
            <div class="acc-res-form-group">
              <label for="registration-company">所屬企業</label>
              <select id="registration-company" v-model="form.main_company" :disabled="loading || !!enterpriseError" required aria-describedby="registration-company-status">
                <option value="" disabled>{{ loading ? '正在載入企業清單…' : '請選擇所屬企業' }}</option>
                <option v-if="selectionOutsideResults" :value="form.main_company">{{ form.main_company }}（目前選擇）</option>
                <option v-for="enterprise in filteredEnterprises" :key="enterprise.enterprises_number" :value="enterpriseLabel(enterprise)">{{ enterpriseLabel(enterprise) }}</option>
              </select>
              <p id="registration-company-status" class="registration-hint" role="status">{{ loading ? '正在載入…' : filteredEnterprises.length ? `共 ${filteredEnterprises.length} 家企業符合搜尋` : '沒有符合的企業，請調整搜尋條件。' }}</p>
              <p v-if="enterpriseError" class="registration-error" role="alert">{{ enterpriseError }} <button type="button" @click="loadEnterprises">重新載入</button></p>
            </div>
          </div>
          <p class="registration-hint">新帳號預設為待認證，註冊後由管理員進行認證。</p>
          <p v-if="error" class="registration-error" role="alert">{{ error }}</p>
          <div class="acc-res-modal-actions">
            <button type="button" class="acc-res-btn-cancel" @click="close">取消</button>
            <button type="submit" class="acc-res-btn-submit" :disabled="loading || !!enterpriseError || !enterprises.length">{{ pending ? '註冊中…' : '註冊帳號' }}</button>
          </div>
        </fieldset>
      </form>
    </dialog>
  </Teleport>
</template>

<style scoped>
.registration-dialog { position: fixed; margin: auto; width: calc(100% - 32px); max-width: 680px; max-height: calc(100dvh - 32px); padding: 32px; font-family: 'DM Sans', 'Noto Sans TC', sans-serif; }
.registration-dialog::backdrop { background: rgba(16, 47, 40, .65); backdrop-filter: blur(4px); }
.registration-dialog *, .registration-dialog *::before, .registration-dialog *::after { box-sizing: border-box; }
.registration-close { position: absolute; top: 16px; right: 16px; display: grid; place-items: center; padding: 6px; border: 0; border-radius: 6px; background: #f5f6f2; color: #59685a; cursor: pointer; }
fieldset { min-width: 0; padding: 0; margin: 0; border: 0; }
.registration-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 18px; }
.registration-company { padding: 18px 18px 2px; margin-bottom: 16px; border: 1px solid #e1e6db; border-radius: 10px; background: #f5f6f2; }
select { width: 100%; padding: 12px 14px; border: 1px solid #d9ded3; border-radius: 7px; background: #fafbf7; color: #183d35; font: inherit; font-size: .9rem; }
select:focus-visible { outline: 2px solid #64824b; outline-offset: 3px; }
.registration-hint { margin: 8px 0 0; color: #737c71; font-size: 12px; line-height: 1.7; }
.registration-error { padding: 12px; background: #fff1eb; color: #973d26; border-radius: 7px; font-size: 13px; line-height: 1.7; }
.registration-error button { color: inherit; cursor: pointer; }
button:disabled, fieldset:disabled button { cursor: wait; opacity: .6; }
.registration-sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (max-width: 520px) { .registration-dialog { padding: 28px 20px 20px; } .registration-grid { grid-template-columns: 1fr; } .registration-company { padding: 14px 12px 2px; } }
</style>
