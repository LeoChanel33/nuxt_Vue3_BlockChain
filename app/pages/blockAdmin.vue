<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { useWalletStore } from '~/stores/wallet';
import '../css/blockAdmin.css';
import '../css/adminMotion.css';
const feedback = useFeedback()
const wallet = useWalletStore();
const gateway = useApiGateway();
const adminIdentity = ref(null);
const credentials = ref({ account: wallet.userInfo.account, password: '' });
const loginPending = ref(false);
const listPending = ref(false);
const adminVerified = computed(() => !!adminIdentity.value);


definePageMeta({ middleware: 'admin' });
const { canAccessAdmin } = useWorkspaceModules();
const isModalOpen = ref(false);
watch(canAccessAdmin, (allowed) => {
  if (!allowed) {
    isModalOpen.value = false;
    void navigateTo('/blockMain', { replace: true });
  }
});
const currentPage = ref(1);
const filterDate = ref('');

// Log 查詢相關
const logStartDate = ref('2026-01-01');
const logEndDate = ref('2026-01-15');
const selectedLogType = ref('transfer');
const logContent = ref('// System initialized...\n// Waiting for fetch command...');

// 右上角功能按鈕
const actionButtons = ref([{ label: '導出 CSV' }, { label: '清空快取' }]);
const handleAction = (label) => void feedback.info('觸發功能: ' + label);
const addNewAction = async () => {
  const name = await feedback.prompt({ title: '新增功能', message: '請輸入新功能名稱', placeholder: '例如：匯出報表' });
  if (name) actionButtons.value.push({ label: name });
};

// 列表數據
const userList = ref([]);
const totalPages = computed(() => Math.max(1, Math.ceil(userList.value.length / 10)));
const paginatedUsers = computed(() => userList.value.slice((currentPage.value - 1) * 10, currentPage.value * 10));

function acceptAdmin(admin) {
  adminIdentity.value = admin;
  wallet.userInfo = { ...wallet.userInfo, account: admin.account, level: admin.level, hashKey: admin.hashKey };
}
function showApiError(error, title) {
  void feedback.error({ title, message: error.data?.message || '服務暫時無法使用，請稍後再試。', code: error.code ?? error.data?.code });
}
async function loadPendingClients() {
  if (!adminVerified.value || listPending.value) return;
  listPending.value = true;
  try {
    const result = await gateway.call({ module: 'pendingClients', params: {
      admin: { ...adminIdentity.value, account: wallet.userInfo.account, level: wallet.userInfo.level ?? -1, hashKey: wallet.userInfo.hashKey },
      date: filterDate.value || undefined,
    } });
    if (result.code !== 14010 || !Array.isArray(result.data)) throw { data: { message: result.message }, code: result.code };
    userList.value = result.data.map(client => ({
      id: client.id, address: client.account, date: client.createDate || '尚無日期', email: client.mail || '—',
      reason: `所屬企業：${client.mainCompany || '—'}\n聯絡電話：${client.phone || '—'}\n通訊地址：${client.address || '—'}`,
    }));
    currentPage.value = 1;
  } catch (error) {
    userList.value = [];
    if ([401, 403].includes(error.statusCode)) { adminIdentity.value = null; wallet.userInfo.hashKey = ''; }
    showApiError(error, '待審核帳號讀取失敗');
  } finally { listPending.value = false; }
}
async function verifyAdmin() {
  if (loginPending.value) return;
  loginPending.value = true;
  try {
    const result = await gateway.call({ module: 'adminLogin', params: { account: credentials.value.account.trim(), password: credentials.value.password } });
    if (result.code !== 14100 || !result.data || result.data.level !== 0) throw { code: result.code, data: { message: result.message } };
    acceptAdmin(result.data);
    credentials.value.password = '';
    await loadPendingClients();
  } catch (error) { showApiError(error, '管理員驗證失敗'); }
  finally { loginPending.value = false; }
}
onMounted(async () => {
  try {
    const result = await gateway.call({ module: 'adminSession', params: {} });
    if (result.code === 14100 && result.data?.level === 0) { acceptAdmin(result.data); await loadPendingClients(); }
  } catch { /* 首次進入或憑證到期時顯示帳密驗證表單。 */ }
});

const activeUser = ref({});
const openDetails = (u) => { 
  activeUser.value = u; 
  isModalOpen.value = true; 
};
const closeModal = () => { 
  isModalOpen.value = false; 
};
const processReview = (a) => { 
  void feedback.info('已執行: ' + a);
  closeModal(); 
};

const applyFilter = () => loadPendingClients();
const fetchAllApplications = () => { filterDate.value = ''; return loadPendingClients(); };

const fetchLogs = () => { 
  logContent.value = `// Fetching: ${selectedLogType.value}\n// Period: ${logStartDate.value} ~ ${logEndDate.value}\n// Success at ` + new Date().toLocaleTimeString(); 
};

const prevPage = () => { if(currentPage.value > 1) currentPage.value--; };
const nextPage = () => { if(currentPage.value < totalPages.value) currentPage.value++; };
const batchAction = (a) => void feedback.info('批次操作: ' + a);
</script>


<template>
  <div v-if="canAccessAdmin" class="ba-body">
    <div class="ba-ambient" aria-hidden="true"><WorkspaceBackdrop /></div>
    <div class="ba-root">
      <header class="ba-topbar">
        <NuxtLink to="/" class="ba-brand" aria-label="返回 NEXUS 介紹頁">
          <svg class="ba-brand-mark" viewBox="0 0 32 36" fill="none" aria-hidden="true"><path d="M3 31V5L29 31V5M3 18L16 5L29 18L16 31Z" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" /></svg>
          <span>NEXUS<span class="ba-brand-dot">®</span></span>
        </NuxtLink>
        <span class="ba-topbar-label">ADMIN WORKSPACE</span>
        <NuxtLink to="/blockMain" class="ba-back-nav">返回交易主頁 <span aria-hidden="true">↗</span></NuxtLink>
      </header>
      <div class="ba-main-container">
        <div class="ba-card">
          <header class="ba-header">
            <AmbientScene variant="orbits" class="ba-header-ambient" />
            <div class="ba-header-left">
              <span class="ba-eyebrow">ADMINISTRATION / 01</span>
              <h1 class="ba-title">系統管理員控制台</h1>
              <p class="ba-warning-text">高權限存取：此介面操作將直接影響系統狀態，請謹慎。</p>
            </div>
            <div class="ba-header-right">
              <div class="ba-dynamic-actions">
                <button v-for="(btn, index) in actionButtons" :key="index" class="ba-btn-mini" @click="handleAction(btn.label)">
                  {{ btn.label }}
                </button>
                <button class="ba-btn-mini-add" @click="addNewAction">+ 新增功能</button>
              </div>
            </div>
          </header>

          <section class="ba-content-section">
            <form v-if="!adminVerified" class="ba-admin-verification" @submit.prevent="verifyAdmin">
              <h3>管理員帳號驗證</h3>
              <p>請先驗證管理員帳號，再讀取待審核申請。</p>
              <div class="ba-admin-fields">
                <label>管理員帳號<input v-model="credentials.account" class="ba-input-native" autocomplete="username" maxlength="255" required :disabled="loginPending"></label>
                <label>密碼<input v-model="credentials.password" class="ba-input-native" type="password" autocomplete="current-password" maxlength="1024" required :disabled="loginPending"></label>
                <button class="ba-btn ba-btn-success" :disabled="loginPending">{{ loginPending ? '驗證中…' : '驗證並帶出資料' }}</button>
              </div>
            </form>
            <p v-else class="ba-admin-verified" role="status">已驗證管理員：{{ adminIdentity.account }}</p>
            <h3 class="ba-sub-title">待審核帳號 <span>第 {{ currentPage }} 頁 / 共 {{ totalPages }} 頁</span></h3>
            
            <div class="ba-toolbar">
              <div class="ba-filter-unit">
                <label class="ba-label">按申請日期篩選:</label>
                <input type="date" v-model="filterDate" class="ba-input-native">
              </div>
              <div class="ba-toolbar-actions">
                <button class="ba-btn ba-btn-warn" :disabled="!adminVerified || listPending" @click="applyFilter">套用篩選</button>
                <button class="ba-btn ba-btn-secondary" :disabled="!adminVerified || listPending" @click="fetchAllApplications">帶出全部申請</button>
              </div>
            </div>
            
            <div class="ba-list-wrapper">
              <p v-if="listPending" class="ba-admin-list-status" role="status">正在讀取待審核帳號…</p>
              <p v-else-if="adminVerified && !userList.length" class="ba-admin-list-status" role="status">目前沒有符合條件的待審核帳號。</p>
              <div v-for="user in paginatedUsers" :key="user.id" class="ba-list-item" @click="openDetails(user)">
                <div class="ba-item-info">
                  <code class="ba-code">{{ user.address }}</code>
                  <span class="ba-timestamp">{{ user.date }}</span>
                </div>
                <button class="ba-btn ba-btn-outline" @click.stop="openDetails(user)">🔍 審核</button>
              </div>
            </div>
            
            <div class="ba-action-footer">
              <div class="ba-pager">
                <button class="ba-pager-btn" @click.stop="prevPage" :disabled="currentPage === 1">上一頁</button>
                <span class="ba-pager-info">{{ currentPage }} / {{ totalPages }}</span>
                <button class="ba-pager-btn" @click.stop="nextPage" :disabled="currentPage === totalPages">下一頁</button>
              </div>
              <div class="ba-batch-btns">
                <button class="ba-btn ba-btn-danger" @click.stop="batchAction('reject')">全部拒絕</button>
                <button class="ba-btn ba-btn-success" @click.stop="batchAction('approve')">全部通過</button>
              </div>
            </div>
          </section>

          <section class="ba-content-section log-space">
            <h3 class="ba-sub-title">Emit Log 事件調閱</h3>
            <div class="ba-log-header">
              <div class="ba-filter-unit">
                <label class="ba-label">起始日期:</label>
                <input type="date" v-model="logStartDate" class="ba-input-native">
              </div>
              <div class="ba-filter-unit">
                <label class="ba-label">結束日期:</label>
                <input type="date" v-model="logEndDate" class="ba-input-native">
              </div>
              <div class="ba-filter-unit">
                <label class="ba-label">事件類型:</label>
                <select v-model="selectedLogType" class="ba-select-native">
                  <option value="transfer">Transfer(交易紀錄)</option>
                  <option value="admin_action">AdminAction(管理員操作)</option>
                </select>
              </div>
              <button class="ba-btn ba-btn-secondary ba-log-fetch" @click="fetchLogs">FETCH LOG</button>
            </div>
            <div class="ba-console">
              <AmbientScene variant="circuit" tone="dark" />
              <pre class="ba-pre">{{ logContent }}</pre>
            </div>
          </section>
        </div>
      </div>
      
      <Teleport to="body">
        <div v-if="isModalOpen" class="ba-modal-mask" @click.self="closeModal">
          <div class="ba-modal-window">
            <div class="ba-modal-head">
              <h2 class="ba-modal-title">審核細節</h2>
              <button class="ba-modal-close" @click="closeModal">&times;</button>
            </div>
            <div class="ba-modal-body">
              <div class="ba-data-row">
                <span class="ba-data-label">帳號:</span>
                <span class="ba-data-value">{{ activeUser.address }}</span>
              </div>
              <div class="ba-data-row">
                <span class="ba-data-label">日期:</span>
                <span class="ba-data-value">{{ activeUser.date }}</span>
              </div>
              <div class="ba-data-row">
                <span class="ba-data-label">信箱:</span>
                <span class="ba-data-value">{{ activeUser.email }}</span>
              </div>
              <div class="ba-data-row vertical">
                <span class="ba-data-label">註冊理由:</span>
                <div class="ba-reason-box">{{ activeUser.reason }}</div>
              </div>
            </div>
            <div class="ba-modal-foot">
              <button class="ba-btn ba-btn-danger" @click="processReview('reject')">❌ 拒絕</button>
              <button class="ba-btn ba-btn-success" @click="processReview('approve')">✅ 通過</button>
            </div>
          </div>
        </div>
      </Teleport>
    </div>
  </div>
</template>

