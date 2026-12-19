import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

export function createHooky(canvas,url='/hooky.glb'){
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-2,2,2,-2,.1,30)
 camera.position.set(0,.39,8);camera.lookAt(0,.39,0)
 const light=(x,y,z,color,intensity)=>{
  const l=new T.DirectionalLight(color,intensity)
  l.position.set(x,y,z);scene.add(l)
 }
 scene.add(new T.HemisphereLight(0xfffaff,0xd4e7fc,1.65))
 light(-3,4,4,0xfff5ec,2.3)
 light(4,1,3,0xd8eeff,.51)
 light(1,3,-4,0xb7faff,1.56)
 let mixer,model,current,disposed=false
 const actions=new Map()
 const draw=()=>renderer.render(scene,camera)
 function resize(w,h,dpr=1){
  if(!w||!h)return
  const size=2.28*Math.max(1,h/w)
  camera.top=size;camera.bottom=-size;camera.right=size*w/h;camera.left=-camera.right
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(2,dpr));renderer.setSize(w,h,false);draw()
 }
 function play(name,repeat=true,fade=.2){
  const next=actions.get(name)
  if(!next)return false
  next.reset().setLoop(repeat?T.LoopRepeat:T.LoopOnce,repeat?Infinity:1)
  next.clampWhenFinished=!repeat
  if(current&&next!==current){
   if(fade>0){current.fadeOut(fade);next.fadeIn(fade)}
   else current.stop()
  }
  current=next;next.play();mixer.update(0);draw()
  return true
 }
 function release(o){o.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.dispose()}})}
 const ready=new GLTFLoader().loadAsync(url).then(({scene:group,animations})=>{
  if(disposed){release(group);return}
  model=group;scene.add(model)
  mixer=new T.AnimationMixer(model)
  for(const clip of animations)actions.set(clip.name,mixer.clipAction(clip))
  mixer.addEventListener('finished',e=>{if(e.action===current)queueMicrotask(()=>{if(!disposed&&current===e.action&&current.paused)play('Idle')})})
  play('Idle')
 })
 return {ready,resize,play,advance(dt){if(mixer){mixer.update(dt);draw()}},
  pose(name,t,angle=0){
   mixer.stopAllAction();current=null;model.rotation.y=angle
   if(!play(name,true,0))throw Error('Unknown clip '+name)
   mixer.update(t);draw()
  },
  dispose(){
   disposed=true
   if(model){mixer.stopAllAction();mixer.uncacheRoot(model);release(model)}
   renderer.dispose()
  }
 }
}
