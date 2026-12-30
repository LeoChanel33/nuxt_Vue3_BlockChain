import assert from 'node:assert/strict'
import test from 'node:test'
import { createJiti } from 'jiti'
const { createFeedbackService } = await createJiti(import.meta.url).import('../app/services/feedback.ts')

test('共用提示依序處理訊息，關閉舊提示不會誤關下一筆，狀態不跨 app 共用', async () => {
  const firstApp = createFeedbackService()
  const secondApp = createFeedbackService()
  const success = firstApp.success('已完成')
  const firstId = firstApp.current.value.id
  const error = firstApp.error({ message: '失敗', code: 14002 })
  assert.equal(secondApp.current.value, null)
  assert.equal(firstApp.current.value.variant, 'success')
  firstApp.dismiss(firstId)
  assert.equal(await success, null)
  assert.equal(firstApp.current.value.variant, 'error')
  assert.equal(firstApp.current.value.code, 14002)
  firstApp.dismiss(firstId)
  assert.equal(firstApp.current.value.variant, 'error')
  firstApp.dismiss(firstApp.current.value.id)
  await error
  assert.equal(firstApp.current.value, null)
})

test('文字輸入提示保留預設值並支援取消與確認', async () => {
  const feedback = createFeedbackService()
  const cancel = feedback.prompt({ message: '名稱', defaultValue: '原名稱' })
  assert.equal(feedback.current.value.mode, 'prompt')
  assert.equal(feedback.current.value.defaultValue, '原名稱')
  feedback.dismiss(feedback.current.value.id)
  assert.equal(await cancel, null)
  const accept = feedback.prompt({ message: '名稱' })
  feedback.dismiss(feedback.current.value.id, '新名稱')
  assert.equal(await accept, '新名稱')
})
