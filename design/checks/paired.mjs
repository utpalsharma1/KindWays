// Two isolated Chromium contexts, authenticated test identities, actual app/client and SDK, local emulator.
import {chromium} from '@playwright/test'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {CreateTableCommand,DynamoDBClient} from '@aws-sdk/client-dynamodb'
import {emulator} from './emulator.mjs'
import {dynamo} from '../server/dynamo.mjs'
import {identify,service} from '../server/service.mjs'
const shim=emulator()
const config={requestHandler:shim,region:'ap-south-1',endpoint:'http://127.0.0.1:18452',credentials:{accessKeyId:'test',secretAccessKey:'test'}}
const aws=new DynamoDBClient(config)
const TableName='kindways-app'
const db=dynamo(TableName,config)
const api=service(db)
const browser=await chromium.launch({args:['--disable-background-networking','--disable-component-update','--disable-sync','--host-resolver-rules=MAP * ~NOTFOUND']})
const errors=[],requests=[]
const pageContent=readFileSync('preview/KindWays.html','utf8').replace('<head>','<head><meta name="kw-client" content="fixture"><meta name="kw-host" content="https://fixture.invalid">')
const origin='https://kw.invalid'
let lost=false
async function connect(name){
 const page=await browser.newPage({offline:true,serviceWorkers:'block',viewport:{width:390,height:844},reducedMotion:'reduce'})
 page.setDefaultTimeout(14000)
 page.on('pageerror',e=>errors.push(e.message))
 await page.addInitScript(login=>sessionStorage.setItem('kw.access',login),name)
 const user=identify(name,name)
 await page.route(origin+'/**',async route=>{
   const r=route.request()
   if(r.url()===origin+'/')return route.fulfill({contentType:'text/html',body:pageContent})
   assert.equal(r.headers().authorization,'Bearer '+name)
   try{
    if(r.url()===origin+'/state')return route.fulfill({json:await api.read(user)})
    const cmd=r.postDataJSON()
    requests.push(cmd)
    const value=await api.send(user,cmd)
    if(cmd.action==='claim'&&!lost){lost=true;return route.abort()}
    return route.fulfill({json:value})
   } catch(e){return route.fulfill({status:e.status||500,json:{error:e.message}})}
 })
 await page.goto(origin)
 await page.getByRole('button',{name:'Sign out'}).waitFor()
 assert.equal(await page.getByRole('button',{name:'Demo scenarios'}).count(),0)
 return page
}
const click=(p,name)=>p.getByRole('button',{name,exact:true}).click()
const wait=(p,value)=>p.getByText(value,{exact:true}).first().waitFor()
async function count(page,title,n){
 await click(page,title)
 await page.locator('#count').fill(String(n))
 await page.locator('dialog button.primary').click()
}
try{
 await aws.send(new CreateTableCommand({TableName,BillingMode:'PAY_PER_REQUEST',AttributeDefinitions:[{AttributeName:'pk',AttributeType:'S'}],KeySchema:[{AttributeName:'pk',KeyType:'HASH'}]}))
 const phones=await Promise.all(['riya','rahul'].map(connect))
 const gps=phones[0]
 await gps.context().grantPermissions(['geolocation'])
 await gps.context().setGeolocation({latitude:29.1714,longitude:79.4886,accuracy:6})
 await gps.screenshot({path:'preview/Pickup.png'})
 await click(gps,'Locate me')
 await gps.locator('.kwGps').waitFor()
 assert.match(await gps.locator('.kwStats').innerText(),/To Udaan/)
 await gps.screenshot({path:'preview/LivePickup.png'})

 await Promise.all(phones.map(p=>click(p,'Claim this pickup')))
 await Promise.all(phones.map(p=>click(p,'Confirm pickup claim')))
 await Promise.all(phones.map(p=>p.getByRole('heading',{name:/Pickup taken|Pickup reserved/}).waitFor()))
 assert.equal(await gps.locator('.kwGps').count(),0)
 assert.ok(requests.every(cmd=>!JSON.stringify(cmd).includes('29.1714')&&!JSON.stringify(cmd).includes('79.4886')))
 const snapshot=await api.read(identify('imran','imran'))
 const [winner,loser]=snapshot.driver==='Riya'?phones:phones.reverse()
 assert.equal(snapshot.v,1)
 assert.equal(new Set(requests.map(c=>c.id)).size,2)
 assert.equal(requests.length,3)
 await Promise.all(phones.map(p=>p.reload()))
 await wait(winner,'Pickup reserved')
 await wait(loser,'Pickup taken')
 assert.equal(await loser.getByRole('button',{name:'Claim this pickup'}).count(),0)
 console.log('PASS two independent sessions with lost winner response, same ID retry and reload.')
 const centre=await connect('imran')
 await count(centre,'Confirm pickup',30)
 await wait(winner,'Report handover')
 const A=await connect('meera')
 await count(A,'Update need',10)
 await wait(winner,'The count changed')
 const dispatch=await connect('neha')
 await click(dispatch,'Send route to '+snapshot.driver)
 await click(dispatch,'Send for approval')
 await wait(winner,'Accept route')
 await winner.screenshot({path:'preview/LiveOffer.png'})
 await click(winner,'Accept route')
 await winner.getByRole('checkbox').check()
 await click(winner,'Confirm route')
 const B=await connect('arjun')
 for(const [shelter,n] of [[B,20],[A,10]]){
   await click(winner,'Report handover')
   await winner.locator('dialog button.primary').click()
   await count(shelter,'Count & confirm',n)
 }
 await wait(winner,'Deliveries complete')
 assert.deepEqual((await api.read(identify('neha','neha'))).state.received,{asha:10,seva:20})
 await wait(dispatch,'Start next practice delivery')
 assert.deepEqual(errors,[])
 console.log('PASS persistent pickup, two shelters, route approval, live polling and both confirmed receipts.')
}finally{await browser.close();shim.destroy()}
