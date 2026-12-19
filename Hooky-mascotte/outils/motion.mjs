import * as T from 'three'
const {sin,PI}=Math
const smooth=x=>T.MathUtils.smoothstep(x,0,1)
const bell=(t,c,r)=>smooth(1-Math.abs(t-c)/r)
export function animate(root){
 return Object.entries({Idle:5,Wave:2.4,Joy:1.9,Wink:1.45,Think:3,Surprise:1.8,Sad:2.6,Talk:2,Present:2.6,Celebrate:2.8,Sleep:4}).map(([name,d])=>{
  const tracks={},times=[],n=Math.round(d*24)
  for(let i=0;i<=n;i++){
   const u=i/n,t=u*d,a=u*2*PI,w=smooth(u/.24)*smooth((1-u)/.26),pulse=sin(a)
   times.push(t)
   const M=(obj,weights)=>{
    const m=root.getObjectByName(obj),v=m.morphTargetInfluences.map(()=>0)
    for(const [k,val] of Object.entries(weights))v[m.morphTargetDictionary[k]]=val
    push(obj+'.morphTargetInfluences',v)
   }
   function push(k,v){(tracks[k]??=[]).push(...v)}
   function rot(o,x,y,z){push(o+'.quaternion',new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ')).toArray())}
   let lift=.046*pulse,tilt=.026*pulse,yaw=.045*pulse,pitch=0,L=0,R=0,front=0,curl=0
   let eyes={},mouth={},wink=0
   switch(name){
    case 'Idle':
     eyes.Blink=bell(t,1.58,.133)+bell(t,4.14,.13)
     yaw+=.13*bell(t,3.22,.96)
     break
    case 'Wave':
     R=w*(1.91+.287*sin(3*a));L=.23*w;tilt=-.135*w;front=.23*w;curl=.36*w
     mouth.Laugh=.57*w;eyes.Blink=bell(t,1.91,.123)
     break
    case 'Joy':
    case 'Celebrate':{
     const jump=sin(a*(name==='Joy'?1:2))**2
     lift+=w*(.08+.21*jump)-.09*bell(u,.125,.11)
     tilt+=.14*w*sin(2*a);pitch=-.11*w
     L=R=w*(1.15+.68*jump);curl=.75*w
     eyes.Joy=w;mouth.Laugh=w;break
    }
    case 'Wink':
     wink=w*w;tilt=.18*w;L=w*1.14;R=.32*w;mouth.Laugh=.39*w;curl=.7*w;break
    case 'Think':
     yaw=.39*w;pitch=-.23*w;tilt=.17*w;mouth.Flat=.94*w
     eyes.Blink=bell(u,.2,.043)+bell(u,.81,.043)
     R=.14*w;L=.63*w;front=.34*w;break
    case 'Surprise':
     eyes.Wide=w;mouth.Round=w;pitch=-.13*w;lift+=w*.105+.142*bell(u,.28,.16)
     L=R=w*(.73+.37*bell(u,.29,.2));front=.35*w;break
    case 'Sad':
     pitch=.218*w;tilt=-.082*w;lift-=.128*w
     eyes.Worry=w;mouth.Frown=w;L=R=-.19*w;front=.35*w;break
    case 'Talk':
     mouth.Talk=w*(.5+.47*sin(5*a))
     mouth.Round=.85*bell(u,.548,.069)*(1-mouth.Talk)
     L=w*(.39+.32*sin(a));R=w*(.39-.32*sin(a));front=.29*w
     pitch=.083*w*sin(2*a);eyes.Blink=bell(t,1.49,.12);break
    case 'Present':
     L=w*1.06;R=.17*w;front=.3*w;yaw=.38*w;tilt=.11*w;curl=.48*w
     mouth.Laugh=.3*w;eyes.Blink=bell(t,.41,.122);break
    case 'Sleep':
     lift-=.14*w;pitch=.21*w;tilt=.1*w;eyes.Sleep=w;mouth.Flat=w;L=R=-.13*w;break
   }
   push('Float.position',[0,lift,0]);rot('Float',pitch,yaw,tilt)
   rot('Antenna',-.36*pitch,0,-.39*tilt+.046*sin(a*2)+.18*lift)
   for(const [s,k,b] of [[1,'L',L],[-1,'R',R]]){
    rot('Shoulder_'+k,-front,0,s*(.355+b+.047*pulse))
    M('Fin_'+k,{Curl:curl*(.74+.26*sin(3*a))})
    M('Eye_'+k,k==='L'&&wink?{Blink:wink}:eyes)
   }
   M('Mouth',mouth)
  }
  return new T.AnimationClip(name,d,Object.entries(tracks).map(([k,v])=>{
   const Track=k.endsWith('quaternion')?T.QuaternionKeyframeTrack:k.endsWith('position')?T.VectorKeyframeTrack:T.NumberKeyframeTrack
   return new Track(k,times,v).optimize()
  }))
 })
}
