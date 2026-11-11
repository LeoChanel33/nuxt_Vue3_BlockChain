# 登入後 AI 聊天室

> 最新版本已加入後端 Session 與資料庫聊天歷史，契約與儲存行為以 [chat-memory.md](chat-memory.md) 為準。以下早期的前端 history 陣列／僅記憶體儲存說明保留作演進參考，新版不再使用該方式。

`app/app.vue` 依 `wallet.isConnected` 掛載聊天室；登入後自動展開，縮小仍保留連線與對話。登出或切換錢包會銷毀連線及對話。聊天內容只存在記憶體，不寫入 localStorage。

## 執行

1. 本機已偵測到 Ollama 與 `qwen2.5-coder:7b`，聊天室預設使用此模型。其他環境可執行 `ollama pull qwen2.5-coder:7b`，或用 `CHAT_MODEL` 指定其他已安裝模型。
2. 啟動 `C:\Users\Leo\Desktop\sprinboot_Eth2.0_BlockChain` 的 Spring Boot 主專案。WebSocket 位於 `/ws/chat`，不在 `ai_springagent` 子專案。
3. 前端執行 `npm.cmd run dev`，開啟 `/blockMain` 並點選「登入/連接錢包」。

前端的 `NUXT_PUBLIC_CHAT_SOCKET_URL` 預設為 `ws://localhost:8080/ws/chat`。瀏覽器直接連至此網址；部署時設定實際主機並使用 `wss://`，反向代理須允許 WebSocket Upgrade。

後端環境變數：

| 變數 | 預設 | 用途 |
| --- | --- | --- |
| `CHAT_OLLAMA_URL` | `http://localhost:11434` | 後端連線 Ollama，不含 `/api/chat` |
| `CHAT_MODEL` | `qwen2.5-coder:7b` | 模型名稱 |
| `CHAT_ALLOWED_ORIGINS` | `http://localhost:3000,http://127.0.0.1:3000` | 精確允許的前端 Origin，以逗號分隔 |
| `CHAT_REQUIRE_AUTH` | `false` | 設為 `true` 後，拒絕沒有伺服器 Principal 的連線 |

**身分驗證限制：** 目前 `connectWallet()` 是前端模擬登入，沒有後端 Session/JWT。聊天室的登入顯示條件不是伺服器授權。預設提供本機示範，不能以此配置公開部署。正式上線須將真正的登入驗證接到 WebSocket 握手的 Principal，並設定 `CHAT_REQUIRE_AUTH=true`；僅開啟此設定不會自動建立登入機制。Origin 白名單也不能取代身分驗證。

## WebSocket 訊息契約

客戶端傳送：

```json
{"type":"chat","id":"request-uuid","userContext":{"account":"admin_user_001","level":null,"walletAddress":"0x71C7656EC7ab88b098defB751B7401B5f6d8976F","isConnected":true},"messages":[{"role":"user","content":"你好"}]}
```

`userContext` 是選填背景資料（舊客戶端可不傳）。前端每次從目前帳號讀取 `account`、`level`、`walletAddress`、`isConnected`，以白名單組裝，不傳整份 store、密碼、聯絡方式或 token；帳號或錢包改變會重新掛載聊天室並清除舊對話。背景資料不會顯示成聊天泡泡。

後端檢查帳號為非空字串且最多 64 字、錢包為 20-byte 十六進位地址、連線狀態為 boolean，再把這四個欄位作為一則標記為未驗證背景的 user 訊息送給本機 Ollama；未知欄位不轉送。此資訊可被前端偽造，不提供授權能力，也不代表錢包持有權已驗證。模型仍可能誤解或誤答，正式授權一律依後端驗證的身分判斷。

伺服器以相同 `id` 回傳：

```json
{"type":"delta","id":"request-uuid","content":"你好！"}
{"type":"done","id":"request-uuid","content":""}
```

失敗時回傳 `{"type":"error","id":"request-uuid","message":"可顯示的錯誤"}`。一個連線同時處理一個問題。最多攜帶 21 則訊息，使用者每則最多 4000 字，總輸入最多 100000 字，輸出最多 64000 字，整次處理上限 120 秒。前端保留最近 20 則已完成訊息做上下文。斷線不自動重送，避免重複推論；可按「重新連線」。錯誤或中斷的 AI 片段不送入後續上下文。

實作依據：[Ollama chat 串流契約](https://github.com/ollama/ollama/blob/main/docs/api.md)、[Spring WebSocket 訊息傳送同步要求](https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/web/socket/handler/ConcurrentWebSocketSessionDecorator.html)。後端逐行讀取 Ollama NDJSON，再轉成 WebSocket `delta`；同一 Session 的傳送以鎖同步。

`docs/chat-backend/` 保留後端安裝來源與測試；`install.ps1` 僅複製這些新增檔案並補上 WebSocket dependency 與聊天室設定。實際後端原始碼在另一個 Spring Boot 專案。

## 驗證

前端：`npm.cmd run build`、`npm.cmd run test:chat`（Node 22.13 以上）。聊天室測試用 Vue renderer 實際掛載元件，驗證登入顯示、逐段回覆、上下文、縮小、重新連線及登出清除，並非瀏覽器視覺測試。

後端：在 Spring Boot 專案執行 `mvnw.cmd -Dtest=ChatSocketHandlerTest test`。額外加上 `-Dchat.live=true` 會以隨機埠啟動獨立 WebSocket 測試服務，實際詢問本機 Ollama 的 `qwen2.5-coder:7b`；需要本機模型可用。一般測試以本機 HTTP 測試伺服器驗證串流格式與 503 失敗處理。

本次驗證通過：Nuxt 正式建置、聊天室元件測試、6 項既有 Gateway 測試，以及 4 項後端測試（含真實 WebSocket → Ollama 回覆）。

帳號等級 level 可為 32-bit 整數或 null；舊客戶端省略時視為 null。後端 EthClient 有 level 欄位，但現有前端模擬登入沒有讀取資料庫帳號，因此 store 初始值為 null。後續真正登入成功時應以伺服器回傳值設定 wallet.userInfo.level，不能根據帳號名稱推測等級，也不能以此客戶端背景授權。
