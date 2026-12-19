import {emulator} from './emulator.mjs'
// Test only against a loopback emulator. Each run uses a new table.
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {CreateTableCommand,DynamoDBClient,ScanCommand,DeleteTableCommand} from '@aws-sdk/client-dynamodb'
import {directory} from '../server/members.mjs'
import {dynamo} from '../server/dynamo.mjs'
import {identify,service} from '../server/service.mjs'
import {ref} from '../model.ts'
const shim=emulator()
const config={requestHandler:shim,region:'ap-south-1',endpoint:'http://127.0.0.1:18452',credentials:{accessKeyId:'test',secretAccessKey:'test'}}
const aws=new DynamoDBClient(config)
const TableName='kw-'+randomUUID()
await aws.send(new CreateTableCommand({TableName,BillingMode:'PAY_PER_REQUEST',AttributeDefinitions:[{AttributeName:'pk',AttributeType:'S'}],KeySchema:[{AttributeName:'pk',KeyType:'HASH'}]}))
try{
const db=dynamo(TableName,config)
const app=service(db)
const [r,h,i,m,a,d]=['riya','rahul','imran','meera','arjun','neha'].map(name=>identify('test-'+name,name))
const members=directory(db)
await members.apply('tester',{role:'asha',name:'Test User'},'user@example.org')
const list=await members.list(d)
const person=list.people[0].id
await members.decide(d,{id:person,action:'approve',revision:list.revision})
const approved=await members.resolve('tester')
assert.equal(approved.role,'asha')
await members.decide(d,{id:person,action:'revoke',revision:list.revision+1})
await assert.rejects(app.send(approved,{id:randomUUID(),action:'recount',v:0,n:29}),e=>e.status===409)
assert.equal((await app.read(m)).state.demand.asha,30)
console.log('PASS revoked role cannot commit a stale write through DynamoDB.')
let v=0
const cmd=(action,n=0,key='')=>({id:randomUUID(),v,action,n,key})
async function send(user,action,n=0,key=''){
 const value=await app.send(user,cmd(action,n,key))
 assert.equal(value.v,++v)
}
const denied=async(user,c,status)=>assert.rejects(app.send(user,c),e=>e.status===status)
await denied(i,cmd('claim'),403)
await denied(r,{...cmd('claim'),role:'dispatch'},400)
let first
for(let round=1;round<=20;round++){
 const [one,two]=round%2?[r,h]:[h,r]
 const jobs=[one,two].map(u=>[u,cmd('claim')])
 const outputs=await Promise.allSettled(jobs.map(([u,p])=>app.send(u,p)))
 assert.equal(outputs.filter(x=>x.status==='fulfilled').length,1,JSON.stringify(outputs))
 const winner=outputs.findIndex(x=>x.status==='fulfilled')
 const [driver,payload]=jobs[winner]
 const loser=jobs[1-winner][0]
 v++
 assert.equal((await app.read(loser)).state.stage,'lost')
 assert.equal((await app.read(driver)).state.stage,'claimed')
 assert.deepEqual(await app.send(driver,payload),outputs[winner].value)
 if(round===1){
  first=[driver,payload,outputs[winner].value]
  const rows=(await aws.send(new ScanCommand({TableName}))).Items.map(r=>r.pk.S)
  for(const kind of ['#reservation','#event#','#command#'])assert.equal(rows.filter(k=>k.includes(kind)).length,1)
  await denied(driver,{...payload,n:5},409)
  await denied(loser,cmd('report'),403)
 }
 await send(i,'pickup',30)
 if(round===1){
   await send(m,'recount',10)
   await send(d,'propose')
   await send(driver,'accept')
   await send(driver,'report')
   const key=ref((await app.read(a)).state)
   await denied(m,cmd('receive',20,key),403)
   const receipt=cmd('receive',20,key)
   const paired=await Promise.allSettled([app.send(a,receipt),app.send(d,cmd('phone',20,key))])
   assert.equal(paired.filter(x=>x.status==='fulfilled').length,1)
   v++
   assert.equal((await app.read(i)).state.held,10)
   await denied(a,cmd('receive',20,key),409)
 }
 await send(driver,'report')
 const state=(await app.read(m)).state
 await send(m,'receive',round===1?10:round===2?25:30,ref(state))
 if(round===2){
   const c=(await app.read(d)).state.cases[0]
   await send(d,'close',0,c.id)
   await send(d,'locate',0,c.id)
   await send(i,'recover',5,c.id)
 }
 const snapshot=await app.read(d)
 assert.equal(snapshot.state.stage,'finished')
 assert.equal(snapshot.state.held,0)
 assert.equal(snapshot.state.received.asha+snapshot.state.received.seva+snapshot.state.returned,30)
 await send(d,'again')
}
assert.deepEqual(await service(dynamo(TableName,config)).send(first[0],first[1]),first[2])
console.log('PASS 20 paired claims, access checks, durable replay, changed payload, split, competing receipts, counted recovery. Version',v)
}finally{try{await aws.send(new DeleteTableCommand({TableName}))}finally{shim.destroy()}}
