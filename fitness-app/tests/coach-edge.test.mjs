import assert from 'node:assert/strict'
import test from 'node:test'
import { handle } from '../supabase/functions/_shared/ai/handler.ts'
import { mock } from '../supabase/functions/_shared/ai/coach.ts'

const body = { request:crypto.randomUUID(), topic:'weekly', consent:false }
function request(data=body, token='Bearer test', origin='https://dinsarai.github.io') {
  return new Request('https://fixture.invalid', {method:'POST',headers:{authorization:token,origin},body:JSON.stringify(data)})
}
const db = { verify:async t=>t==='test'?'owner':null, reserve:async()=>true, finish:async()=>{},
  summary:async()=>({completed:1,partial:0,skipped:0,recovery:1,planned:0}) }

test('blocked requests never reach adapter',async()=>{
  let calls=0
  for(const [r,status] of [[request(body,''),401],[request(body,'Bearer invalid'),401],
    [request({...body,user_id:'other'}),400],[request({...body,topic:'x'.repeat(600)}),413],
    [request(body,'Bearer test','https://bad.invalid'),403]]) {
    assert.equal((await handle(r,db,async()=>calls++)).status,status)
  }
  assert.equal((await handle(request(),{...db,reserve:async()=>false},async()=>calls++)).status,429)
  assert.equal(calls,0)
})

test('only explicit consent loads a bounded summary',async()=>{
  let calls=0
  const gateway={...db,summary:()=>{calls++;return db.summary()}}
  for(const consent of [false,true]){
    const res=await handle(request({...body,consent}),gateway)
    assert.equal(res.status,200)
    assert.equal(!!(await res.json()).facts,consent)
  }
  assert.equal(calls,1)
})

test('malformed, unsafe, incomplete and failed adapters fail closed',async()=>{
  for(const adapter of [async()=>null,async()=>({...await mock(body),proposals:[{type:'sql'}]}),
    async()=>({topic:'weekly',message:'<script>private</script>'}),async()=>{throw Error('private')}]) {
    const res=await handle(request(),db,adapter)
    assert.equal(res.status,503)
    assert.doesNotMatch(await res.text(),/private/)
  }
  const delayed=()=>new Promise(resolve=>setTimeout(resolve,50))
  assert.equal((await handle(request(),db,delayed,10)).status,504)
})
