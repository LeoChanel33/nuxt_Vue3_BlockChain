# 帳號註冊

`blockMain` 的「註冊帳號」由 `workspaceModulesConfig` 在初始化時註冊，`public: true` 讓訪客及任何帳號層級、權限都可開啟。`enabled: false` 仍可停用。表單沿用深綠、米白樣式，由 `WorkspaceModuleHost` 延遲載入，關閉後銷毀；原「建立帳戶」按鈕也使用相同模組。

## Server 分工

- `server/api/registration/`：HTTP 請求、狀態碼及無快取回應。
- `server/utils/registrationValidation.ts`：必填、長度、郵件及允許欄位驗證。
- `server/services/registrationService.ts`：驗證所屬企業、轉換 `main_company` → `mainCompany`，呼叫 Spring Boot Client API，檢查回應並保留業務錯誤碼。
- Spring Boot `Client_APIController.registerAccount` → `ClientApiService.registerAccount` → `EthClientService.create` → `EthClientRepository.saveAndFlush`：驗證、密碼雜湊與 JPA 儲存。
- Spring Boot `ClientHashKeyGenerator.generateHashKey()`：產生 32-byte 隨機資料，轉為 64 字元十六進位 `hash_key`，與帳號、密碼、錢包私鑰無關。
- `server/config/registrationEnterprises.ts`：固定企業選項，取自相鄰後端的 100 筆 `database/enterprises-seed.sql`，不是即時資料庫內容。

## 連線設定

1. Nuxt 使用私有設定 `NUXT_CLIENT_API_BASE`，預設 `http://localhost:8080`；不需 MySQL 帳密或 `NUXT_REGISTRATION_DB_*`。
2. 使用目前已更新的 `eth_client`：`certification TINYINT NULL` 已取代 `create_account`，`wallet_account VARCHAR(255)` 已取代 `main_account`。後端建表 SQL 與 Entity 一併同步；不需再次執行舊的 certification migration。
3. 啟動更新後的 Spring Boot。資料庫連線由 Spring Boot 的現有設定管理；Nuxt server 不再直接連線資料庫。若調整 Nuxt `.env`，需重啟 Nuxt。

企業 SQL 的實際編號欄位是 `enterprises_business_number`，本次選項契約將其命名為 `enterprises_number`。顯示及 `main_company` 儲存值皆為 `企業名稱 / 企業編號`。搜尋框支援名稱、編號的部分比對；搜尋不會清除已選企業。

## API

`GET /api/registration/enterprises` 回傳固定企業選項。表單呼叫 `POST /api/registration/accounts`，僅接受 `account`、`password`、`mail`、`phone`、`address`、`main_company`。Nuxt server 轉送 `POST /eth/client/api/accounts/register`（Client_APIController），將企業欄位改為 `mainCompany`；這個 API 專門寫入 `eth_client`，既有 `/users/register` 保留 `user_accounts` 的原流程。

成功回 HTTP 201 與 `{code:12000,message,data:{id,account,certification:false}}`，註冊 Gateway 保留完整回應，讓表單依業務碼判斷結果。只有 `12000` 且回傳有效未認證帳號才顯示 Success；其他業務碼、HTTP 錯誤與網路錯誤顯示 Error 並保留表單。成功提示使用回傳的 `data.account` 顯示「您好：帳號，您的帳號正在審核中，通過時會寄送 Mail 通知。」

表單、Gateway 與 Nuxt 轉送都不傳遞 `certification`、`hash_key`、`level` 或 `wallet_account`；公開註冊 DTO 也沒有這些可由前端指定的欄位。上述 Mail 文字是提示文案，實際審核通過後的寄信需由後端審核／郵件流程處理。

Spring Boot 固定新帳號 `certification = 0`（對外回傳 `false`）、`level = 1`，`create_date` 為後端當天日期。`id` 由資料庫生成。`hash_key` 由 Java function 自動產生並存入，註冊回應不回傳該值。`wallet_account` 暫不填寫；密碼確認僅留在表單。密碼由既有 `PasswordHash` 使用 PBKDF2-HMAC-SHA256、600000 次及隨機 salt 儲存，Nuxt 不雜湊或保存密碼。

欄位錯誤回 400；重複帳號回 409／業務碼 `14002`，重複 Mail 回 409／業務碼 `14003`，皆由 Error 提示顯示後端訊息。Mail 由後端去除前後空白並轉小寫，大小寫不同視為同一地址；資料庫以 `uq_eth_client_mail` 唯一約束保護新增、更新及併發請求。後端不可用回 503；不合法的成功回應回 502，避免誤報註冊成功。POST 不自動重試。註冊固定走本站 `/api/registration/`，不受 `NUXT_PUBLIC_API_BASE` 的示範鏈 API 網址影響。Spring Boot Entity 對外使用 `Boolean certification`，以 converter 對應資料庫 `TINYINT`；`walletAccount` 對應 `wallet_account`。更新省略 certification 或 hashKey 時保留原值。

執行 `npm run test:registration`、`npm run test:workspace`、`npm run build`、`npm run test:gateway:integration` 驗證。
