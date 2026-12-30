import assert from 'node:assert/strict'
import test from 'node:test'
import {createJiti} from 'jiti'
const {createBlockchainGateway}=await createJiti(import.meta.url).import('../app/services/gateway/createBlockchainGateway.ts')

test('管理員登入僅送帳密，查詢以 headers 傳送資料庫身分，不把 hash_key 放進網址',async()=>{
  const requests=[]
  const gateway=createBlockchainGateway(async request=>{requests.push(request);return {code:14010,data:[]}})
  await gateway.call({module:'adminLogin',params:{account:'admin_user_001',password:'test-password',level:0,hashKey:'forged'}})
  await gateway.call({module:'adminSession',params:{}})
  await gateway.call({module:'pendingClients',params:{admin:{id:7,account:'admin_user_001',level:0,hashKey:'b'.repeat(64)},date:'2026-12-31'}})
  assert.deepEqual(requests[0],{path:'/admin/login',method:'POST',body:{account:'admin_user_001',password:'test-password'}})
  assert.deepEqual(requests[1],{path:'/admin/session',method:'GET'})
  assert.deepEqual(requests[2],{path:'/admin/clients/pending',method:'GET',query:{date:'2026-12-31'},headers:{'X-Admin-Account':'admin_user_001','X-Admin-Level':'0','X-Admin-Hash-Key':'b'.repeat(64)}})
})
