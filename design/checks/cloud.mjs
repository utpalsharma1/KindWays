import {chromium} from '@playwright/test'
import assert from 'node:assert/strict'
const site=process.env.KW_SITE
assert.ok(site&&/^https:\/\/[a-z\d]+\.execute-api\.ap-south-1\.amazonaws\.com\/$/.test(site))
const browser=await chromium.launch()
try{
 const p=await browser.newPage({viewport:{width:390,height:844}})
 const res=await fetch(site)
 const html=await res.text()
 const headers={'content-security-policy':res.headers.get('content-security-policy'),'content-type':'text/html;charset=utf-8'}
 assert.equal(res.status,200)
 assert.ok(html.includes('kw-client'))
 await p.route(site,r=>r.fulfill({status:200,headers,body:html}))
 p.on('pageerror',e=>console.log(e.name))
 await p.goto(site)
 await p.getByRole('button',{name:'Sign in'}).waitFor({timeout:5000})
 await p.screenshot({path:'preview/Sign-in.png'})
 const auth=new URL(html.match(/name="kw-host" content="([^"]+)"/)[1])
 assert.equal(auth.hostname,'kindways-'+new URL(site).hostname.split('.')[0]+'.auth.ap-south-1.amazoncognito.com')
 let url
 await p.route(auth.origin+'/**',r=>{url=new URL(r.request().url());return r.abort()})
 await p.getByRole('button',{name:'Sign in'}).click()
 assert.equal(url.searchParams.get('redirect_uri'),site)
 assert.equal(url.searchParams.get('code_challenge_method'),'S256')
 assert.equal(url.searchParams.get('code_challenge').length,43)
 const response=await fetch(url)
 const form=await response.text()
 console.log('Cognito',response.status,new URL(response.url).pathname,'password form',form.includes('type="password"'))
 assert.equal(response.status,200)
 assert.ok(form.includes('type="password"'))
 for(const [path,method] of [['state','GET'],['commands','POST']]){
 const r=await fetch(site+path,{method})
 assert.equal(r.status,401)
 }
 console.log('PASS deployed HTML, CSP, PKCE redirect, Cognito sign-in page and unsigned requests')
}finally{await browser.close()}
