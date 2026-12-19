import * as T from 'three'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {writeFileSync} from 'node:fs'
import validator from 'gltf-validator'
import {animate} from './motion.mjs'
globalThis.FileReader=class{async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend()}}
const {sin,cos,PI,sqrt,abs,sign}=Math
const pow=(v,e)=>sign(v)*abs(v)**e
function mat(name,color,roughness=.45,metalness=.04){
 return new T.MeshStandardMaterial({name,color,roughness,metalness})
}
const mint=mat('Turquoise satin',0x40d4ca,.51), navy=mat('Bleu ocean',0x305f99,.4,.15),glass=mat('Ecran indigo',0x142143,.48,.09),seam=mat('Joint',0x112544),orange=mat('Ambre',0xff922e,.38)
const light=new T.MeshBasicMaterial({name:'LED',color:0x84faff})
function add(parent,name,g,m,x=0,y=0,z=0){
 const o=g?new T.Mesh(g,m):new T.Group()
 o.name=name;o.position.set(x,y,z);parent?.add(o);return o
}
const root=add(null,'Hooky'),body=add(root,'Float')
function grid(n,h,fn,reverse=false,morphs=[]){
 const geo=new T.BufferGeometry(),indices=[]
 const verts=f=>{
  const a=[]
  for(let j=0;j<=h;j++)for(let i=0;i<n;i++)a.push(...f(2*PI*i/n,j/h))
  return new T.Float32BufferAttribute(a,3)
 }
 const pos=verts(fn)
 geo.setAttribute('position',pos)
 for(let j=0;j<h;j++)for(let i=0;i<n;i++){
  const a=j*n+i,b=j*n+(i+1)%n
  indices.push(a,a+n,b,b,a+n,b+n)
 }
 if(reverse)indices.reverse()
 geo.setIndex(indices);geo.computeVertexNormals()
 if(morphs.length){
  geo.morphTargetsRelative=true
  geo.morphAttributes.position=morphs.map(([name,f])=>{
   const attr=verts(f);attr.name=name
   for(let i=0;i<attr.array.length;i++)attr.array[i]-=pos.array[i]
   return attr
  })
 }
 return geo
}
const height=1.38,depth=.916,expo=.81
function shell(x,y){return depth*sqrt(Math.max(0,(1-abs(y/height)**(2/expo))**expo-x*x))}
const hull=grid(72,52,(a,t)=>{
 const b=(t-.5)*PI,r=cos(b)**expo
 return [sin(a)*r,pow(sin(b),expo)*height,cos(a)*r*depth]
},true)
function gradient(g,f){
 const p=g.attributes.position,col=[]
 for(let i=0;i<p.count;i++){
  const k=f(p.getX(i),p.getY(i),p.getZ(i));col.push(k,k,k)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(col,3));mint.vertexColors=true
}
gradient(hull,(x,y,z)=>1-.22*Math.exp(-((y+.22)**2*6+z*z*18))*(abs(x)>.8?1:0)-.12*Math.exp(-((x*x+z*z)*12))*(y>1?1:0))
add(body,'Shell',hull,mint)
const cy=.46
function screen(x,y){return shell(x,y)+.036+.043*(1-(x/.73)**2-((y-cy)/.54)**2)}
function panel(name,material,levels){
 add(body,name,grid(80,levels.length-1,(a,t)=>{
  const [r,d]=levels[Math.round(t*(levels.length-1))]
  const x=.72*r*pow(cos(a),.77),y=cy+.535*r*pow(sin(a),.77)
  return [x,y,screen(x,y)+d]
 }),material)
}
panel('Display',glass,Array.from({length:15},(_,i)=>[i/14,0]))
panel('Seal',seam,[[.982,.002],[1.013,.003],[1.022,-.007]])
panel('Bezel',navy,[[1.006,-.005],[1.011,.008],[1.03,.021],[1.053,.026],[1.078,.019],[1.096,.003],[1.105,-.015],[1.107,-.048]])
// Face drawn as conformal geometry, with one continuous surface per glyph.
function glyph(name,shapes){
 const defs=Object.entries(shapes).map(([label,form])=>[label,(a,r)=>{
  const [x,y]=form(r*cos(a),r*sin(a))
  return [x,y,screen(x,y)+.019+.004*(1-r*r)]
 }])
 return add(body,name,grid(36,5,defs[0][1],false,defs.slice(1)),light)
}
for(const s of [-1,1]){
 const suffix=s===1?'L':'R'
 const eye=(w,h,curve=0,slope=0,dy=0)=>(u,v)=>[s*.289+w*u,.532+dy+h*v+curve*(.42-u*u)+slope*s*u]
 glyph('Eye_'+suffix,{Open:eye(.126,.169),Blink:eye(.126,.019,0,0,-.015),Joy:eye(.139,.041,.105),Worry:eye(.108,.131,0,-.055,-.04),Wide:eye(.149,.198),Sleep:eye(.138,.031,-.066,0,-.034)})
 const joint=add(body,'Shoulder_'+suffix,null,null,s*.948,.096,0)
 joint.rotation.z=s*.355
 const arm=bend=>(a,t)=>{
  const b=t*PI,r=sin(b)**.91*(1-.09*cos(b)),u=(1-cos(b))*.5
  return [.186*r*sin(a)+s*bend*u*u,-.916*u+.106,.257*r*cos(a)+bend*u*u*.6]
 }
 const fin=grid(36,26,arm(0),false,[['Curl',arm(.136)]])
 gradient(fin,(x,y)=>.99-.28*Math.exp(-((y+.03)**2)*15))
 add(joint,'Fin_'+suffix,fin,mint)
}
const mouth=(w,h,c,dy=0)=>(u,v)=>{
 if(h>.06 && c!==0)return [w*u,.184+dy+h*v+c*u*u]
 const x=c===0?u:pow(u,.77)
 const b=c===0?0:Math.min(1,abs(x)/(1-h*.89/w))
 const y=c===0?v:v*sqrt(Math.max(0,1-((abs(x)-b*(1-h*.89/w))*w/(h*.89))**2)/Math.max(.00001,1-u*u))
 return [w*x,.184+dy+h*y+c*b*b]
}
glyph('Mouth',{Smile:mouth(.201,.036,.069),Laugh:mouth(.231,.094,.092,.01),Round:mouth(.087,.103,0,.03),Frown:mouth(.162,.031,-.07,.043),Flat:mouth(.141,.024,0,.017),Talk:mouth(.148,.072,.036,.018)})
const base=add(body,'Socket',new T.SphereGeometry(1,36,16),navy,0,1.355,0)
base.scale.set(.205,.153,.205)
const antenna=add(body,'Antenna',null,null,0,1.42,0)
const path=new T.CurvePath()
path.add(new T.LineCurve3(new T.Vector3(),new T.Vector3(0,.448,0)))
const V=(x,y)=>new T.Vector3(x,y,0)
path.add(new T.CubicBezierCurve3(V(0,.448),V(0,.825),V(.483,.825),V(.483,.448)))
path.add(new T.LineCurve3(V(.483,.448),V(.483,.3)))
add(antenna,'Hook',new T.TubeGeometry(path,52,.063,16,false),navy)
add(antenna,'Beacon',new T.SphereGeometry(.149,32,20),orange,.483,.3,0)
root.traverse(o=>o.geometry?.deleteAttribute('uv'))
const animations=animate(root)
const glb=await new GLTFExporter().parseAsync(root,{binary:true,animations,trs:true})
const report=await validator.validateBytes(new Uint8Array(glb))
writeFileSync('apercus/validation.json',JSON.stringify(report,null,2))
console.log(glb.byteLength,report.issues.numErrors,report.issues.numWarnings,report.issues.messages.slice(0,2))
if(report.issues.numErrors)throw Error('GLB')
writeFileSync('public/hooky.glb',Buffer.from(glb))
