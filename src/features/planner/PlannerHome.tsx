import {ArrowLeft,Plane,Wallet,LockKeyhole,BookOpen,ChevronRight,Sparkles} from 'lucide-react';
import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
const journals=[
 {to:'/trips',title:'Travel',description:'Trips & adventures',Icon:Plane,tone:'travel',private:false},
 {to:'/planner/finances',title:'Finances',description:'Money & monthly plans',Icon:Wallet,tone:'finance',private:true},
 {to:'/planner/library',title:'My Library',description:'Stories & little obsessions',Icon:BookOpen,tone:'library',private:true}
];
export function PlannerHome(){
 const [now,setNow]=useState(()=>new Date());
 useEffect(()=>{const timer=window.setInterval(()=>setNow(new Date()),1000);return()=>window.clearInterval(timer);},[]);
 const hour=now.getHours(),greeting=hour<12?'Good morning':hour<18?'Good afternoon':'Good evening';
 return <main className="shell planner-shell journals-home">
  <Link to="/trips" className="planner-text-back"><ArrowLeft size={18}/> Back to travel</Link>
  <section className="journals-hero">
   <div className="journals-clock"><time dateTime={now.toISOString()}>{now.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})}</time><span>{now.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'})}</span></div>
   <div className="journals-welcome"><small><Sparkles size={14}/> {greeting}</small><h1>My little life ♡</h1><p>A little space for everything.</p></div>
  </section>
  <h2 className="journals-label">My journals</h2>
  <div className="journals-grid">{journals.map(({to,title,description,Icon,tone,private:isPrivate})=><Link key={to} to={to} className={'journals-tile journals-'+tone}><div className="journals-tile-top"><span className="journals-tile-icon"><Icon size={24}/></span><ChevronRight size={18}/></div><h2>{title}</h2><p>{description}</p>{isPrivate&&<small><LockKeyhole size={12}/> Private</small>}</Link>)}</div>
 </main>;
}
