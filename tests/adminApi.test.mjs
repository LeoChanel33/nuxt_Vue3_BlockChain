import assert from 'node:assert/strict'
import test from 'node:test'
import {createServer} from 'node:http'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
const token='c'.repeat(64)
const admin={id:7,account:'admin_user_001',level:0,hashKey:'b'.repeat(64)}

test('正式 Nuxt 管理員代理保護憑證並核對身分，未登入或竄改時不會帶出資料',{timeout:20000},async()=>{
  const requests=[]
  let revoked=false
  const remote=createServer(async(req,res)=>{
    let raw='';for await(const chunk of req)raw+=chunk
    const input=raw?JSON.parse(raw):null
    requests.push({path:req.url,headers:req.headers})
    const respond=(status,code,message,data)=>{res.writeHead(status,{'content-type':'application/json'});res.end(JSON.stringify({code,message,data}))}
    if(req.url==='/eth/admin/api/auth/login'){
      if(input.account!==admin.account||input.password!=='test-password')return respond(401,14103,'管理員帳號或密碼不正確',null)
      return respond(200,14100,'管理員驗證成功',{admin,accessToken:token,expiresIn:900})
    }
    if(req.headers.authorization!==`Bearer ${token}`||revoked)return respond(401,11001,'登入憑證無效',null)
    if(req.url==='/eth/admin/api/auth/session')return respond(200,14100,'管理員驗證成功',admin)
    if(req.url==='/eth/admin/api/auth/logout'){revoked=true;return respond(200,0,'操作成功',null)}
    if(req.headers['x-admin-account']!==admin.account||req.headers['x-admin-level']!=='0'||req.headers['x-admin-hash-key']!==admin.hashKey)return respond(403,11002,'權限不足',null)
    return respond(200,14010,'待審核帳號查詢成功',[])
  })
  await new Promise(resolve=>remote.listen(0,'127.0.0.1',resolve))
  const reservation=createServer();await new Promise(resolve=>reservation.listen(0,'127.0.0.1',resolve))
  const port=reservation.address().port;await new Promise(resolve=>reservation.close(resolve))
  const server=spawn(process.execPath,['.output/server/index.mjs'],{cwd:new URL('..',import.meta.url),env:{...process.env,NITRO_PORT:String(port),NITRO_HOST:'127.0.0.1',NUXT_CLIENT_API_BASE:`http://127.0.0.1:${remote.address().port}`},windowsHide:true,stdio:['ignore','pipe','pipe']})
  let output='';server.stdout.on('data',chunk=>{output+=chunk});server.stderr.on('data',chunk=>{output+=chunk})
  const base=`http://127.0.0.1:${port}`
  const login=(body,extra={})=>fetch(`${base}/api/admin/login`,{method:'POST',headers:{'content-type':'application/json',...extra},body:JSON.stringify(body)})
  try{
    let ready=false
    for(let i=0;i<100;i++){try{if((await fetch(`${base}/api/registration/enterprises`)).ok){ready=true;break}}catch{}if(server.exitCode!==null)throw Error(output);await new Promise(resolve=>setTimeout(resolve,100))}
    assert.ok(ready,output)
    const denied=await fetch(`${base}/api/admin/clients/pending`,{headers:{Authorization:`Bearer ${token}`,'X-Admin-Account':admin.account,'X-Admin-Level':'0','X-Admin-Hash-Key':admin.hashKey}})
    assert.equal(denied.status,401);assert.equal(requests.length,0)
    assert.equal((await login({account:admin.account,password:'wrong'})).status,401)
    const valid=await login({account:admin.account,password:'test-password'})
    assert.equal(valid.status,200)
    const body=await valid.json();assert.deepEqual(body.data,admin);assert.equal(body.code,14100);assert.equal(JSON.stringify(body).includes(token),false)
    const cookie=valid.headers.get('set-cookie');assert.match(cookie,/HttpOnly/);assert.match(cookie,/SameSite=Strict/i);assert.match(cookie,/Max-Age=900/);assert.match(cookie,/Path=\/api\/admin/)
    const cookieHeader=cookie.split(';')[0]
    const session=await fetch(`${base}/api/admin/session`,{headers:{cookie:cookieHeader}})
    assert.equal(session.status,200);assert.deepEqual((await session.json()).data,admin)
    const headers={cookie:cookieHeader,'X-Admin-Account':admin.account,'X-Admin-Level':'0','X-Admin-Hash-Key':admin.hashKey}
    const pending=await fetch(`${base}/api/admin/clients/pending?date=2026-12-31`,{headers})
    assert.equal(pending.status,200);assert.equal((await pending.json()).code,14010);assert.equal(pending.headers.get('cache-control'),'no-store')
    const tampered=await fetch(`${base}/api/admin/clients/pending`,{headers:{...headers,'X-Admin-Hash-Key':'d'.repeat(64)}})
    assert.equal(tampered.status,403);assert.equal((await tampered.json()).data,null)
    assert.equal((await login({account:admin.account,password:'test-password'},{origin:'https://untrusted.example'})).status,403)
    assert.equal((await login({account:admin.account,password:'test-password'},{origin:'invalid-origin'})).status,403)
    const logout=await fetch(`${base}/api/admin/logout`,{method:'POST',headers:{cookie:cookieHeader}})
    assert.equal(logout.status,200);assert.match(logout.headers.get('set-cookie'),/Max-Age=0/)
    assert.equal((await fetch(`${base}/api/admin/clients/pending`,{headers})).status,401)
  }finally{const closed=once(server,'exit');server.kill();await closed;remote.closeAllConnections();await new Promise(resolve=>remote.close(resolve))}
})
