# 全站提示視窗

`app/plugins/feedback.ts` 為每個 Nuxt app 建立獨立的提示服務；`AppFeedback.vue` 由 `app/app.vue` 掛載一次。所有原生 alert 與管理頁文字輸入 prompt 已改用這個元件。各頁面呼叫 `useFeedback()`，不自行管理視窗狀態。

```ts
const feedback = useFeedback()
void feedback.success('帳號資料已更新。')
void feedback.error({ title: '註冊未完成', message: '帳號已存在。', code: 14002 })
void feedback.info('正在重新連接。')
const name = await feedback.prompt({ title: '新增功能', message: '請輸入功能名稱' })
```

共用深綠、米白配色；Success 使用綠色勾選，Error 使用暖紅色叉號。視窗採原生 dialog 的焦點管理與最上層顯示，支援 Escape、背景點擊、鍵盤操作與減少動態效果設定。多個提示依序顯示；文字輸入視窗取消時回傳 null，確認時回傳去除前後空白的內容。訊息以文字插值呈現，不插入 HTML。

註冊模組保留 API envelope，依 `code === 12000` 決定成功；錯誤時保留表單內容並顯示 Error。成功提示的帳號取自後端 `data.account`，確認後返回工作空間。審核與 Mail 通知文字見 `docs/registration.md`。

執行 `npm run test:feedback` 驗證提示佇列、跨 app 狀態隔離、視窗互動與註冊結果分流。
