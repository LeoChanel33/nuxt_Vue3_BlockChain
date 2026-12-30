import assert from 'node:assert/strict'
import test from 'node:test'
import { createJiti } from 'jiti'

const jiti = createJiti(import.meta.url)
const { unwrapApiResponse, normalizeApiError, ApiResponseError } = await jiti.import('../app/services/gateway/apiResponse.ts')

test('解開 Spring 成功 envelope，保留非零情境碼的查詢資料', () => {
  const rows = [{ id: 1 }]
  assert.equal(unwrapApiResponse({ code: 0, message: '成功', data: rows }), rows)
  assert.equal(unwrapApiResponse({ code: 12000, message: '註冊成功', data: rows }), rows)
  assert.equal(unwrapApiResponse({ code: 17101, message: '找不到資料', data: rows }), rows)
  assert.equal(unwrapApiResponse({ code: 0, message: '刪除成功', data: null }), null)
  assert.equal(unwrapApiResponse({ code: 0, message: '查詢成功', data: false }), false)
})

test('本站 demo 與註冊 API 原格式可繼續使用', () => {
  const original = { account: 'demo', data: [1] }
  assert.equal(unwrapApiResponse(original), original)
  assert.equal(unwrapApiResponse('文字'), '文字')
  assert.equal(unwrapApiResponse(null), null)
})

test('HTTP 錯誤保留業務碼與可公開訊息', () => {
  const failure = { statusCode: 409, data: { code: 14002, message: '客戶帳號已存在', data: null } }
  const error = normalizeApiError(failure)
  assert.ok(error instanceof ApiResponseError)
  assert.equal(error.code, 14002)
  assert.equal(error.statusCode, 409)
  assert.equal(error.message, '客戶帳號已存在')
  assert.equal(error.cause, failure)
  assert.equal(normalizeApiError(error), error)
})

test('網路與本站錯誤保留原物件', () => {
  const error = new Error('network unavailable')
  assert.equal(normalizeApiError(error), error)
})
