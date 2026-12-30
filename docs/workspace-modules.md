# 工作空間功能模組

新增公開的 `accountRegistration`（註冊帳號）模組，與以下四個需登入的功能共用初始化註冊及動態容器。設定 `public: true` 後，啟用的模組略過登入、level、permissions、roles 判斷；`enabled: false` 仍可停用。註冊入口永遠顯示於工作空間導覽。詳細表單、API 分工與資料庫設定見 [帳號註冊](registration.md)。

交易紀錄、帳戶管理、合作帳戶與 AI 聊天室統一在 `app/config/workspaceModules.ts` 註冊。每筆設定包含 `id`、顯示名稱、圖示、掛載位置 `placement`、啟用開關、帳號層級、權限、角色與元件載入函式。元件共同介面為 `isOpen: boolean` prop，需要關閉功能時發出 `close` event。

`useWorkspaceModules()` 負責導覽、可用模組、開關及權限判斷；`WorkspaceModuleHost` 僅在功能開啟時載入並掛載元件。主頁的選單、管理我的帳戶與交易紀錄快捷入口共用此 hook。新增模組只需提供符合介面的元件並加入 Config。

`placement: 'workspace'` 的三個功能加入主頁選單並由使用者開啟；`placement: 'global'` 的 AI 聊天室由 `app/app.vue` 的 `WorkspaceGlobalModules` 根據登入權限自動掛載，切換頁面仍維持同一個聊天室。聊天室模組 ID 是 `aiChat`，設定 `levels: [0, 1]`；`enabled: false` 可停用聊天室。`AiChatModule.vue` 將目前帳號、實際 `level` 與錢包地址交給 `LlmChat.vue`，權限層級改變會重建聊天元件，讓新連線使用最新帳號資訊。主助手及其他業務助手維持原有的獨立對話及登出儲存流程。

## 登入權限

目前登入仍是 `wallet.connectWallet()` 的模擬流程。帳號權限來自 `wallet.userInfo.level`，Config 的 `admin.levels: [0]` 限制管理員入口與 `/blockAdmin` 路由僅允許已登入的 level 0。四個功能的 `levels: [0, 1]` 允許 level 0 與 1 使用，其他值或 `null` 不開放。資產轉帳保留原有的登入後使用方式。管理頁開啟期間若登出或失去管理權限，會隱藏頁面並導回工作空間。

在上述帳號權限範圍內，未提供 `permissions` 或 `roles` 時，依 `defaultAccess: 'all'` 開放四個功能。訪客可看到停用的工作空間功能選單，登入後僅顯示有權使用的模組。即使提供 `roles: ['admin']` 或 `permissions: ['*']`，level 1 仍不能開啟管理頁。

正式登入成功後，將認證回應的權限交給 store：

```ts
// 模擬登入並套用該使用者權限，只開放交易紀錄。
await wallet.connectWallet({ permissions: ['transactions:read'] })

// 已登入時更新權限。
wallet.setModuleAccess({ permissions: ['accounts:manage', 'partners:manage'] })

// 僅開放 AI 聊天室（仍需帳號 level 為 0 或 1）。
wallet.setModuleAccess({ permissions: ['chat:use'] })

// Config 內四個功能皆允許 admin 角色，仍受帳號 level 限制。
wallet.setModuleAccess({ roles: ['admin'] })

// 明確空陣列代表沒有模組權限。
wallet.setModuleAccess({ permissions: [] })
```

| 模組 ID | 功能 | 權限 |
| --- | --- | --- |
| `transactionHistory` | 交易紀錄 | `transactions:read` |
| `accountManagement` | 帳戶管理 | `accounts:manage` |
| `partnerAccounts` | 合作帳戶 | `partners:manage` |
| `aiChat` | AI 聊天室（全站模組） | `chat:use` |

提供權限或角色時，必須滿足模組全部 `permissions`，或符合其中一個 `roles`；`permissions: ['*']` 可開啟所有啟用模組。空的權限與角色設定代表該模組對已登入者開放。`enabled: false` 一律停用。

僅在 `permissions` 與 `roles` 都未提供時採用 `defaultAccess`；若未來要求登入回應一定附權限，可將其改為 `'restricted'`，未提供權限就不開放。此處角色名稱與權限字串為前端契約，正式串接時需與認證服務一致。

權限收回或成功登出會關閉並銷毀模組，包含明細與二次確認視窗；重新開啟使用新的表單狀態。登出前聊天儲存失敗時，保留原登入狀態與模組權限。每次登入重新設定權限，成功登出會清除權限，避免沿用前一位使用者設定。

交易紀錄由原本頁面拆為 `TransactionHistoryModal.vue`；舊 `/queryTransfer` 網址導回工作空間，由模組入口處理。資料仍沿用既有示範紀錄與 Pinia 帳戶資料；本次權限處理控制前端功能，正式業務 API 仍需由後端驗證授權。

執行 `npm run test:workspace` 驗證權限、登入登出、動態掛載與視窗清理。
