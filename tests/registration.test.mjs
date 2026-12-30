import assert from 'node:assert/strict'
import test from 'node:test'
import { createServer } from 'node:http'
import { createJiti } from 'jiti'

const jiti = createJiti(import.meta.url)
const { registerAccount, ClientRegistrationError } = await jiti.import('../server/services/registrationService.ts')
const { validateRegistration } = await jiti.import('../server/utils/registrationValidation.ts')
const { registrationEnterprises } = await jiti.import('../server/config/registrationEnterprises.ts')
const { enterpriseLabel } = await jiti.import('../shared/utils/registration.ts')
const { createBlockchainGateway } = await jiti.import('../app/services/gateway/createBlockchainGateway.ts')
const payload = {
  account: ' test-user ', password: 'secret-password', mail: 'user@example.com',
  phone: '0912345678', address: '台北市測試地址',
  main_company: enterpriseLabel(registrationEnterprises[0]),
}

async function withBackend(handler, run) {
  const server = createServer(async (request, response) => {
    const chunks = []
    for await (const chunk of request) chunks.push(chunk)
    const body = JSON.parse(Buffer.concat(chunks).toString())
    const result = handler(request, body)
    response.writeHead(result.status, { 'content-type': 'application/json' })
    response.end(JSON.stringify(result.body))
  })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  try { await run(`http://127.0.0.1:${server.address().port}`) }
  finally { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)) }
}

test('註冊模組分派 GET / POST；請求不帶入 certification、錢包、額外權限或確認密碼', async () => {
  const requests = []
  const gateway = createBlockchainGateway(async request => { requests.push(request); return {} })
  await gateway.call({ module: 'registrationEnterprises', params: {} })
  await gateway.call({ module: 'registration', params: { ...payload, certification: true, hash_key: 'secret', main_account: 'admin', wallet_account: 'wallet', confirmPassword: 'secret', level: 0 } })
  assert.deepEqual(requests[0], { path: '/registration/enterprises', method: 'GET' })
  assert.deepEqual(requests[1], { path: '/registration/accounts', method: 'POST', body: payload })
})

test('註冊轉送 Client_APIController，轉換 mainCompany，密碼交由後端雜湊且不傳送 server 欄位', async () => {
  let calls = 0
  await withBackend((request, body) => {
    calls++
    assert.equal(request.method, 'POST')
    assert.equal(request.url, '/eth/client/api/accounts/register')
    assert.deepEqual(body, {
      account: 'test-user', password: payload.password, mail: payload.mail,
      phone: payload.phone, address: payload.address, mainCompany: payload.main_company,
    })
    return { status: 201, body: { code: 12000, message: '使用者註冊成功', data: { id: 7, account: 'test-user', certification: false, hashKey: 'private-key', password: 'private-hash' } } }
  }, async base => {
    assert.deepEqual(await registerAccount(payload, base), { code: 12000, message: '使用者註冊成功', data: { id: 7, account: 'test-user', certification: false } })
    assert.equal(calls, 1)
  })
})

test('無效資料、企業及越權欄位不會寫入；密碼保留原始空白', async () => {
  let calls = 0
  await withBackend(() => { calls++; return { status: 500, body: {} } }, async base => {
  for (const body of [null, [], {}, { ...payload, mail: 'invalid' }, { ...payload, account: ' ' },
    { ...payload, phone: '' }, { ...payload, address: 'x'.repeat(256) },
    { ...payload, password: 'short' }, { ...payload, password: ' '.repeat(8) },
    { ...payload, main_company: '不存在' }, { ...payload, certification: false }, { ...payload, certification: true },
    ...['level', 'create_date', 'create_account', 'hash_key', 'main_account', 'wallet_account'].map(field => ({ ...payload, [field]: 'forged' }))]) {
    await assert.rejects(registerAccount(body, base), error => error.statusCode === 400)
  }
  assert.equal(calls, 0)
  assert.equal(validateRegistration({ ...payload, password: ' password ' }).password, ' password ')
  })
})

test('保留後端重複帳號業務碼，錯誤不重試且不洩漏服務內部細節', async () => {
  for (const status of [400, 409, 500]) {
    let calls = 0
    await withBackend(() => {
      calls++
      return { status, body: { code: status === 409 ? 14002 : 10999, message: status === 500 ? 'SQL internal details' : '公開錯誤', data: null } }
    }, async base => {
      await assert.rejects(registerAccount(payload, base), error => status === 500
        ? error.statusCode === 503 && !error.message.includes('SQL')
        : error instanceof ClientRegistrationError && error.statusCode === status && error.response.code === (status === 409 ? 14002 : 10999))
      assert.equal(calls, 1)
    })
  }
})

test('後端成功回應必須包含有效帳號、ID 與未認證狀態', async () => {
  for (const data of [null, {}, { id: 0, account: 'test-user', certification: false }, { id: 1, account: 'wrong-user', certification: false }, { id: 1, account: 'test-user', certification: true }]) {
    await withBackend(() => ({ status: 201, body: { code: 12000, message: 'created', data } }), async base => {
      await assert.rejects(registerAccount(payload, base), error => error.statusCode === 502)
    })
  }
})

test('後端無法連線時回 503，不會假造註冊成功', async () => {
  await assert.rejects(registerAccount(payload, 'http://127.0.0.1:1'), error => error.statusCode === 503)
})

test('重複 Mail 的業務碼 14003 原樣傳回前端 Error 提示', async () => {
  await withBackend(() => ({ status: 409, body: { code: 14003, message: '此電子郵件已註冊，請使用其他 Mail', data: null } }), async base => {
    await assert.rejects(registerAccount(payload, base), error => error instanceof ClientRegistrationError
      && error.statusCode === 409 && error.response.code === 14003
      && error.response.message === '此電子郵件已註冊，請使用其他 Mail')
  })
})

test('固定企業名稱與編號可組合，選項唯一且符合 main_company 長度', () => {
  assert.equal(registrationEnterprises.length, 100)
  assert.equal(new Set(registrationEnterprises.map(enterprise => enterprise.enterprises_number)).size, 100)
  for (const enterprise of registrationEnterprises) {
    assert.match(enterprise.enterprises_number, /^\d{8}$/)
    assert.ok(enterpriseLabel(enterprise).length <= 255)
  }
})
