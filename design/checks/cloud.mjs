import {chromium} from '@playwright/test'
import assert from 'node:assert/strict'
const site=process.env.KW_SITE
assert.ok(site&&/^https:\/\/[a-z\d]+\.execute-api\.ap-south-1\.amazonaws\.com\/$/.test(site))
const browser=await chromium.launch({args:['--disable-background-networking','--disable-component-update','--disable-sync','--host-resolver-rules=MAP * ~NOTFOUND']})
try{
 const p=await browser.newPage({offline:true,serviceWorkers:'block',viewport:{width:390,height:844}})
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
 if(html.includes('name="kw-community"'))await p.getByRole('button',{name:'Team sign-in'}).click()
 assert.equal(url.searchParams.get('redirect_uri'),site)
 assert.equal(url.searchParams.get('code_challenge_method'),'S256')
 assert.equal(url.searchParams.get('code_challenge').length,43)
 const response=await fetch(url)
 const form=await response.text()
 console.log('Cognito',response.status,new URL(response.url).pathname,'password form',form.includes('type="password"'))
 assert.equal(response.status,200)
 assert.ok(form.includes('type="password"'))
 const protectedPaths=[['state','GET'],['commands','POST']]
 if(html.includes('name="kw-community"')){
  const host=new URL(html.match(/name="kw-community-host" content="([^"]+)"/)[1])
  assert.equal(host.origin, 'https://join-'+auth.hostname)
  await p.route(host.origin+'/**',r=>{url=new URL(r.request().url());return r.abort()})
  for(const register of [true,false]){
    await p.goto(site)
    await p.getByRole('button',{name:register?'Create account':'Sign in',exact:true}).click()
    await p.getByRole('button',{name:register?'Continue to sign-up':'Sign in with email',exact:true}).click()
    assert.equal(url.origin,host.origin)
    assert.equal(url.pathname,register?'/signup':'/oauth2/authorize')
    assert.equal(url.searchParams.get('redirect_uri'),site)
    assert.equal(url.searchParams.get('scope'),'openid email')
    assert.equal(url.searchParams.get('code_challenge_method'),'S256')
    assert.equal(url.searchParams.get('code_challenge').length,43)
    const res=await fetch(url)
    const page=await res.text()
    console.log('Community',res.status,new URL(res.url).pathname,'password field',page.includes('type="password"'))
    assert.equal(res.status,200)
    assert.ok(page.includes('type="password"'))
    if(register)assert.match(page,/sign up/i)
  }
  protectedPaths.push(['community/state','GET'],['community/commands','POST'])
 }
 for(const [path,method] of protectedPaths){
 const r=await fetch(site+path,{method})
 assert.equal(r.status,401)
 }
 console.log('PASS deployed HTML, CSP, PKCE redirect, Cognito sign-in page and unsigned requests')
}finally{await browser.close()}
