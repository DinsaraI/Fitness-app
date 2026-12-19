// Run only against an ephemeral PGlite database. Auth claims are simulated here.
import { PGlite } from '@electric-sql/pglite'
import { readdir, readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const db = new PGlite()
const a = '00000000-0000-4000-8000-000000000001'
const b = '00000000-0000-4000-8000-000000000002'
const sql = async (s,args=[]) => (await db.query(s,args)).rows
const scalar = async (s,args) => Object.values((await sql(s,args))[0])[0]
const deny = async (s,args,code) => assert.rejects(sql(s,args), e => !code || e.code === code)
try {
  await db.exec(`create role anon; create role authenticated; create schema auth;
    create table auth.users(id uuid primary key);
    insert into auth.users values ('${a}'),('${b}');
    create function auth.uid() returns uuid language sql stable as 'select current_setting(''test.uid'',true)::uuid';
    grant usage on schema auth to authenticated, anon;`)
  const dir = 'supabase/migrations/'
  for (const name of (await readdir(dir)).sort()) {
    await db.exec(await readFile(dir+name,'utf8'))
    console.log(name,'applied')
  }
  const tables = (await sql("select tablename from pg_tables where schemaname='public' and rowsecurity")).map(r=>r.tablename)
  assert.equal(tables.length,9)
  const profile = {name:'Test',experience:'Getting started',goals:['Improve endurance'],priority:'',days:[],equipment:[],time:'Flexible',activities:'',dislikes:''}
  const obs = [{movement:'push',variation:'Wall',repetitions:0},{movement:'squat',variation:'Chair',repetitions:null}]
  const setup = 'select save_setup($1,$2,$3)'
  const create = 'select schedule_session($1,$2,$3,$4)'
  const save = 'select save_session($1,$2,10,$3,$4)'
  const choices = [{key:'walk',name:'Walking',variation:'Indoors'}]
  const json = JSON.stringify
  await db.exec("set role authenticated")
  const login = async id=>sql("select set_config('test.uid',$1,false)",[id])
  await login(a)
  for(let i=0;i<2;i++) await sql("insert into profiles (id,timezone) values ($1,'Asia/Colombo') on conflict(id) do nothing",[a])
  await deny(setup,[a,json({...profile,goals:['invalid']}),null],'23514')
  await sql(setup,[a,json({...profile,equipment:['Bodyweight','Resistance bands','Gym access']}),null])
  const expanded=['exercise_mat','dumbbells','resistance_bands','rowing_machine','other:Foam roller']
  await sql(setup,[a,json({...profile,equipment:expanded}),null])
  assert.deepEqual(await scalar('select equipment from fitness_preferences'),expanded)
  await deny(setup,[a,json({...profile,equipment:['unknown']}),null],'23514')
  await deny(setup,[a,json({...profile,equipment:['other:'+'a'.repeat(81)]}),null],'23514')
  await sql(setup,[a,json(profile),json(obs)])
  await sql(setup,[a,json(profile),null])
  assert.equal(await scalar('select count(*)::int from challenges'),1)
  assert.deepEqual((await sql('select repetitions from baseline_records order by movement_id')).map(x=>x.repetitions),[0,null])
  const challenge=await scalar('select id from challenges')
  const day=await scalar('select start_date::text from challenges')
  const tomorrow=await scalar('select (start_date+1)::text from challenges')
  const sid=await scalar(create,[a,challenge,day,json(choices)])
  const activity=await scalar('select id from session_activities')
  const payload=[{id:activity,status:'skipped',repetitions:0,seconds:null}]
  const lid=await scalar(save,[a,sid,'partial',json(payload)])
  assert.equal(lid,await scalar(save,[a,sid,'partial',json(payload)]))
  await deny(save,[a,sid,'completed',json([{...payload[0],repetitions:-1}])],'23514')
  assert.equal(await scalar('select outcome from session_logs'),'partial')
  await sql("update training_sessions set scheduled_date=$1,plan='rescheduled' where id=$2",[tomorrow,sid])
  const second=await scalar(create,[a,challenge,day,json(choices)])
  await deny(save,[a,second,'completed',json(payload)],'23503')
  assert.equal(await scalar('select count(*)::int from session_logs'),1)
  assert.equal(await scalar('select count(*)::int from activity_logs'),1)
  assert.equal(lid,await scalar(save,[a,sid,'completed',json([{...payload[0],status:'completed'}])]))
  await db.exec(`reset role; insert into muscle_milestones values ('${a}','core','foundation',now()); set role authenticated;`)
  for(const t of tables) assert.ok(await scalar('select count(*)::int from '+t))
  await login(b)
  for(const t of tables) assert.equal(await scalar('select count(*)::int from '+t),0)
  await deny('insert into profiles (id) values ($1)',[a],'42501')
  await sql('insert into profiles (id) values ($1)',[b])
  await sql(setup,[b,json(profile),'[]'])
  await deny(setup,[a,json(profile),null],'P0001')
  await deny(create,[b,challenge,day,json(choices)],'P0001')
  await deny(save,[b,sid,'partial',json(payload)],'P0002')
  await deny("insert into session_logs(user_id,session_id,elapsed_seconds,outcome) values ($1,$2,0,'completed')",[b,second],'23503')
  assert.deepEqual(await sql("update profiles set display_name='other' where id=$1 returning id",[a]),[])
  assert.deepEqual(await sql('delete from baseline_records where user_id=$1 returning id',[a]),[])
  await db.exec('reset role; set role anon;')
  for(const t of tables) await deny('select * from '+t,[],'42501')
  await deny('insert into profiles(id) values($1)',[b],'42501')
  await deny(setup,[a,json(profile),null],'42501')
  console.log('PASS: simulated roles, ownership, cross-session integrity, setup, corrections, retries, rescheduling, rollback and anonymous denial')
} catch(e) {
  console.error(e.message, e.code, e.where, e.detail, e.position)
  process.exitCode=1
} finally { await db.close() }
