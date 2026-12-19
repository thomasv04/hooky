import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import {writeFileSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
const v=await createServer({server:{host:'127.0.0.1',open:false,hmr:false,watch:null}})
await v.listen()
const b=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']})
try{
 const p=await b.newPage()
 p.on('pageerror',e=>console.log(e.message))
 p.on('console',e=>{if(e.type()==='error')console.log(e.text().slice(-300))})
 await p.goto(v.resolvedUrls.local[0]+'test.html')
 await p.evaluate(async()=>{
  const {createHooky}=await import('/src/scene.js')
  const c=document.createElement('canvas'),out=document.createElement('canvas')
  const s=createHooky(c);await s.ready
  s.resize(256,256)
  s.play('Wink',false)
  for(let i=0;i<32;i++)s.advance(.05)
  await Promise.resolve()
  s.advance(.3)
  const ctx=out.getContext('2d')
  window.sheet=(items,n,size)=>{
   out.width=n*size;out.height=Math.ceil(items.length/n)*size
   s.resize(size,size)
   ctx.fillStyle='#f7f6f2';ctx.fillRect(0,0,out.width,out.height)
   items.forEach(([name,t,angle],i)=>{
    s.pose(name,t,angle)
    ctx.drawImage(c,i%n*size,Math.floor(i/n)*size)
   })
   return out.toDataURL().split(',')[1]
  }
 })
 for(const [name,items,n,size] of [
  ['hooky',[[0],[Math.PI/2],[Math.PI],[-.65]].map(([a])=>['Idle',0,a]),4,420],
  ['expressions',[['Idle',0],['Wave',1],['Wink',.6],['Surprise',.6],['Think',1],['Joy',.65],['Sad',1],['Talk',.89],['Present',1.25],['Celebrate',.98],['Sleep',2],['Idle',.3,-.54]],4,320]
 ]){
  const data=await p.evaluate(args=>sheet(...args),[items,n,size])
  writeFileSync('apercus/'+name+'.png',Buffer.from(data,'base64'))
 }
 if(process.argv.includes('--film')){
  const film=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','24','-i','-','-an','-vcodec','libx264','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart','apercus/hooky.mp4'],{windowsHide:true})
  const done=once(film,'close')
  try{
   for(const [name,d] of [['Wave',2.4],['Wink',1.45],['Surprise',1.8],['Think',3],['Celebrate',2.8]]){
    for(let i=0;i<Math.round(d*24);i++){
     const data=await p.evaluate(args=>sheet([args],1,620),[name,i/24])
     if(!film.stdin.write(Buffer.from(data,'base64')))await once(film.stdin,'drain')
    }
   }
  }finally{film.stdin.end()}
  if((await done)[0])throw Error('ffmpeg')
 }
}finally{await b.close();await v.close()}
