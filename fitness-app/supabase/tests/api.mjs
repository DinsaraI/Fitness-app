// Opt-in only. Use two distinct, confirmed, empty users on a local test stack.
import { createClient } from '@supabase/supabase-js'
import assert from 'node:assert/strict'

const env = process.env
const url = env.TEST_SUPABASE_URL
if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(url ?? '') || env.TEST_WRITE !== 'local-only') {
  throw new Error('Use the local test stack with TEST_WRITE=local-only.')
}
const makeClient = () => createClient(url,env.TEST_PUBLISHABLE_KEY,{
  auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},
})
const anon=makeClient()
const tables=['profiles','fitness_preferences','baseline_records','challenges','training_sessions',
  'session_activities','session_logs','activity_logs','muscle_milestones']
async function login(prefix) {
  const db=makeClient()
  const {data,error}=await db.auth.signInWithPassword({
    email:env[prefix+'_EMAIL'],password:env[prefix+'_PASSWORD'],
  })
  if(error) throw new Error('Test sign-in failed')
  return {db,id:data.user.id}
}
async function ok(query) {
  const {data,error}=await query
  if(error) throw new Error('Unexpected Data API error '+error.code)
  return data
}
async function blocked(query) {
  const {data,error}=await query
  assert.ok(error || (Array.isArray(data) && data.length===0),'Expected denied or invisible rows')
}

const a=await login('TEST_A')
const b=await login('TEST_B')
assert.notEqual(a.id,b.id)
for(const table of tables) await blocked(anon.from(table).select('*'))
await blocked(anon.from('profiles').insert({id:a.id}))
await blocked(b.db.from('profiles').insert({id:a.id}))
const profile={name:'Local',experience:'Getting started',goals:['Improve endurance'],priority:'',equipment:[],
  time:'Flexible',days:[],activities:'',dislikes:''}
for(const {db,id} of [a,b]) {
  assert.equal((await ok(db.from('profiles').select('id'))).length,0,'Use fresh local users')
  for(let i=0;i<2;i++) {
    await ok(db.from('profiles').upsert({id,timezone:'UTC'},{onConflict:'id',ignoreDuplicates:true}))
    await ok(db.rpc('save_setup',{p_user:id,p_profile:profile,p_baseline:id===a.id
      ? [{movement:'push',variation:'Wall',repetitions:0}]:null}))
  }
  assert.equal((await ok(db.from('challenges').select('id'))).length,1)
}
const c=await ok(a.db.from('challenges').select('*').single())
const args={p_user:a.id,p_challenge:c.id,p_date:c.start_date,p_choices:[{key:'walk',name:'Walking',variation:'Self-selected'}]}
await blocked(b.db.rpc('schedule_session',{...args,p_user:b.id}))
const sid=await ok(a.db.rpc('schedule_session',args))
const act=await ok(a.db.from('session_activities').select('id').eq('session_id',sid).single())
const log={p_user:a.id,p_session:sid,p_seconds:30,p_outcome:'partial',p_results:[{id:act.id,status:'skipped',repetitions:null,seconds:0}]}
const ids=await Promise.all([ok(a.db.rpc('save_session',log)),ok(a.db.rpc('save_session',log))])
assert.equal(ids[0],ids[1])
await blocked(b.db.rpc('save_session',{...log,p_user:b.id}))
await blocked(b.db.from('session_activities').insert({user_id:b.id,session_id:sid,activity_key:'walk',label:'Walking',variation:'Indoors',sort_order:1}))
await blocked(b.db.from('profiles').update({display_name:'Changed'}).eq('id',a.id).select())
await blocked(b.db.from('baseline_records').delete().eq('user_id',a.id).select())
for(const table of tables) {
  await blocked(b.db.from(table).select('*').eq(table==='profiles'?'id':'user_id',a.id))
}
assert.equal((await ok(a.db.from('baseline_records').select('*'))).length,1)
assert.equal((await ok(a.db.from('profiles').select('display_name').single())).display_name,'Local')
assert.equal((await ok(a.db.from('session_logs').select('*'))).length,1)
assert.equal((await ok(a.db.from('activity_logs').select('*'))).length,1)
await a.db.auth.signOut({scope:'local'})
await blocked(a.db.from('profiles').select('*'))
await b.db.auth.signOut({scope:'local'})
console.log('PASS: local Data API isolation, profile setup, session retry and sign-out')
