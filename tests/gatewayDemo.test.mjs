import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createServer } from 'node:net'
import { createServer as createHttpServer } from 'node:http'
import { once } from 'node:events'
import test from 'node:test'

test('正式建置的示範頁及 API 可正常執行，並拒絕無效參數', { timeout: 20000 }, async () => {
  // 使用空閒埠，避免影響正在執行的開發伺服器。
  const socket = createServer()
  socket.listen(0, '127.0.0.1')
  await once(socket, 'listening')
  const port = socket.address().port
  await new Promise((resolve) => socket.close(resolve))

  const registrations = []
  const backend = createHttpServer(async (request, response) => {
    const chunks = []
    for await (const chunk of request) chunks.push(chunk)
    registrations.push({ path: request.url, method: request.method, body: JSON.parse(Buffer.concat(chunks).toString()) })
    response.writeHead(registrations.length === 1 ? 201 : 409, { 'content-type': 'application/json' })
    response.end(JSON.stringify(registrations.length === 1
      ? { code: 12000, message: '使用者註冊成功', data: { id: 9, account: 'integration-user', certification: false } }
      : { code: 14002, message: '客戶帳號已存在', data: null }))
  })
  await new Promise(resolve => backend.listen(0, '127.0.0.1', resolve))
  const backendBase = `http://127.0.0.1:${backend.address().port}`

  const server = spawn(process.execPath, ['.output/server/index.mjs'], {
    cwd: new URL('..', import.meta.url),
    env: { ...process.env, NITRO_PORT: String(port), NITRO_HOST: '127.0.0.1', NUXT_CLIENT_API_BASE: backendBase },
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  let output = ''
  server.stdout.on('data', (chunk) => { output += chunk })
  server.stderr.on('data', (chunk) => { output += chunk })
  const base = `http://127.0.0.1:${port}`
  const sender = '0x71C7656EC7ab88b098defB751B7401B5f6d8976F'
  try {
    let ready = false
    for (let attempt = 0; attempt < 100; attempt++) {
      if (server.exitCode !== null) throw new Error(output)
      try {
        const response = await fetch(`${base}/api/demo/blocks?blockNumber=latest`)
        if (response.ok) { ready = true; break }
      } catch { /* 等待伺服器啟動 */ }
      await new Promise((resolve) => setTimeout(resolve, 100))
    }
    assert.ok(ready, output || 'Server failed to start')
    const page = await fetch(`${base}/gatewayDemo`)
    assert.equal(page.status, 200)
    assert.match(await page.text(), /區塊鏈模組中介站範例/)

    const workspace = await fetch(`${base}/blockMain`)
    assert.equal(workspace.status, 200)
    const workspaceHtml = await workspace.text()
    for (const label of ['交易紀錄', '帳戶管理', '合作帳戶', '註冊帳號']) {
      assert.ok(workspaceHtml.includes(label))
    }
    assert.doesNotMatch(workspaceHtml, /id="history-modal"/)
    assert.doesNotMatch(workspaceHtml, /href="\/blockAdmin"/)
    const enterpriseResponse = await fetch(`${base}/api/registration/enterprises`)
    assert.equal(enterpriseResponse.status, 200)
    const enterprises = await enterpriseResponse.json()
    assert.equal(enterprises.length, 100)
    assert.match(enterprises[0].enterprises_number, /^\d{8}$/)
    assert.equal(enterpriseResponse.headers.get('cache-control'), 'no-store')
    const invalidRegistration = await fetch(`${base}/api/registration/accounts`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ account: 'incomplete' }),
    })
    assert.equal(invalidRegistration.status, 400)
    const registrationRequest = {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        account: 'integration-user', password: 'test-password', mail: 'test@example.com', phone: '0912345678',
        address: '測試地址', main_company: `${enterprises[0].enterprises_name} / ${enterprises[0].enterprises_number}`,
      }),
    }
    const registration = await fetch(`${base}/api/registration/accounts`, registrationRequest)
    assert.equal(registration.status, 201)
    assert.deepEqual(await registration.json(), { code: 12000, message: '使用者註冊成功', data: { id: 9, account: 'integration-user', certification: false } })
    assert.equal(registrations.length, 1)
    assert.equal(registrations[0].path, '/eth/client/api/accounts/register')
    assert.equal(registrations[0].method, 'POST')
    assert.deepEqual(Object.keys(registrations[0].body).sort(), ['account', 'password', 'mail', 'phone', 'address', 'mainCompany'].sort())
    const duplicateRegistration = await fetch(`${base}/api/registration/accounts`, registrationRequest)
    assert.equal(duplicateRegistration.status, 409)
    assert.equal((await duplicateRegistration.json()).code, 14002)
    assert.equal(registrations.length, 2, 'POST 不會自動重試')
    backend.closeAllConnections()
    await new Promise(resolve => backend.close(resolve))
    const unavailableRegistration = await fetch(`${base}/api/registration/accounts`, registrationRequest)
    assert.equal(unavailableRegistration.status, 503, '後端無法連線時不會假造成功')
    const adminPage = await fetch(`${base}/blockAdmin`, { redirect: 'manual' })
    assert.equal(adminPage.status, 302)
    assert.equal(adminPage.headers.get('location'), '/blockMain')
    const legacyHistory = await fetch(`${base}/queryTransfer`, { redirect: 'manual' })
    assert.equal(legacyHistory.status, 302)
    assert.equal(legacyHistory.headers.get('location'), '/blockMain')

    const user = await fetch(`${base}/api/demo/users?address=${sender}`)
    assert.equal(user.status, 200)
    assert.equal((await user.json()).address, sender)

    const block = await fetch(`${base}/api/demo/blocks?blockNumber=0`)
    assert.equal(block.status, 200)
    assert.equal((await block.json()).number, 0)

    const transfer = await fetch(`${base}/api/demo/transfers`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ sender, receiver: sender, amount: 1 }),
    })
    assert.equal(transfer.status, 200)
    assert.match((await transfer.json()).transactionHash, /^0x[a-f0-9]{64}$/)

    for (const query of ['-1', '1.5', '', '9007199254740992', 'latest&blockNumber=1']) {
      assert.equal((await fetch(`${base}/api/demo/blocks?blockNumber=${query}`)).status, 400)
    }
    assert.equal((await fetch(`${base}/api/demo/users?address=invalid`)).status, 400)
    const invalidTransfer = await fetch(`${base}/api/demo/transfers`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ sender, receiver: sender, amount: 0 }),
    })
    assert.equal(invalidTransfer.status, 400)
  } finally {
    if (backend.listening) { backend.closeAllConnections(); await new Promise(resolve => backend.close(resolve)) }
    const exited = once(server, 'exit')
    server.kill()
    if (server.exitCode === null) await exited
  }
})
