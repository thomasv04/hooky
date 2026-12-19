import {preview} from 'vite'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const server=await preview({preview:{host:'127.0.0.1',open:false}})
const b=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']})
try{
 const errors=[]
 const p=await b.newPage({viewport:{width:1080,height:720}})
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(-240))})
 const loaded=p.waitForResponse(r=>r.url().endsWith('hooky.glb'))
 await p.goto(server.resolvedUrls.local[0]);assert.ok((await loaded).ok())
 await p.waitForTimeout(600)
 const buttons=p.locator('button');assert.equal(await buttons.count(),11)
 for(let i=10;i>=1;i--){await buttons.nth(i).click();await p.waitForTimeout(125)}
 await p.waitForTimeout(620)
 await p.screenshot({path:'apercus/react.png'})
 await p.setViewportSize({width:375,height:812})
 await p.emulateMedia({reducedMotion:'reduce'})
 await p.waitForTimeout(250)
 const before=await p.locator('canvas').screenshot()
 await buttons.nth(6).click()
 await p.waitForTimeout(400)
 assert.ok(before.equals(await p.locator('canvas').screenshot()))
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth===innerWidth))
 await p.screenshot({path:'apercus/mobile.png',fullPage:true})
 assert.deepEqual(errors,[])
 console.log('OK')
}finally{await b.close();await server.close()}
