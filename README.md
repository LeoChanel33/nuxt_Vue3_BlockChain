# 區塊鏈前端專案

近期功能與操作方式請見 [2026.12.31 更新日誌](#recent-updates)。

## 專案架構規劃

以下為整體系統的規劃架構；目前儲存庫的 Nuxt 前端程式位於 `app/`，示範 API 位於 `server/`。

```text
├── frontend-nuxt/           # Nuxt 前端專案
│   ├── components/          # Web3 錢包連接與交易組件
│   ├── composables/         # useWeb3, useContract 等邏輯
│   └── server/              # Nitro Server API (BFF 層)
├── backend-services/        # Java 微服務
│   ├── api-gateway/         # 網關服務
│   ├── transaction-service/ # 負責 Web3j 合約調用與監聽
│   └── user-service/        # 用戶資料與資產管理
├── k8s/                     # Kubernetes 配置
│   ├── deployments/         # 各服務部署文件
│   └── ingress.yaml         # 入口配置
└── contracts/               # Solidity 智能合約 (Hardhat/Foundry)
```

## 🔄 交易流向說明

1. **讀取數據**: Nuxt3 透過 `useFetch` 調用 Java 後端 API，或直接透過 `viem` 讀取鏈上數據。
2. **發起交易**: 
   - 用戶透過前端 MetaMask 簽名。
   - 或是前端調用 Java API，由後端使用 Web3j 進行「託管式簽名」或「多重簽名」邏輯處理。
3. **異步確認**: Java 後端 Web3j 監聽器捕捉到 `Transfer` 或自定義 `Event`，透過 WebSocket 通知前端並更新 DB。

## 📅 2026.05.15 更新日誌：前端狀態 UI 模板整合

本次更新完成了三個前端狀態展示 UI 的 Vue 3 單文件組件 (SFC) 轉換與樣式隔離。

1. ⏳ **交易傳送等待 UI (`waitPage.vue`)**
   - **動態光條**：實作 10 段式進度光條，支援處理中 (藍色閃爍) 與已完成 (綠色) 狀態自動切換。
   - **狀態驅動**：全面使用 Vue `ref` 與 `computed` 替換原生 DOM 操作，實現資料驅動渲染。
2. 🌐 **區塊鏈初始化載入 UI (`initLoadingPage.vue`)**
   - **多軌道動畫**：使用純 CSS 實作主節點與內、中、外圈衛星節點的同步旋轉動畫。
   - **樣式隔離**：全面加上 `initLoading-` 前綴與 `<style scoped>` 避免與系統其他組件發生樣式衝突。
3. ❌ **區塊鏈同步失敗 UI (`syncErrorPage.vue`)**
   - **科技感故障視覺**：實作斷開的能量核心動畫 (`slow-glitch-spin`) 與自定義錯誤代碼顯示卡片。
   - **操作整合**：內建重啟連線的模擬按鈕 (`@click`) 與底部的系統版本/開發者資訊區塊。

## 📅 2026.05.20 更新日誌：Pinia 狀態管理與交易紀錄查詢系統整合

本次更新引進了全域狀態管理機制，並擴充了區塊鏈主控台的交易紀錄調閱功能與相關 UI 獨立組件。

1. 📦 **Pinia 狀態管理導入**
   - **全域狀態**：新增 Pinia 進行前端全域狀態管理，集中管理錢包連線狀態 (`isConnected`)、使用者地址 (`shortAddress`) 與帳戶餘額 (`balance`) 等共用資料。
   - **邏輯解耦**：將 Web3 錢包連線等共用邏輯抽離至 Store (如 `walletStore`)，提升 Vue 3 頁面組件的整潔度與可維護性。
2. 📋 **交易紀錄查詢 Modal (`queryTransfer.vue`)**
   - **獨立組件與無縫掛載**：將交易紀錄查詢功能抽離為獨立 SFC，並利用 Vue `<Teleport to="body">` 解決 CSS `transform` / `backdrop-filter` 導致的跑版與層級限制問題。
   - **多條件動態篩選**：實作基於交易 Hash 與自訂日期區間的複合過濾功能，並透過 `Props` 與 `Emits` 實現父子組件狀態的單向資料流同步。
3. 📄 **交易明細彈窗 Modal**
   - **多層次彈窗架構**：在查詢列表中新增第二層檢視用的明細 Modal，支援點擊單筆紀錄展開詳細資訊（Hash、時間、類型、狀態）。
   - **互動體驗優化**：利用計算屬性與狀態綁定處理資料選取，確保雙層 Modal 的 `z-index` 堆疊正確覆蓋，並維持科技感 UI 一致性。

## 📅 2026.05.27 更新日誌：全域狀態擴充與模組化彈窗 (Modal) 系統開發

本次更新全面導入了「模組化元件」的開發模式，將各項獨立功能封裝成高替換性的 Modal，並大幅擴充了 Pinia 的狀態管理結構。

1. 🧩 **模組化彈窗 (Modal) 架構設計**
   - **高替換性元件**：將「編輯帳號 (`AccountEditModal`)」、「特約群組設定 (`SpecialStoreModal`)」、「約定帳戶設定 (`agreedAccountModal`)」及「VIP 群組管理 (`manageVipGroupModal`)」全面抽離為獨立 Vue 元件，隨插即用。
   - **SSR 渲染優化**：統一導入 `<ClientOnly>` 與 `<Teleport to="body">` 結構，完美解決 Nuxt 3 伺服器端渲染 (SSR) 造成的 Hydration Mismatch 警告與版面層級干擾。
2. 📦 **Pinia Store 狀態與型別擴充**
   - **全域資料綁定**：在 `walletStore` 中新增 `userInfo`、`companies`、`vipGroups` 與 `agreedAccounts` 等核心業務狀態，並預載假資料以供前端開發測試。
   - **TypeScript 型別定義**：嚴格定義 `Company`、`VipGroup`、`VipAccount` 等 Interface 介面，消滅物件屬性遺漏造成的 TS 報錯，提升開發體驗。
3. 🔗 **約定帳戶與特約群組聯動系統**
   - **多層級下拉選單**：優化 `SpecialStoreModal` 的操作邏輯，使用者可直接從系統預設的「合作公司」與使用者自行定義的「約定帳戶」中，透過下拉選單綁定至自訂的 Group 中。
   - **資料流同步**：前端輸入的表單資料統一由單向資料流寫回 Store，並實時連動至 `blockMain.vue` 主控台的接收帳號選單中，完成完整的業務邏輯閉環。

## 📅 2026.05.28 更新日誌：前端服務層封裝與特約帳號防呆驗證升級

本次更新著重於核心交易邏輯的解耦、主控台表單的防呆機制，以及特約帳號資料結構的全面擴充。

1. 🏗️ **服務層架構 (Service Layer) 封裝**
   - **邏輯解耦與擴充性**：新增 `blockchainService.ts` 獨立處理區塊鏈交易邏輯，並使用 TypeScript 嚴格定義 `TransferPayload` 與 `TransferResult` 介面，大幅提升系統未來切換真實 Web3 Provider 的延展性與可測試性。
   - **Store 整合**：透過 Pinia Store (`wallet.ts`) 封裝非同步的 Action 來呼叫 Service 層，達到依賴反轉，UI 畫面端僅需負責處理使用者操作與結果通知。
2. 🛡️ **主控台表單防呆與即時驗證**
   - **狀態聯動鎖定**：未連線錢包時自動鎖定特約公司與接收帳號下拉選單，顯示「請先連線錢包」提示；錢包斷線時自動清除所有表單暫存狀態，防止資料殘留與越權操作。
   - **自動帶入與驗證**：發送帳號自動綁定目前登入的錢包地址並設為唯讀；接收帳號加入即時比對驗證功能，合法時以綠字顯示對象的 Account 名稱，非法時以紅字警告並於發送前予以阻擋。
3. 👤 **特約帳號 (VIP Accounts) 結構擴充與正名**
   - **業務邏輯正名**：將原先可能造成混淆的特約群組 (Groups) 結構正名為特約帳號 (`vipAccounts`)，並擴展包含 `account` (登入帳號)、`email`、`phone`、`physicalAddress` 等詳細聯絡資訊欄位。
   - **彈窗體驗優化**：淘汰瀏覽器原生 `prompt`，改用自訂的 Vue 彈窗進行特約帳號的建立；新增綁定約定帳戶時，自動帶出並顯示唯讀的「帳戶名稱」與「登入帳號」，並將下層的明細表格加寬以完整呈現使用者個資，提升檢核的準確性。
   - **操作整合**：內建重啟連線的模擬按鈕 (`@click`) 與底部的系統版本/開發者資訊區塊。

## 📅 2026.06.04 更新日誌：新增新使用者註冊系統與介面優化

本次更新加入了全新的使用者註冊流程與獨立彈窗介面，進一步完善了區塊鏈控制台的使用者體驗。

1. 👤 **新增新使用者註冊系統**
   - 於區塊鏈控制台首頁 (`blockMain.vue`) 新增「👤 註冊」按鈕，並優化使用者體驗，設定為**未連線錢包時才會顯示**。
   - 實作獨立的註冊彈窗元件 (`accountResModal.vue`)，支援完整的註冊資訊收集，包含：帳號、電子郵件、姓名、連絡電話、密碼及確認密碼欄位。
2. 🎨 **UI/UX 介面優化**
   - 採用**深色玻璃擬態 (Glassmorphism)** 與科技感霓虹色彩 (Neon) 重新設計註冊介面，使彈窗與主畫面的區塊鏈科技風格完美融合。
   - 加入按鈕 Hover、Active 的細微互動動畫及陰影發光效果。
   - 彈窗的 CSS 類別全面加上 `acc-res-` 前綴 (Prefix)，確保樣式獨立，避免與其他全域樣式產生衝突。
3. 🛡️ **表單防呆機制**
   - 內建表單防呆機制與兩次密碼輸入一致性驗證。

## 📅 2026.09.22 更新日誌：科技感視覺全面改版與審核 Modal 顯示修復

本次更新將原先偏向柔和漸層／玻璃擬態的「Gemini 風」視覺，全面改版為極簡終端機／駭客風格，並統一了各頁面原本分散不一致的配色系統，同時修復了帳號審核彈窗因 `Teleport` 導致內容看不見的問題。

1. 🎨 **CSS 視覺全面改版：極簡終端機風格**
   - **統一配色**：`blockMain.css`、`accountEditModal.css`、`accountResModal.css`、`specialStoreModal.css`、`blockAdmin.css`、`initLoadingPage.css` 全面改用單一終端機綠 (`#00ff9d`) 作為主色，取代原本青藍、青綠、藍色等多套不一致的色系。
   - **去玻璃化 / 去漸層**：移除卡片與按鈕的 `backdrop-filter` 模糊效果與漸層底色，改為實色背景搭配 hover 反色互動；圓角統一收斂為 `2px`，呈現方正俐落的終端機質感。
   - **字體統一**：全站字體改為等寬字 (`JetBrains Mono` / `Fira Code` / `Consolas`)，並將 label 文字改為大寫 + 字距加寬，強化系統化的儀表板氛圍。
2. ✨ **背景格線與掃描線動畫**
   - 為 `blockMain`、`blockAdmin`、`initLoadingPage`、`syncErrorPage` 的頁面外層加上極淡的電路板格線背景，並疊加一條每 7 秒緩緩掃過畫面的掃描光帶動畫，緩解原本大片留白的單調感，且不影響版面互動。
   - `syncErrorPage` 的格線與掃描線改用警示紅 (`#f43f5e`)，維持該頁原有的故障感基調。
3. 🐛 **修復審核 Modal 內容不可見問題**
   - 定位出 `blockAdmin.vue` 的審核細節彈窗因使用 `<Teleport to="body">` 移出 `.ba-body` 範圍，導致原本只定義在 `.ba-body` 上的 CSS 變數（配色）全部失效。
   - 將 `--primary-color`、`--text-color` 等核心變數提升至 `:root`，並為 `.ba-modal-window` 補上明確的文字顏色、為原本完全沒有樣式的 `.ba-data-value` 補上白色粗體規則，確保帳號、日期、信箱等審核細節在任何情況下都清楚可讀。

## 📅 2026.10.27 更新日誌：模組中介站與命名整理

新增支援 GET／POST 的模組中介站、三個區塊鏈示範模組與可操作頁面，統一檔案命名並移除未使用的舊服務。

1. 🧩 **模組中介站與生命週期**
   - **統一分派**：新增 `ApiGateway`，透過 `register` 註冊模組，再依 `call({ module, params, method? })` 呼叫對應功能。
   - **實例管理**：Nuxt plugin 初始化時建立中介站與三個模組，同一個 app 內重用實例，SSR 請求之間各自獨立。
   - **請求規則**：GET 使用 query、POST 使用 body；可省略 method，由模組決定，傳入不符的方法則在送出前拒絕。
2. 🔗 **區塊鏈示範模組與操作頁面**
   - **三項功能**：提供轉帳 `TransferModule`（POST）、查詢用戶 `UserModule`（GET）與查閱區塊 `BlockModule`（GET）。
   - **操作範例**：新增 `/gatewayDemo` 頁面、`useApiGateway` composable 與 `/api/demo` 示範 API；目前僅回傳模擬資料，不會實際轉帳。
   - **後端設定**：可透過 `NUXT_PUBLIC_API_BASE` 調整後端網址，並依實際 API 契約替換模組路徑及型別。
3. 🧹 **命名統一與舊程式清理**
   - **命名規則**：共用元件與類別檔使用 PascalCase，頁面、CSS、函式與 plugin 檔使用 camelCase，並同步更新引用。
   - **路徑修正**：統一載入頁與錯誤頁檔名的大小寫，修正 `blockAccountMain.css` 拼字與既有 CSS 引用路徑。
   - **移除舊檔**：刪除未使用的 `app/method` 兩個檔案及資料夾，清除 `wallet.ts` 中對應的註解程式碼。
4. ✅ **測試與文件補充**
   - **功能驗證**：5 項中介站測試與 1 項整合測試通過，並完成 Nuxt 正式建置驗證。
   - **修改紀錄**：整理[本日完整修改紀錄](docs/changes-2026-10-27.md)，說明功能、檔名調整與驗證方式。
   - **使用文件**：補充[中介站使用方式](docs/api-gateway.md)與[檔案命名規則](docs/file-naming.md)，供後續擴充參考。

## 📅 2026.11.12 更新日誌：Ollama 聊天、長期記憶與 RAG 資料設計

已加入登入後顯示的右下角 AI 聊天室，透過 Spring Boot `/ws/chat` 連接本機 Ollama，逐段顯示模型回覆。預設模型為 `qwen2.5-coder:7b`。

1. 🤖 **聊天功能與歷史紀錄**

   - 聊天室支援縮小、重新連線、串流回覆及錯誤提示。
   - 登入時讀取歷史主題，並將最近一段對話恢復至後端 WebSocket Session；可選取其他主題接續聊天。
   - 歷史主題為可拖曳的獨立浮窗，支援方向鍵移動、畫面邊界限制、搜尋、類別篩選、分頁與新對話。
   - 背景傳送帳號、`level`、錢包地址及連線狀態；採明確欄位白名單，排除密碼與 Token。模擬登入預設 `level` 為 `0`。
   - 每輪問答做 MySQL 檢查點；登出等待後端儲存成功，再清除 Session 與登入狀態。失敗時保留登入並提示重試。
   - 後端保存每段對話及每次詢問的類別、主要索引、訊息狀態與時間。分類目前採關鍵字規則，可手動選主題類別，並非 AI 語意分類。
   - 已建立 RAG 知識庫、文件、段落及向量四張表；目前完成資料結構，尚未接入聊天室檢索或產生 embedding。

2. 🚀 **本機啟動與連線設定**

   後端專案：[sprinboot_Eth2.0_BlockChain](https://github.com/LeoChanel33/sprinboot_Eth2.0_BlockChain)。先依後端 README 準備 MySQL、套用聊天與 RAG 建表 SQL，並啟動 Ollama 與 Spring Boot。

   ```powershell
   # 後端專案根目錄
   .\mvnw.cmd spring-boot:run '-Dspring-boot.run.profiles=local'

   # 本前端專案根目錄
   npm.cmd ci
   npm.cmd run dev
   ```

   開啟 <http://localhost:3000/blockMain>，點選登入／連接錢包。若尚未安裝預設模型，先執行 `ollama pull qwen2.5-coder:7b`。

   前端可用 `NUXT_PUBLIC_CHAT_SOCKET_URL` 覆寫預設 `ws://localhost:8080/ws/chat`；參考 [.env.example](.env.example)。HTTPS 部署時需使用 `wss://`，並設定反向代理 WebSocket Upgrade 與後端 Origin 白名單。

3. 💾 **記憶儲存與實作限制**

   | 項目 | 目前實作 |
   | --- | --- |
   | 短期上下文 | 後端 WebSocket Session attributes；至多 200 則、約 100000 字元 |
   | 每次模型輸入 | 最近至多 20 則完整訊息；歷史加問題約 48000 字元，並非精確 token 限制 |
   | 長期歷史 | MySQL `chat_memory_conversation`、`chat_memory_message` |
   | 閒置連線 | 30 分鐘後關閉；每次推論上限 120 秒 |
   | 使用者偏好 | 恢復對話時帶入既有內容，尚未自動提煉跨主題偏好 |
   | Redis | 尚未用於聊天記憶；後端已有套件與設定，遷移仍需實作 |
   | Kafka | 尚未用於聊天事件／摘要處理；local profile 停用既有 listener |

   目前錢包登入仍為前端模擬。本機歷史以帳號加瀏覽器隨機識別碼隔離，識別碼保存在 localStorage；清除瀏覽器資料或換裝置不會自動恢復同一份歷史。這不是正式帳號驗證，不能公開部署或用於多人共用電腦；正式使用須接上伺服器 Principal。前端提供的帳號等級不能作為資料存取權限。

4. ✅ **驗證與使用文件**

   ```powershell
   npm.cmd run test:chat
   npm.cmd run test:gateway
   npm.cmd run test:gateway:integration # 需先完成 build
   npm.cmd run build
   ```

   聊天測試使用 Node 22.13 以上與 Vue renderer，驗證歷史恢復、拖曳邊界與鍵盤操作、串流及登出儲存等待；不是瀏覽器視覺測試。另已實測 WebSocket → Ollama → MySQL 的保存與再次登入恢復流程。

   - [聊天 Session、歷史與協定](docs/chat-memory.md)
   - [聊天連線與模型設定](docs/chat.md)
   - [RAG 資料設計](docs/rag-design.md)／[RAG SQL](docs/rag-schema.sql)
   - [後端實作與安裝來源](docs/chat-backend/)；實際執行的服務位於後端儲存庫。

   未來可將短期記憶移至 Redis（保留 TTL 與容量限制），並以 Kafka 處理背景摘要與偏好整理；這兩項尚未實作。

## 📅 2026.12.15 更新日誌：NEXUS 首頁、交易工作空間與動態背景改版

本次更新新增 AI × Ethereum 主題首頁，重新設計交易與管理員工作空間，統一暖白與墨綠視覺，並補上整頁背景動畫、特約帳號選單及約定帳戶地址欄位的操作體驗。

1. 🌐 **AI × Ethereum 介紹首頁 (`index.vue`)**

   - **首頁入口**：新增 `/` 路由，介紹 AI 對話、合作帳戶、錢包操作與交易資訊，頂部與頁面按鈕連接既有的 `/blockMain`。
   - **3D 捲動動畫**：新增 `EthereumScene.client.vue`，使用 Three.js 呈現以太坊晶體旋轉、分離與節點網路展開；離開頁面時釋放繪圖資源，WebGL 無法使用時顯示替代圖示。
   - **光帶背景**：透過 `FlowBackdrop.vue` 播放本機 WebM 素材；首頁保留背景暫停控制，支援減少動態效果與影片封面回退。

2. 💼 **交易工作空間 (`blockMain.vue`)**

   - **版面重整**：新增側欄導覽、資產總覽、錢包狀態、合作夥伴及帳戶數卡片，集中提供交易紀錄、帳戶管理與管理員入口。
   - **交易頁專屬動畫**：新增 `TradingBackdrop.client.vue`，以 Canvas 繪製透視網格、浮動方塊與移動光點，與首頁光帶區隔；交易頁不提供背景暫停按鈕。
   - **轉帳操作**：保留公司與特約帳戶連動、地址核對及未連線時鎖定表單，加入金額檢查與轉帳預覽視窗；目前仍為示範流程，不會簽署或廣播鏈上交易。
   - **區塊查詢**：透過既有 `useApiGateway` 與 `BlockModule` 取得區塊概覽，支援依非負安全整數區塊編號查詢，並顯示載入狀態、錯誤及示範資料標示。

3. ✨ **共用整頁背景與管理員頁 (`blockAdmin.vue`)**

   - **一致的底層背景**：新增 `WorkspaceBackdrop.vue`，讓交易頁與管理員頁共用流動漸層、緩慢波紋及漂浮粒子；背景固定覆蓋視窗，捲動到頁面下方仍可看見動畫。
   - **分區動畫**：`AmbientScene.vue` 提供粒子、軌道、曲線、線路及網格效果，分別用於側欄、轉帳區、資訊卡片與管理員事件調閱區，避免各區重複使用同一段影片。
   - **管理介面整合**：統一管理員導覽、篩選與審核視窗配色，保留事件調閱及分頁操作；事件顯示區採墨綠底搭配線路動畫。
   - **動態效果設定**：支援 `prefers-reduced-motion`；繪圖與媒體元件在背景分頁或離開可見範圍時暫停更新，動畫圖層不攔截表單與按鈕操作。

4. 🔗 **特約帳號與帳戶彈窗**

   - **共用下拉選單**：新增 `NexusSelect.vue`，提供圖示、選取勾號、展開面板及停用狀態，支援方向鍵、Home／End、Enter、Escape、Tab 與點擊外部收合。
   - **地址綁定欄位**：重新設計約定帳戶地址輸入區、核對按鈕與成功／錯誤提示；按 Enter 可取得帳戶資料，編輯地址時會清除先前的驗證結果。
   - **帳戶資訊呈現**：成功核對後顯示唯讀的帳戶名稱與登入帳號，保留原有綁定確認流程；同步調整註冊、帳號編輯及特約帳號彈窗的視覺。

5. ✅ **啟動方式與驗證**

   ```powershell
   npm.cmd ci
   npm.cmd run dev
   ```

   - **頁面入口**：介紹首頁 <http://localhost:3000/>、交易頁 <http://localhost:3000/blockMain>、管理員頁 <http://localhost:3000/blockAdmin>。
   - **瀏覽器驗證**：已檢查首頁與交易頁往返、重新整理、動畫播放、轉帳預覽、區塊查詢、特約帳戶綁定、管理員事件調閱及審核視窗，並確認 320／390／768 像素寬度與減少動態效果設定下的顯示。
   - **驗證範圍**：錢包連線、轉帳預覽、區塊資料與管理員操作仍沿用示範流程；瀏覽器檢查不代表已接通真實主網、正式權限驗證或實際資產轉移。
   - **已知檢查限制**：全專案型別檢查仍有既有帳戶彈窗、API 傳輸及 Node 型別錯誤。若 Windows 占用 `.output` 導致正式建置出現 `EBUSY`，需先解除占用或改用獨立輸出目錄；本次已使用獨立目錄完成正式建置驗證。

<a id="recent-updates"></a>

## 📅 2026.12.31 更新日誌：註冊表單、統一提示與管理員驗證

本次整合近期的帳號註冊、管理員資料查詢及工作空間模組調整。註冊與待審核查詢已串接 Spring Boot 和 MySQL；錢包連線、資產轉帳及審核按鈕仍保留既有示範流程。

1. 🧩 **工作空間模組與生命週期**

   - 在 `app/config/workspaceModules.ts` 集中註冊交易紀錄、帳戶管理、合作帳戶、AI 聊天室及註冊表單，依設定載入、掛載及銷毀元件。
   - `WorkspaceModuleHost` 延遲載入彈窗；`WorkspaceGlobalModules` 在全站維持有權限使用的聊天室。管理員入口與路由使用 level 0，其餘登入模組依 level、permissions、roles 判斷。
   - 註冊模組設為 `public: true`，訪客或任何權限皆可開啟；登出或收回權限時會關閉受限模組。

2. 👤 **公開註冊表單與後端分工**

   - 主頁新增沿用墨綠、米白配色的「註冊帳號」彈窗，包含帳號、Mail、電話、地址、密碼確認及所屬企業。
   - 企業選項暫用固定清單，顯示企業名稱與編號，支援文字快速搜尋；選項來源位於 `server/config/registrationEnterprises.ts`。
   - `RegistrationModule` 經 Nuxt server 的驗證與服務層呼叫 `Client_APIController`，再由後端 Service／JPA 寫入 `eth_client`。私有環境變數 `NUXT_CLIENT_API_BASE` 預設為 `http://localhost:8080`，Nuxt 不持有資料庫帳密。
   - 前端不傳 `certification`、`hash_key`、`level`、`main_account` 或 `wallet_account`；後端預設未認證與 level 1，產生 hash_key，並以 PBKDF2 儲存密碼。
   - 重複帳號回 `409 / 14002`，重複 Mail 回 `409 / 14003`。Mail 會先去除前後空白並轉小寫，另有資料庫唯一約束保護併發請求。

3. 🎨 **統一 Success／Error 提示**

   - 原生 `alert` 與管理頁的文字 `prompt` 改用全站 `AppFeedback`，以 `useFeedback()` 呼叫，提供 Success、Error、Info 及輸入視窗。
   - 共用深綠與米白風格，成功及錯誤以不同圖示和顏色區分；支援提示佇列、焦點管理、Escape 與減少動態效果設定。
   - 註冊只有收到業務碼 `12000` 與有效帳號資訊才顯示 Success，並使用後端回傳帳號顯示「您好：帳號，您的帳號正在審核中，通過時會寄送 Mail 通知。」失敗保留表單並顯示 Error；實際審核及寄信仍待後續實作。

4. 🔐 **管理員驗證與真實待審核資料**

   - 管理頁新增帳密驗證表單。登入成功後，Nuxt 將 15 分鐘憑證存入 HttpOnly、SameSite=Strict Cookie，瀏覽器回應只保留已驗證身分。
   - 初始化註冊 `adminLogin`、`adminSession`、`pendingClients` 三個 Gateway 模組；查詢以 headers 傳送帳號、level、hash_key，Nuxt 再附上登入憑證。
   - 後端每次重新核對 `eth_admin` 的帳號、level 0、hash_key 及憑證綁定 ID。未登入回 `401 / 11001`，資料不符回 `403 / 11002`，帳密錯誤回 `401 / 14103`。
   - 查詢成功回 `14010`，頁面呈現真實 `certification=0` 帳號，支援日期篩選、帶出全部及前端分頁；資料依日期、ID 排序，不包含客戶密碼或 hash_key。登入失效時清除列表並提示重新驗證。
   - 本機示範管理員已經後端 JPA 建立，hash_key 使用既有產生 function；前端已移除寫死的密碼，Git 不包含本機密碼或資料庫內容。

5. 💬 **聊天、視覺與架構文件**

   - AI 聊天室改由全站模組管理，接收目前帳號與等級；主助手、其他業務助手維持各自的對話與登出儲存流程。
   - 補充 Redis 短期記憶、MySQL 長期歷史及 Agent／RAG 的連線說明，調整載入與錯誤頁背景、加入本機網路影片素材。
   - 新增 [系統架構圖與資料流](docs/architecture.md)，保留產圖腳本供後續更新。

6. ✅ **啟動、驗證與文件**

   ```powershell
   npm.cmd ci
   npm.cmd run dev

   # 正式建置後執行全部 Node 測試，包含 Nuxt API 整合測試。
   npm.cmd run build
   node --test tests/*.test.mjs
   ```

   - 已通過正式建置、36 項前端測試，並以實際 MySQL／Redis 和瀏覽器驗證管理員登入、查詢、日期篩選、錯誤身分拒絕及憑證撤銷。
   - 相關文件：[模組設定](docs/workspace-modules.md)、[註冊契約](docs/registration.md)、[提示視窗](docs/feedback.md)、[管理員驗證](docs/admin-access.md)、[聊天記憶](docs/chat-memory.md)。
