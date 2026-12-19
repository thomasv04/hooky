import React,{useState} from 'react'
import {createRoot} from 'react-dom/client'
import Hooky from './Hooky.jsx'
const clips={Idle:'Repos',Wave:'Salut',Joy:'Joie',Wink:'Clin d’œil',Think:'Réflexion',Surprise:'Surprise',Sad:'Tristesse',Talk:'Parole',Present:'Présentation',Celebrate:'Victoire',Sleep:'Sommeil'}
function Demo(){
 const [action,set]=useState({clip:'Idle',replay:0})
 return <>
  <figure><Hooky {...action} loop fallback={<p>WebGL indisponible</p>}/></figure>
  <article><small>STUDIO 3D &nbsp; / &nbsp; 11 ANIMATIONS</small>
   <h1>Hooky<span>.</span></h1>
   <section>{Object.entries(clips).map(([k,v])=>
    <button key={k} aria-pressed={k===action.clip} onClick={()=>set({clip:k,replay:action.replay+1})}>{v}</button>)}</section>
  </article>
 </>
}
createRoot(document.getElementById('root')).render(<React.StrictMode><Demo/></React.StrictMode>)
