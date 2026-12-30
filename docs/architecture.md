# 完整架構圖

此圖保留註冊與管理員驗證串接前的架構快照。最新註冊流程已經 Nuxt server 連到 Spring Boot／JPA，管理員查詢已使用 Redis 登入憑證及資料庫身分核對；請一併參考 [註冊契約](registration.md) 與 [管理員驗證](admin-access.md)。以下涉及尚未串接認證的說明僅適用於圖製作時的版本，以及目前仍採示範模式的錢包與聊天入口。

- [PNG 圖片](../architecture.png)：3200 × 2540。
- [SVG 向量圖](../architecture.svg)：可放大、編輯與列印。
- 重新輸出：在本專案執行 `python scripts/render-architecture.py`，使用 Windows 內建 System.Drawing 與微軟正黑體，無須安裝額外套件。

此圖根據本專案與相鄰 `../sprinboot_Eth2.0_BlockChain` 的目前原始碼整理。實線表示程式中存在的呼叫或依賴，橘色虛線表示尚未完成的前端 REST 串接。這是原始碼架構，不是本次部署或服務存活狀態的驗證結果。

## 已確認的資料流

1. `app/app.vue` 掛載路由頁面，並經 `WorkspaceGlobalModules` 依 Config 動態掛載已授權的全站模組。`aiChat` 開放已登入的 level 0、1，由 `AiChatModule.vue` 將實際帳號資訊傳入 `LlmChat.vue`。主助手與其他業務助手使用獨立的 WebSocket 與前端狀態。
2. `useApiGateway` 經 Nuxt plugin 注入的 `ApiGateway` 呼叫三個業務模組，再由 `$fetch` 存取預設 `/api/demo`。`blockMain` 查詢示範區塊，轉帳按鈕目前僅開啟預覽；`gatewayDemo` 可呼叫轉帳、用戶與區塊的示範 API。
3. 聊天直接由瀏覽器連到 Spring Boot `/ws/chat`，不經 Nitro 代理。`chatLogout.ts` 等待所有已註冊助手的 `memory.logout` 成功才清除 Pinia 連線狀態。
4. 外部後端的 `ChatSocketHandler` 分流聊天、Agent 與記憶操作。`AgentHarness` 的 API 分類只回傳計畫，不執行選出的業務 API。`businessType="其他業務"` 進入 RAG：多輪理解、查詢改寫、BGE-M3 embedding、MySQL 段落向量比對與答案組裝。
5. 外部後端目前以 `RedisChatMemoryStore` 保存短期內容，WebSocket attributes 只保存伺服器 Redis key；`ChatMemoryService` 將長期聊天資料寫入 MySQL。定時寫回、每輪檢查點與登出儲存共同處理持久化。
6. Spring Boot 已有 REST Controller、JPA 業務資料存取、Ethereum JSON-RPC／Beacon REST 節點查詢、`Admin.test()` 唯讀合約呼叫與 Kafka 示範。部分轉帳、部署等業務仍為模擬，不能由圖中的節點連線推定已完成真實交易。

## 重要邊界

交易工作空間的交易紀錄、帳戶管理與合作帳戶由 `app/config/workspaceModules.ts` 集中註冊，經 `useWorkspaceModules` 判斷登入權限，交由 `WorkspaceModuleHost` 動態掛載。未提供權限資料時目前預設全開；明確提供權限或角色時依模組設定開放。登入／登出狀態與權限保存在 wallet store，權限收回或成功登出會銷毀已開啟模組。設定與串接方式見 [工作空間功能模組](workspace-modules.md)。

前端 Gateway 的 `/users`、`/blocks`、`/transfers` 與後端 `/eth/...` 不是相同 API 契約，僅修改 `NUXT_PUBLIC_API_BASE` 不足以完成串接，仍須處理路徑、參數與回傳型別。

前端的登入、錢包地址與餘額仍屬示範狀態，尚未接上後端的正式認證。圖中 Redis 的 token 儲存是後端既有元件，不表示前端已經使用該認證流程。

外部後端目前預設聊天模型為 `hf.co/prism-ml/Bonsai-27B-gguf:Q1_0`，embedding 為 `bge-m3:latest`，可由設定覆寫。前端 `docs/chat.md`、`docs/chat-memory.md`、`docs/rag-design.md` 與 `docs/chat-backend/` 部分內容是早期版本，圖中較新的 Redis／RAG／模型資訊以相鄰後端原始碼為準。

圖中的連接埠是本機設定預設值。本次未啟動後端、資料庫或節點，亦未驗證資料庫內容。

## 原始碼依據

前端：`package.json`、`nuxt.config.ts`、`app/app.vue`、`app/pages/blockMain.vue`、`app/pages/gatewayDemo.vue`、`app/stores/wallet.ts`、`app/components/LlmChat.vue`、`app/utils/chatLogout.ts`、`app/services/gateway/`、`app/plugins/apiGateway.ts`、`server/api/demo/`、`shared/types/blockchain.ts`。

相鄰後端：`pom.xml`、`src/main/resources/application*.properties`、`src/main/java/com/example/demo/chat/`、`agent/`、`rag/`、`auth/`、`eth20/controller/`、`eth20/service/`、`eth20/repository/`、`eth20/node/`、`eth20/contract_api/AdminContractApi.java`、`config/KafkaConfig.java`、`scripts/rag.mjs`。
