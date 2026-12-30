# 管理員驗證與待審核帳號查詢

連接目前的示範錢包後，進入管理頁，使用管理員帳密完成「管理員帳號驗證」。頁面會自動讀取真實待審核帳號，可依申請日期篩選或帶出全部資料。原本的 `admin_user_001` 已透過後端 JPA 建立在本機 `eth20.eth_admin`，沿用原示範帳號資料與密碼，權限為 `0`。密碼以 PBKDF2 儲存，`hash_key` 由既有的 `ClientHashKeyGenerator.generateHashKey()` 產生，前端不再保存寫死的密碼或 hash。

錢包連線只控制介面入口。後端需要有效的管理員登入憑證，並於每次資料查詢重新核對 `eth_admin` 的帳號、權限及 `hash_key`，因此自行修改前端狀態不會取得資料。

## 模組與路由

| Gateway 模組 | Nuxt API | Spring Boot API |
| --- | --- | --- |
| `adminLogin` | `POST /api/admin/login` | `POST /eth/admin/api/auth/login` |
| `adminSession` | `GET /api/admin/session` | `GET /eth/admin/api/auth/session` |
| `pendingClients` | `GET /api/admin/clients/pending?date=yyyy-MM-dd` | `GET /eth/admin/api/clients/pending?date=yyyy-MM-dd` |
| 登出 | `POST /api/admin/logout` | `POST /eth/admin/api/auth/logout` |

登入只提交 `account`、`password`。Nuxt server 將後端的 15 分鐘 Redis 登入憑證存入 HttpOnly、SameSite=Strict Cookie；瀏覽器 JSON 僅收到驗證後的管理員身分。查詢由模組送出 `X-Admin-Account`、`X-Admin-Level`、`X-Admin-Hash-Key`，Nuxt 再加入 Cookie 對應的 Bearer 憑證轉送後端；hash 不放在網址。管理員/客戶 CRUD 也使用同一驗證，避免繞過查詢入口。登出會撤銷憑證，過期需重新驗證。

| HTTP / code | 意義 |
| --- | --- |
| `200 / 14100` | 管理員驗證或還原登入成功 |
| `200 / 14010` | 待審核帳號查詢成功，空結果為 `data: []` |
| `401 / 14103` | 管理員帳號或密碼錯誤 |
| `401 / 11001` | 憑證缺少、過期或已撤銷 |
| `403 / 11002` | 帳號、level、hash_key 或憑證綁定的資料庫身分不符合 |

查詢只包含 `certification=0`，依 `create_date` 由舊到新、再依 `id` 排序，NULL 日期置後；回傳資料不包含客戶密碼或 hash_key。審核通過、拒絕及寄信流程仍維持既有示範功能。

執行 `npm.cmd run build` 後，可用 `npm.cmd run test:admin` 驗證前端模組及正式 Nuxt 代理。後端驗證由 `AdminAuthorizationIntegrationTests` 與原有 pending/CRUD/registration 整合測試涵蓋。
