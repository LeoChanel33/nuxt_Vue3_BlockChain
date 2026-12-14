<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useWalletStore } from '~/stores/wallet'
import type { BlockchainBlock } from '../../shared/types/blockchain'
import QueryTransfer from './queryTransfer.vue'
import AccountResModal from './accountResModal.vue'
import '../css/blockMain.css'
import '../css/workspaceMotion.css'

useSeoMeta({
  title: '交易工作空間 — NEXUS',
  description: '集中管理錢包、合作帳戶與交易資訊。'
})
const walletStore = useWalletStore()
const gateway = useApiGateway()
const partnerCompany = ref('')
const senderAccount = ref('')
const receiverAccount = ref('')
const transferAmount = ref<number | null>(null)
const searchHash = ref('')
const showModal = ref(false)
const showAccountEditModal = ref(false)
const showSpecialStoreModal = ref(false)
const showAccountResModal = ref(false)
const receiverValidationMsg = ref('')
const isReceiverValid = ref(false)
const formMessage = ref('')
const preview = ref<HTMLDialogElement>()
const copied = ref(false)
const copyMessage = ref('')
const block = ref<BlockchainBlock | null>(null)
const blockPending = ref(false)
const blockError = ref('')
const queryResult = ref<BlockchainBlock | null>(null)
const queryPending = ref(false)
const queryError = ref('')
const availableVipAccounts = computed(() =>
  walletStore.vipAccounts
    .filter((group) => String(group.companyId) === partnerCompany.value)
    .flatMap((group) =>
      (group.accounts || []).map((account) => ({
        ...account,
        vipName: group.name
      }))
    )
)
const formattedBalance = computed(() =>
  walletStore.balance.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4
  })
)
const accountCount = computed(
  () =>
    walletStore.agreedAccounts.length +
    walletStore.vipAccounts.reduce(
      (count, group) => count + group.accounts.length,
      0
    )
)
const recipientName = computed(
  () =>
    [
      ...walletStore.agreedAccounts,
      ...walletStore.vipAccounts.flatMap((group) => group.accounts)
    ].find(
      (account) =>
        account.address.toLowerCase() ===
        receiverAccount.value.trim().toLowerCase()
    )?.name || '接收帳戶'
)
watch(
  () => walletStore.walletAddress,
  (address) => {
    senderAccount.value = address || ''
  },
  { immediate: true }
)
watch(
  () => walletStore.isConnected,
  (connected) => {
    if (!connected) {
      partnerCompany.value = ''
      receiverAccount.value = ''
      transferAmount.value = null
      formMessage.value = ''
      preview.value?.close()
    }
  }
)
watch(receiverAccount, () => {
  receiverValidationMsg.value = ''
  isReceiverValid.value = false
  formMessage.value = ''
})
watch(partnerCompany, () => {
  receiverAccount.value = ''
})
const handleLogin = async () => {
  await walletStore.connectWallet()
}
const verifyAccount = () => {
  if (!receiverAccount.value.trim()) {
    receiverValidationMsg.value = '請先輸入或選擇接收帳號。'
    isReceiverValid.value = false
    return
  }
  isReceiverValid.value = !![
    ...walletStore.agreedAccounts,
    ...walletStore.vipAccounts.flatMap((group) => group.accounts)
  ].find(
    (account) =>
      account.address.toLowerCase() ===
      receiverAccount.value.trim().toLowerCase()
  )
  receiverValidationMsg.value = isReceiverValid.value
    ? `已核對 · ${recipientName.value}`
    : '此地址不在約定或特約帳戶中，請重新確認。'
}
const executeTransfer = () => {
  formMessage.value = ''
  if (!walletStore.isConnected) {
    formMessage.value = '請先連接錢包。'
    return
  }
  if (!isReceiverValid.value) {
    formMessage.value = '請先驗證接收帳號。'
    return
  }
  if (
    !transferAmount.value ||
    !Number.isFinite(transferAmount.value) ||
    transferAmount.value <= 0
  ) {
    formMessage.value = '請輸入大於 0 的有效轉帳金額。'
    return
  }
  preview.value?.showModal()
}
const copyAddress = async () => {
  copyMessage.value = ''
  try {
    await navigator.clipboard.writeText(walletStore.walletAddress)
    copied.value = true
    copyMessage.value = '錢包地址已複製'
  } catch {
    copyMessage.value = '無法自動複製，請選取下方地址。'
  }
}
async function refreshBlock() {
  if (blockPending.value) return
  blockPending.value = true
  blockError.value = ''
  try {
    block.value = await gateway.call({
      module: 'block',
      params: { blockNumber: 'latest' }
    })
  } catch {
    blockError.value = '暫時無法取得區塊資訊，請稍後重試。'
  } finally {
    blockPending.value = false
  }
}
async function queryBlock() {
  if (queryPending.value) return
  queryError.value = ''
  queryResult.value = null
  const value = searchHash.value.trim()
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(Number(value))) {
    queryError.value = '請輸入有效的區塊編號（0 或正整數）。'
    return
  }
  queryPending.value = true
  try {
    queryResult.value = await gateway.call({
      module: 'block',
      params: { blockNumber: Number(value) }
    })
  } catch {
    queryError.value = '查詢失敗，請稍後重試。'
  } finally {
    queryPending.value = false
  }
}
const handleUserRegister = () => {
  showAccountResModal.value = false
}
const goToTransfer = () => {
  document.querySelector('#transfer-panel')?.scrollIntoView({
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'instant'
      : 'smooth',
    block: 'start'
  })
}
onMounted(refreshBlock)
</script>

<template>
  <div class="blockmain_body workspace">
    <div class="workspace-ambient" aria-hidden="true">
      <WorkspaceBackdrop />
    </div>
    <a class="workspace-skip" href="#workspace-main">跳至交易工作空間</a>
    <aside class="trade-sidebar">
      <AmbientScene variant="lattice" tone="dark" class="sidebar-ambient" />
      <NuxtLink to="/" class="trade-brand" aria-label="NEXUS 首頁"
        ><svg viewBox="0 0 32 36" fill="none" aria-hidden="true">
          <path
            d="M3 31V5L29 31V5M3 18L16 5L29 18L16 31Z"
            stroke="currentColor"
            stroke-width="2.5"
            stroke-linejoin="round"
          /></svg
        ><span>NEXUS<sup>®</sup></span></NuxtLink
      >
      <div class="sidebar-caption">YOUR WORKSPACE</div>
      <nav class="trade-navigation" aria-label="交易平台導覽">
        <a class="is-active" href="#workspace-main" aria-current="page"
          ><NexusIcon name="grid" />總覽<span class="nav-active-dot"
        /></a>
        <button @click="goToTransfer">
          <NexusIcon name="transfer" />資產轉帳
        </button>
        <button :disabled="!walletStore.isConnected" @click="showModal = true">
          <NexusIcon name="history" />交易紀錄
        </button>
        <button
          :disabled="!walletStore.isConnected"
          @click="showAccountEditModal = true"
        >
          <NexusIcon name="wallet" />帳戶管理
        </button>
        <button
          :disabled="!walletStore.isConnected"
          @click="showSpecialStoreModal = true"
        >
          <NexusIcon name="users" />合作帳戶
        </button>
      </nav>
      <div class="sidebar-divider" />
      <NuxtLink to="/blockAdmin" class="sidebar-secondary"
        ><NexusIcon name="shield" :size="18" />管理員入口<NexusIcon
          name="external"
          :size="13"
      /></NuxtLink>
      <NuxtLink to="/" class="sidebar-secondary"
        ><NexusIcon name="external" :size="18" />探索 NEXUS</NuxtLink
      >
      <div class="sidebar-bottom">
        <div class="sidebar-note">
          <span class="sidebar-note-symbol">✳</span
          ><span>Intelligence.<br />Connected.</span>
          <p>智慧與信任，<br />在這裡交會。</p>
        </div>
        <div class="sidebar-profile">
          <span class="profile-avatar">{{
            walletStore.isConnected ? 'N' : 'G'
          }}</span>
          <div>
            <strong>{{
              walletStore.isConnected
                ? walletStore.userInfo.account
                : '訪客工作空間'
            }}</strong><span>{{
              walletStore.isConnected ? '錢包已連接' : '連接錢包以開始'
            }}</span>
          </div>
          <button
            v-if="walletStore.isConnected"
            class="sidebar-logout"
            :disabled="walletStore.logoutPending"
            aria-label="中斷錢包連線"
            @click="walletStore.disconnect()"
          >
            <NexusIcon name="logout" :size="17" />
          </button>
        </div>
      </div>
    </aside>

    <div class="trade-shell">
      <header class="trade-topbar">
        <div class="trade-breadcrumb">
          <span>工作空間</span><NexusIcon name="chevron" :size="12" /><strong
            >總覽</strong
          >
        </div>
        <div class="topbar-actions">
          <span class="workspace-demo"><i />示範工作空間</span>
          <button
            v-if="!walletStore.isConnected"
            class="trade-primary topbar-connect"
            @click="handleLogin"
          >
            <NexusIcon name="wallet" :size="17" />連接錢包</button
          ><span v-else class="connected-pill"
            ><i />{{ walletStore.shortAddress }}</span
          >
        </div>
      </header>
      <main id="workspace-main" class="trade-main">
        <div class="workspace-welcome">
          <div>
            <div class="trade-eyebrow">A CLEARER WAY TO CONNECT</div>
            <h1>每一筆轉移，都從容。</h1>
            <p>你的資產、合作夥伴與鏈上資訊，盡在此處。</p>
          </div>
          <button
            v-if="!walletStore.isConnected"
            class="trade-register"
            @click="showAccountResModal = true"
          >
            建立帳戶<NexusIcon name="plus" :size="16" /></button
          ><button
            v-else
            class="trade-register"
            @click="showAccountEditModal = true"
          >
            管理我的帳戶<NexusIcon name="arrow" :size="16" />
          </button>
        </div>
        <section class="wallet-overview" aria-label="錢包總覽">
          <TradingBackdrop />
          <div class="wallet-overview-shade" />
          <div class="wallet-hero-content">
            <span class="wallet-caption"
              ><NexusIcon name="wallet" :size="17" />可用資產<span
                class="wallet-demo-label"
                >DEMO WALLET</span
              ></span
            >
            <div class="wallet-balance">
              {{ walletStore.isConnected ? formattedBalance : '—'
              }}<span>CORE</span>
            </div>
            <div class="wallet-address-row">
              <span>{{
                walletStore.isConnected
                  ? walletStore.shortAddress
                  : '連接錢包，開啟你的工作空間'
              }}</span><button
                v-if="walletStore.isConnected"
                :aria-label="copied ? '再次複製錢包地址' : '複製錢包地址'"
                @click="copyAddress"
              >
                <NexusIcon :name="copied ? 'check' : 'copy'" :size="14" />
              </button>
            </div>
            <div class="wallet-hero-actions">
              <button
                class="wallet-transfer-link"
                @click="
                  walletStore.isConnected ? goToTransfer() : handleLogin()
                "
              >
                {{ walletStore.isConnected ? '開始轉帳' : '連接錢包'
                }}<NexusIcon name="arrow" :size="17" /></button
              ><button
                v-if="walletStore.isConnected"
                class="wallet-history-link"
                @click="showModal = true"
              >
                查看交易紀錄<NexusIcon name="external" :size="13" />
              </button>
            </div>
            <p v-if="copyMessage" class="wallet-copy-message" role="status">
              {{ copyMessage }}
            </p>
            <code v-if="copyMessage && !copied" class="wallet-full-address">{{
              walletStore.walletAddress
            }}</code>
          </div>
          <div class="wallet-art-label" aria-hidden="true">
            <span>CONNECTED ASSETS</span><span>AI × BLOCKCHAIN</span>
          </div>
        </section>
        <div class="workspace-metrics">
          <div class="metric">
            <span class="metric-icon"><NexusIcon name="shield" /></span>
            <div>
              <span>錢包狀態</span
              ><strong :class="{ 'metric-connected': walletStore.isConnected }"
                >{{ walletStore.isConnected ? '已連接' : '尚未連接'
                }}<i v-if="walletStore.isConnected"
              /></strong>
            </div>
            <span class="metric-detail">{{
              walletStore.isConnected ? 'READY TO EXPLORE' : 'CONNECT TO START'
            }}</span>
          </div>
          <div class="metric">
            <span class="metric-icon"><NexusIcon name="users" /></span>
            <div>
              <span>合作夥伴</span
              ><strong
                >{{
                  walletStore.isConnected
                    ? String(walletStore.companies.length).padStart(2, '0')
                    : '—'
                }}<small>家公司</small></strong
              >
            </div>
            <span class="metric-detail">YOUR CONNECTIONS</span>
          </div>
          <div class="metric">
            <span class="metric-icon"><NexusIcon name="wallet" /></span>
            <div>
              <span>已整理帳戶</span
              ><strong
                >{{
                  walletStore.isConnected
                    ? String(accountCount).padStart(2, '0')
                    : '—'
                }}<small>個帳戶</small></strong
              >
            </div>
            <span class="metric-detail">TRUSTED RECIPIENTS</span>
          </div>
        </div>
        <div class="trade-content-grid">
          <section
            id="transfer-panel"
            class="trade-panel transfer-panel"
            aria-labelledby="transfer-title"
          >
            <AmbientScene variant="contours" class="panel-ambient" />
            <div class="panel-heading">
              <div>
                <span class="trade-eyebrow">MOVE WITH CONFIDENCE</span>
                <h2 id="transfer-title">資產轉帳</h2>
              </div>
              <span class="panel-icon"><NexusIcon name="transfer" /></span>
            </div>
            <div class="transfer-steps">
              <span class="step-current"><b>1</b>選擇帳戶</span><i /><span
                ><b>2</b>填寫金額</span
              ><i /><span><b>3</b>核對資訊</span>
            </div>
            <div v-if="!walletStore.isConnected" class="wallet-connect-notice">
              <NexusIcon name="wallet" :size="17" /><span
                >連接錢包後，即可選擇帳戶與填寫轉帳資訊。</span
              ><button @click="handleLogin">
                連接<NexusIcon name="arrow" :size="14" />
              </button>
            </div>
            <form
              class="trade-transfer-form"
              novalidate
              @submit.prevent="executeTransfer"
            >
              <fieldset :disabled="!walletStore.isConnected">
                <legend class="trade-sr-only">轉帳資訊</legend>
                <div class="trade-form-row">
                  <div class="trade-field">
                    <label for="company-select"
                      >合作公司<span>PARTNER</span></label
                    ><select id="company-select" v-model="partnerCompany">
                      <option value="">選擇合作夥伴</option>
                      <option
                        v-for="company in walletStore.companies"
                        :key="company.id"
                        :value="company.id"
                      >
                        {{ company.name }}
                      </option>
                    </select>
                  </div>
                  <div class="trade-field">
                    <label for="friend-select"
                      >特約帳戶<span>RECIPIENT</span></label
                    ><select
                      id="friend-select"
                      v-model="receiverAccount"
                      :disabled="!partnerCompany"
                    >
                      <option value="">
                        {{
                          partnerCompany ? '選擇收款帳戶' : '請先選擇合作公司'
                        }}
                      </option>
                      <option
                        v-for="account in availableVipAccounts"
                        :key="account.address"
                        :value="account.address"
                      >
                        {{ account.name }}
                      </option>
                    </select>
                  </div>
                </div>
                <div class="trade-field">
                  <label for="sender-account">發送帳號<span>FROM</span></label>
                  <div class="trade-address-field">
                    <NexusIcon name="wallet" :size="16" /><input
                      id="sender-account"
                      :value="walletStore.isConnected ? senderAccount : ''"
                      placeholder="連接後自動帶入錢包地址"
                      readonly
                    />
                  </div>
                </div>
                <div class="trade-field">
                  <label for="receiver-account">接收帳號<span>TO</span></label>
                  <div
                    class="trade-recipient-field"
                    :class="{ 'is-verified': isReceiverValid }"
                  >
                    <input
                      id="receiver-account"
                      v-model="receiverAccount"
                      placeholder="輸入地址，或從上方帳戶選取"
                      :aria-invalid="
                        !!receiverValidationMsg && !isReceiverValid
                      "
                      aria-describedby="receiver-validation"
                      autocomplete="off"
                      spellcheck="false"
                    /><button type="button" @click="verifyAccount">
                      <NexusIcon
                        :name="isReceiverValid ? 'check' : 'shield'"
                        :size="14"
                      />{{ isReceiverValid ? '已驗證' : '驗證帳號' }}
                    </button>
                  </div>
                  <p
                    id="receiver-validation"
                    class="field-feedback"
                    :class="{ 'is-error': !isReceiverValid }"
                    role="status"
                  >
                    {{ receiverValidationMsg }}
                  </p>
                </div>
                <div class="trade-field">
                  <label for="amount">轉帳金額<span>AMOUNT</span></label>
                  <div class="trade-amount-field">
                    <input
                      id="amount"
                      v-model.number="transferAmount"
                      type="number"
                      inputmode="decimal"
                      placeholder="0.00"
                      min="0.0001"
                      step="0.0001"
                    /><span class="currency-label"
                      ><NexusIcon name="diamond" :size="16" />CORE</span
                    >
                  </div>
                  <div class="amount-available">
                    可用餘額<span
                      >{{
                        walletStore.isConnected ? formattedBalance : '—'
                      }}
                      CORE</span
                    >
                  </div>
                </div>
                <p v-if="formMessage" class="form-error" role="alert">
                  {{ formMessage }}
                </p>
                <button
                  id="transfer-btn"
                  class="trade-primary trade-transfer-submit"
                  type="submit"
                >
                  預覽轉帳<NexusIcon name="arrow" :size="18" />
                </button>
              </fieldset>
              <p class="transfer-disclaimer">
                <NexusIcon
                  name="shield"
                  :size="13"
                />示範轉帳預覽，不會送出鏈上交易。
              </p>
            </form>
          </section>
          <div class="trade-right-column">
            <section
              class="trade-panel block-panel"
              aria-labelledby="block-title"
            >
              <div class="panel-heading">
                <div>
                  <span class="trade-eyebrow">ON-CHAIN EXPLORER</span>
                  <h2 id="block-title">區塊概覽</h2>
                </div>
                <button
                  class="panel-refresh"
                  :disabled="blockPending"
                  aria-label="重新整理區塊資訊"
                  @click="refreshBlock"
                >
                  <NexusIcon name="refresh" :size="17" />
                </button>
              </div>
              <div class="block-illustration" aria-hidden="true">
                <div class="block-cube block-cube-one" />
                <div class="block-cube block-cube-two" />
                <div class="block-cube block-cube-three" />
                <span class="cube-connector" />
              </div>
              <div class="block-number">
                <span
                  >區塊編號 <span class="block-demo-tag">示範資料</span></span
                ><strong>{{
                  block ? `#${block.number.toLocaleString('en-US')}` : '—'
                }}</strong>
              </div>
              <dl class="block-details">
                <div>
                  <dt>區塊交易數</dt>
                  <dd>{{ block?.transactionCount ?? '—' }}<span>筆</span></dd>
                </div>
                <div>
                  <dt>區塊雜湊</dt>
                  <dd class="block-hash" :title="block?.hash">
                    {{
                      block
                        ? `${block.hash.slice(0, 8)}…${block.hash.slice(-6)}`
                        : '—'
                    }}
                  </dd>
                </div>
              </dl>
              <p v-if="blockError" class="form-error" role="alert">
                {{ blockError }}
              </p>
              <span v-else class="block-source-note">{{
                blockPending
                  ? '正在取得區塊資料…'
                  : '依需求更新 · 非即時主網資料'
              }}</span>
            </section>
            <section class="workspace-inspiration">
              <AmbientScene variant="orbits" tone="dark" />
              <div>
                <span class="inspiration-star">✳</span
                ><span class="trade-eyebrow">CONNECTED BY TRUST</span>
                <h3>好的連結，<br />讓每一步更清楚。</h3>
                <NuxtLink to="/"
                  >探索 AI × Ethereum<NexusIcon name="external" :size="13"
                /></NuxtLink>
              </div>
            </section>
          </div>
        </div>
        <section
          class="trade-panel explorer-panel"
          aria-labelledby="explorer-title"
        >
          <AmbientScene variant="circuit" class="panel-ambient" />
          <div class="explorer-heading">
            <div class="panel-heading">
              <span class="panel-icon"><NexusIcon name="search" /></span>
              <div>
                <h2 id="explorer-title">探索區塊資訊</h2>
                <p>透過區塊編號，找到你要的資訊。</p>
              </div>
            </div>
            <span class="block-demo-tag">BLOCK EXPLORER</span>
          </div>
          <form class="explorer-form" @submit.prevent="queryBlock">
            <div>
              <NexusIcon name="search" :size="18" /><label
                class="trade-sr-only"
                for="query-input"
                >區塊編號</label
              ><input
                id="query-input"
                v-model="searchHash"
                placeholder="輸入區塊編號，例如 123456"
                inputmode="numeric"
              />
            </div>
            <button class="trade-primary" :disabled="queryPending">
              {{ queryPending ? '查詢中…' : '查詢區塊'
              }}<NexusIcon name="arrow" :size="16" />
            </button>
          </form>
          <p v-if="queryError" class="form-error" role="alert">
            {{ queryError }}
          </p>
          <div v-if="queryResult" class="explorer-result" role="status">
            <span
              >區塊 <strong>#{{ queryResult.number }}</strong></span
            ><span>{{ queryResult.transactionCount }} 筆交易</span
            ><code>{{ queryResult.hash }}</code
            ><span class="block-demo-tag">示範資料</span>
          </div>
        </section>
        <footer class="trade-footer">
          <span>© {{ new Date().getFullYear() }} NEXUS</span
          ><span>INTELLIGENCE. CONNECTED BY TRUST.</span
          ><NuxtLink to="/"
            >回到介紹頁<NexusIcon name="external" :size="12"
          /></NuxtLink>
        </footer>
      </main>
    </div>
    <QueryTransfer :isOpen="showModal" @close="showModal = false" />
    <AccountEditModal
      :isOpen="showAccountEditModal"
      @close="showAccountEditModal = false"
    />
    <SpecialStoreModal
      :isOpen="showSpecialStoreModal"
      @close="showSpecialStoreModal = false"
    />
    <AccountResModal
      v-model:isVisible="showAccountResModal"
      @register="handleUserRegister"
    />
    <dialog
      ref="preview"
      class="trade-preview"
      aria-labelledby="preview-title"
      @click="
        (event) => {
          if (event.target === preview) preview?.close()
        }
      "
    >
      <div class="preview-heading">
        <span class="panel-icon"><NexusIcon name="transfer" /></span
        ><button
          class="preview-close"
          aria-label="關閉轉帳預覽"
          @click="preview?.close()"
        >
          <NexusIcon name="close" :size="20" />
        </button>
      </div>
      <span class="trade-eyebrow">REVIEW YOUR TRANSFER</span>
      <h2 id="preview-title">確認每個細節。</h2>
      <p>這是轉帳資訊預覽，不會送出鏈上交易。</p>
      <strong class="preview-amount"
        >{{ transferAmount }}<span>CORE</span></strong
      >
      <dl>
        <div>
          <dt>發送帳號</dt>
          <dd>{{ senderAccount }}</dd>
        </div>
        <div>
          <dt>接收帳號 · {{ recipientName }}</dt>
          <dd>{{ receiverAccount.trim() }}</dd>
        </div>
      </dl>
      <button class="trade-primary" @click="preview?.close()">
        返回工作空間<NexusIcon name="arrow" :size="17" />
      </button>
    </dialog>
  </div>
</template>
