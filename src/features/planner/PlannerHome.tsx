import {LockKeyhole,ChevronRight,Sparkles} from 'lucide-react';
import {JournalIllustration} from './JournalIllustration';
import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
const journals=[
 {to:'/planner/closet',title:'My Closet',description:'little looks & pretty things',tone:'closet',private:true},
 {to:'/trips',title:'Travel',description:'collecting little memories',tone:'travel',private:false},
 {to:'/planner/finances',title:'Finances',description:'our little fortune',tone:'finance',private:true},
 {to:'/planner/library',title:'My Library',description:'one more chapter',tone:'library',private:true}
] as const;
export function PlannerHome({financeAllowed=false}:{financeAllowed?:boolean}={}){
 const [now,setNow]=useState(()=>new Date());
 useEffect(()=>{const timer=window.setInterval(()=>setNow(new Date()),1000);return()=>window.clearInterval(timer);},[]);
 const hour=now.getHours(),greeting=hour<12?'Good morning':hour<18?'Good afternoon':'Good evening';
 return <main className="shell planner-shell journals-home scrapbook-home">
  <div className="scrapbook-spread"><div className="scrapbook-cover-page">{financeAllowed?<Link to="/planner/dashboard" className="journals-hero journals-dashboard-link" aria-label="Open my private dashboard"><JournalBanner now={now} greeting={greeting}/><span className="journals-dashboard-hint">My dashboard <ChevronRight size={14}/></span></Link>:<section className="journals-hero"><JournalBanner now={now} greeting={greeting}/></section>}</div>
  <div className="scrapbook-binding" aria-hidden="true">{Array.from({length:8},(_,i)=><span key={i}/>)}</div>
  <section className="scrapbook-journal-page"><h2 className="journals-label">My journals ♡</h2>
  <div className="journals-grid">{journals.filter(journal=>(journal.tone!=='finance'&&journal.tone!=='library')||financeAllowed).map(({to,title,description,tone,private:isPrivate})=><Link key={to} to={to} className={'journals-tile journals-'+tone}><JournalIllustration tone={tone}/><h2>{title}</h2><p>{description}</p>{isPrivate&&tone!=='closet'&&<small><LockKeyhole size={12}/> Private</small>}</Link>)}</div></section></div>
 </main>;
}

function JournalBanner({now,greeting}:{now:Date;greeting:string}){return <>   <div className="journals-clock"><time dateTime={now.toISOString()}>{now.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})}</time><span>{now.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'})}</span></div>
   <div className="journals-welcome"><small><Sparkles size={14}/> {greeting}</small><h1>My little life ♡</h1><p>A little space for everything.</p><svg className="journals-bow" aria-hidden="true" viewBox="0 0 100 86"><path d="M45 37 24 82 44 70 53 83 59 40M55 38 77 82 61 70 53 83 46 40" fill="#efb8ce" stroke="#a04b72" strokeWidth="2"/><path d="M48 32C14 4 3 12 5 33S19 56 48 40M52 32C86 4 97 12 95 33S81 56 52 40" fill="#f4c9da" stroke="#a04b72" strokeWidth="2"/><rect x="43" y="28" width="14" height="17" rx="5" fill="#e6a3bf" stroke="#a04b72" strokeWidth="2"/></svg></div>
</>;}
