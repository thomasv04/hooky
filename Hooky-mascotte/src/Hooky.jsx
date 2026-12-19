'use client'
import React, {useEffect,useRef,useState} from 'react'
import {createHooky} from './scene.js'

export default function Hooky({src='/hooky.glb',clip='Idle',loop=clip==='Idle',replay=0,
 label='Hooky',className,style,fallback=null}){
 const ref=useRef(null),controls=useRef(null)
 const [failed,setFailed]=useState(false)
 useEffect(()=>{
  const canvas=ref.current
  let scene,dead=false,visible=true,ready=false,frame=0,last=0
  setFailed(false)
  try{scene=createHooky(canvas,src)}catch(err){console.error(err);setFailed(true);return}
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)')
  const resize=()=>scene.resize(canvas.clientWidth,canvas.clientHeight,window.devicePixelRatio)
  function tick(now){
   scene.advance(Math.min(.05,(now-last)/1000))
   last=now;frame=requestAnimationFrame(tick)
  }
  function schedule(){
   cancelAnimationFrame(frame)
   if(ready&&visible&&!document.hidden&&!reduced.matches){
    last=performance.now();frame=requestAnimationFrame(tick)
   }
  }
  const api={clip:'Idle',loop:true,play(){
   if(!ready)return
   if(reduced.matches)scene.pose('Idle',0)
   else if(!scene.play(api.clip,api.loop))scene.play('Idle')
   schedule()
  }}
  controls.current=api
  const size=new ResizeObserver(resize)
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule()})
  size.observe(canvas);observer.observe(canvas)
  reduced.addEventListener('change',api.play)
  document.addEventListener('visibilitychange',schedule)
  resize()
  scene.ready.then(()=>{if(!dead){ready=true;api.play()}})
   .catch(err=>{if(!dead){console.error(err);setFailed(true)}})
  return ()=>{
   dead=true;cancelAnimationFrame(frame)
   reduced.removeEventListener('change',api.play)
   document.removeEventListener('visibilitychange',schedule)
   size.disconnect();observer.disconnect();controls.current=null;scene.dispose()
  }
 },[src])
 useEffect(()=>{
  const api=controls.current
  if(api){api.clip=clip;api.loop=loop;api.play()}
 },[src,clip,loop,replay])
 return <>
  <canvas ref={ref} className={className} role={label?'img':undefined} aria-label={label||undefined}
   aria-hidden={label?undefined:true} style={{display:'block',width:'100%',height:'auto',aspectRatio:'1',...style,...(failed?{display:'none'}:{})}} />
  {failed&&fallback}
 </>
}
