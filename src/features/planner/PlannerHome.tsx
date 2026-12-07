import {LockKeyhole,ChevronRight,Sparkles} from 'lucide-react';
import {JournalIllustration} from './JournalIllustration';
import {useEffect,useMemo,useState} from 'react';
import {Link} from 'react-router-dom';
import {localDate,daysUntil} from '../../lib/dates';
import {shiftDate,useCalendarSnapshots} from '../trips/calendarModel';
import {agendaEntries} from '../trips/components/HomeAgenda';
import {checklistApi} from '../checklists/api';
import type {MemberTrip} from '../trips/accountApi';
import {pickAdventure,type SummaryBill} from './lifeDashboardModel';
const journals=[
 {to:'/planner/closet',title:'My Closet',description:'little looks & pretty things',tone:'closet',private:true},
 {to:'/trips',title:'Travel',description:'collecting little memories',tone:'travel',private:false},
 {to:'/planner/finances',title:'Finances',description:'our little fortune',tone:'finance',private:true},
 {to:'/planner/library',title:'My Library',description:'one more chapter',tone:'library',private:true}
] as const;
export function PlannerHome({financeAllowed=false,subject='',trips=[]}:{financeAllowed?:boolean;subject?:string;trips?:MemberTrip[]}={}){
 const [now,setNow]=useState(()=>new Date());
 useEffect(()=>{const timer=window.setInterval(()=>setNow(new Date()),1000);return()=>window.clearInterval(timer);},[]);
 const hour=now.getHours(),greeting=hour<12?'Good morning':hour<18?'Good afternoon':'Good evening';
 return <main className="shell planner-shell journals-home scrapbook-home">
  <div className="scrapbook-spread"><div className="scrapbook-cover-page">{financeAllowed?<section className="journals-hero journals-personal"><Link className="journals-welcome-link" to="/planner/dashboard" aria-label="Open my private dashboard"><JournalBanner now={now} greeting={greeting}/></Link><HomeSnapshot key={subject} subject={subject} trips={trips} now={now}/><Link to="/planner/dashboard" className="journals-dashboard-hint">Open my dashboard <ChevronRight size={14}/></Link></section>:<section className="journals-hero"><JournalBanner now={now} greeting={greeting}/></section>}</div>
  <div className="scrapbook-binding" aria-hidden="true">{Array.from({length:8},(_,i)=><span key={i}/>)}</div>
  <section className="scrapbook-journal-page"><h2 className="journals-label">My journals ♡</h2>
  <div className="journals-grid">{journals.filter(journal=>(journal.tone!=='finance'&&journal.tone!=='library')||financeAllowed).map(({to,title,description,tone,private:isPrivate})=><Link key={to} to={to} className={'journals-tile journals-'+tone}><JournalIllustration tone={tone}/><h2>{title}</h2><p>{description}</p>{isPrivate&&tone!=='closet'&&<small><LockKeyhole size={12}/> Private</small>}</Link>)}</div></section></div>
 </main>;
}

function JournalBanner({now,greeting}:{now:Date;greeting:string}){return <>   <div className="journals-clock"><time dateTime={now.toISOString()}>{now.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})}</time><span>{now.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'})}</span></div>
   <div className="journals-welcome"><small><Sparkles size={14}/> {greeting}</small><h1>My little life ♡</h1><p>A little space for everything.</p><svg className="journals-bow" aria-hidden="true" viewBox="0 0 100 86"><path d="M45 37 24 82 44 70 53 83 59 40M55 38 77 82 61 70 53 83 46 40" fill="#efb8ce" stroke="#a04b72" strokeWidth="2"/><path d="M48 32C14 4 3 12 5 33S19 56 48 40M52 32C86 4 97 12 95 33S81 56 52 40" fill="#f4c9da" stroke="#a04b72" strokeWidth="2"/><rect x="43" y="28" width="14" height="17" rx="5" fill="#e6a3bf" stroke="#a04b72" strokeWidth="2"/></svg></div>
</>;}

async function homeRead<T>(path:string):Promise<T>{const r=await fetch(path,{credentials:'same-origin',cache:'no-store',redirect:'error'});if(!r.ok)throw Error();return r.json();}
function HomeSnapshot({subject,trips,now}:{subject:string;trips:MemberTrip[];now:Date}){
 const today=localDate(now),trip=pickAdventure(trips,today);
 const activeTrips=useMemo(()=>trips.filter(t=>t.startDate<=shiftDate(today,1)&&t.endDate>=shiftDate(today,-1)),[trips,today]);
 const calendar=useCalendarSnapshots(activeTrips);
 const [counts,setCounts]=useState<{key:string;bills?:number;outfits?:number;packed?:number;total?:number}>({key:''});
 const key=subject+':'+today+':'+(trip?.id||'');
 useEffect(()=>{let active=true;setCounts({key});const save=(v:Partial<typeof counts>)=>{if(active)setCounts(c=>({...c,...v,key}));};
 void homeRead<SummaryBill[]>('/api/finance/bills?month='+today.slice(0,7)).then(rows=>save({bills:rows.filter(b=>!b.paid&&b.due_date===today).length}),()=>{});
 void homeRead<{entries:{day:string;status:string}[]}>('/api/closet/wear').then(v=>save({outfits:v.entries.filter(e=>e.day===today&&e.status==='planned').length}),()=>{});
 if(trip)void checklistApi().list({accountId:subject,tripId:trip.id}).then(rows=>{const items=rows.filter(i=>i.kind==='packing');save({packed:items.filter(i=>i.done).length,total:items.length});},()=>{});
 return()=>{active=false;};},[key]);
 const data=counts.key===key?counts:{key};
 const activities=calendar.snapshots.flatMap(s=>agendaEntries(s,now)).filter(a=>a.day===0).length;
 const first=new Date(now.getFullYear(),now.getMonth(),1),last=new Date(now.getFullYear(),now.getMonth()+1,0).getDate();
 return <div className="home-snapshot"><section className="home-countdown"><h3>My little countdown ♡</h3>{trip?<Link to={'/trips/'+encodeURIComponent(trip.id)}><strong>{trip.name}</strong><span>{trip.startDate>today?daysUntil(trip.startDate,today)+' days to go':'Adventure in progress'}</span>{data.total!==undefined&&data.total>0&&<><progress aria-label="Packing progress" value={data.packed||0} max={data.total}/><small>{data.packed}/{data.total} packed</small></>}</Link>:<small>No upcoming adventures</small>}</section><section className="home-little-things"><h3>Today's little things</h3><Link to="/planner/finances">♡ Bills due <strong>{data.bills??'—'}</strong></Link><Link to="/planner/closet?tab=calendar">♡ Planned outfits <strong>{data.outfits??'—'}</strong></Link><Link to="/calendar">♡ Travel plans <strong>{calendar.loading||calendar.failed?'—':activities}</strong></Link></section><section className="home-mini-calendar"><h3>{now.toLocaleDateString(undefined,{month:'long',year:'numeric'})}</h3><div>{['M','T','W','T','F','S','S'].map((d,i)=><small key={i}>{d}</small>)}{Array.from({length:(first.getDay()+6)%7},(_,i)=><span key={'b'+i}/>)}{Array.from({length:last},(_,i)=><span key={i} aria-current={i+1===now.getDate()?'date':undefined}>{i+1}</span>)}</div></section></div>;
}
