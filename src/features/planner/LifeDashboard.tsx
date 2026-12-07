import {useEffect,useMemo,useState,type ReactNode} from 'react';
import {Link} from 'react-router-dom';
import {BookOpen,CalendarDays,ChevronRight,Plane,RefreshCw,Shirt,Wallet} from 'lucide-react';
import {JournalHomeBack} from '../../app/JournalHomeBack';
import {localDate,daysUntil,formatDate} from '../../lib/dates';
import {shiftDate,useCalendarSnapshots} from '../trips/calendarModel';
import {agendaEntries} from '../trips/components/HomeAgenda';
import {checklistApi} from '../checklists/api';
import type {MemberTrip} from '../trips/accountApi';
import type {Book} from '../library/bookModel';
import {upcomingBills,pickAdventure,type SummaryBill} from './lifeDashboardModel';

type Outfit={id:string;day:string;name:string;person?:string;status:string;tripId?:string;tripName?:string;pieces:{id:string;name:string}[]};
type Packing={done:number;total:number};
type Result<T>={status:'loading'|'error'}|{status:'ready';data:T};
async function read<T>(path:string,init?:RequestInit):Promise<T>{
 const r=await fetch(path,{...init,credentials:'same-origin',cache:'no-store',redirect:'error'});
 if(!r.ok)throw Error('Unable to load summary');
 return r.json() as Promise<T>;
}
function useSummary<T>(key:string,load:()=>Promise<T>):Result<T>{
 const [state,setState]=useState<{key:string;value:Result<T>}>({key:'',value:{status:'loading'}});
 useEffect(()=>{let active=true;setState({key,value:{status:'loading'}});void load().then(data=>{if(active)setState({key,value:{status:'ready',data}});},()=>{if(active)setState({key,value:{status:'error'}});});return()=>{active=false;};},[key]);
 return state.key===key?state.value:{status:'loading'};
}
function Status({status}:{status:'loading'|'error'}){return <p className="life-muted" role={status==='error'?'alert':'status'}>{status==='loading'?'Loading…':'Unable to load. Refresh to retry.'}</p>;}
function Panel({title,icon,tone,to,children}:{title:string;icon:ReactNode;tone:string;to:string;children:ReactNode}){
 return <section className={'life-panel life-'+tone}><Link className="life-panel-heading" to={to}><span>{icon}<h2>{title}</h2></span><ChevronRight size={17}/></Link>{children}</section>;
}
function Thumbnail({src,label,book=false}:{src:string;label:string;book?:boolean}){
 const [failed,setFailed]=useState(false);
 return <span className={book?'life-book-cover':'life-garment'}>{src&&!failed?<img src={src} alt={label} loading="lazy" referrerPolicy="no-referrer" onError={()=>setFailed(true)}/>:book?<BookOpen size={24}/>:<Shirt size={22}/>}</span>;
}
const money=(n:number)=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(n/100);
export function LifeDashboard({subject,trips}:{subject:string;trips:MemberTrip[]}){
 const [now,setNow]=useState(()=>new Date()),[revision,setRevision]=useState(0);
 useEffect(()=>{const tick=()=>setNow(new Date());const focus=()=>{tick();setRevision(v=>v+1);};const timer=setInterval(tick,60000);window.addEventListener('focus',focus);return()=>{clearInterval(timer);window.removeEventListener('focus',focus);};},[]);
 const today=localDate(now),end=shiftDate(today,6),key=subject+':'+today+':'+revision;
 const adventure=pickAdventure(trips,today);
 const agendaTrips=useMemo(()=>trips.filter(t=>t.endDate>=shiftDate(today,-1)&&t.startDate<=shiftDate(today,2)),[trips,today]);
 const calendar=useCalendarSnapshots(agendaTrips);
 const outfits=useSummary<Outfit[]>(key,async()=>{const data=await read<{entries:Outfit[]}>('/api/closet/wear');return data.entries.filter(e=>e.day===today&&(e.status==='planned'||e.status==='worn'));});
 const books=useSummary<Book[]>(key,async()=>{const data=await read<{books:Book[]}>('/api/library/books');return data.books.filter(b=>b.status==='reading');});
 const bills=useSummary<SummaryBill[]>(key,async()=>{
  const months=[...new Set([today.slice(0,7),end.slice(0,7)])];
  const rows=await Promise.all(months.map(async month=>{
   await read('/api/finance/bills/generate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({month})});
   return read<SummaryBill[]>('/api/finance/bills?month='+month);
  }));
  return upcomingBills(rows.flat(),today,end);
 });
 const packing=useSummary<Packing|null>(key+':'+(adventure?.id||''),async()=>{
  if(!adventure)return null;
  const rows=(await checklistApi().list({accountId:subject,tripId:adventure.id})).filter(i=>i.kind==='packing');
  return {done:rows.filter(i=>i.done).length,total:rows.length};
 });
 const agenda=calendar.snapshots.flatMap(s=>agendaEntries(s,now)).sort((a,b)=>a.day-b.day||(a.time||'99:99').localeCompare(b.time||'99:99'));
 const tripPath=adventure?'/trips/'+encodeURIComponent(adventure.id):'/trips';
 const refresh=()=>{setNow(new Date());setRevision(v=>v+1);calendar.retry();};
 return <main className="shell planner-shell life-dashboard">
  <div className="life-back"><JournalHomeBack color="#947044"/></div>
  <header className="life-heading"><div><small>MY LITTLE LIFE</small><h1>Today, at a glance ♡</h1><p>{now.toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'})}</p></div><button type="button" onClick={refresh} aria-label="Refresh dashboard"><RefreshCw size={18}/></button></header>
  <div className="life-grid"><div className="life-column life-column-primary"><Panel title="My next adventure" tone="travel" icon={<Plane size={19}/>} to={tripPath}>
    {adventure?<><Link className="life-trip" to={tripPath}><strong>{adventure.name}</strong><span>{adventure.startDate>today?daysUntil(adventure.startDate,today)+' days to go':'Day '+(daysUntil(today,adventure.startDate)+1)+' of '+(daysUntil(adventure.endDate,adventure.startDate)+1)}</span><small>{formatDate(adventure.startDate)} – {formatDate(adventure.endDate)}</small></Link>{packing.status==='ready'?packing.data&&packing.data.total>0?<Link className="life-packing" to={tripPath+'/lists'}><span>Packed <strong>{packing.data.done}/{packing.data.total}</strong></span><progress aria-label="Packing progress" value={packing.data.done} max={packing.data.total}/></Link>:<p className="life-muted">No packing items yet.</p>:<Status status={packing.status}/>}</>:<p className="life-muted">No upcoming adventures.</p>}
   </Panel><Panel title="Upcoming bills" tone="finance" icon={<Wallet size={19}/>} to="/planner/finances">
    {bills.status!=='ready'?<Status status={bills.status}/>:<><div className="life-bill-total"><strong>{money(bills.data.reduce((sum,b)=>sum+(b.amount_cents??0),0))}</strong><small>Unpaid · next 7 days{bills.data.some(b=>b.amount_cents==null)?' · amounts TBD':''}</small></div>{bills.data.length?bills.data.slice(0,6).map(b=><div className={'life-line'+(b.due_date===today?' life-due-today':'')} key={b.id}><span><strong>{b.name}</strong><small>{b.due_date===today?'Today':formatDate(b.due_date)}{b.person?' · '+b.person:''}</small></span><strong>{b.amount_cents==null?'TBD':money(b.amount_cents)}</strong></div>):<p className="life-muted">No unpaid bills in the next 7 days.</p>}{bills.data.length>6&&<Link className="life-more" to="/planner/finances">View all {bills.data.length} bills →</Link>}</>}
   </Panel><Panel title="Travel agenda" tone="travel" icon={<CalendarDays size={19}/>} to="/calendar">
    {calendar.loading?<Status status="loading"/>:!agenda.length&&!calendar.failed?<p className="life-muted">Nothing scheduled today or tomorrow.</p>:null}
    {agenda.slice(0,8).map(a=><Link className="life-line life-agenda-line" key={a.key} to={a.path}><span><strong>{a.title}</strong><small>{a.day===0?'Today':'Tomorrow'} · {a.time||'Anytime'} · {a.detail}</small></span><ChevronRight size={16}/></Link>)}
    {calendar.failed&&<Status status="error"/>}{agenda.length>8&&<Link className="life-more" to="/calendar">View full agenda →</Link>}
   </Panel></div><div className="life-column life-column-secondary"><Panel title="Today's outfits" tone="closet" icon={<Shirt size={19}/>} to="/planner/closet?tab=calendar">
    {outfits.status!=='ready'?<Status status={outfits.status}/>:outfits.data.length?outfits.data.map(o=><Link className="life-outfit" key={o.id} to={o.tripId?'/trips/'+encodeURIComponent(o.tripId)+'/lists?closetTab=outfits&outfitId='+encodeURIComponent(o.id.replace(/^trip-plan-/,'')):'/planner/closet?tab=calendar'}><div className="life-garments">{o.pieces.map(p=><Thumbnail key={p.id} src={'/api/closet/items/'+encodeURIComponent(p.id)+'/photo'} label={p.name}/>)}</div><small>{[o.person,o.status==='worn'?'Worn':'Planned',o.tripName].filter(Boolean).join(' · ')}</small></Link>):<p className="life-muted life-empty-outfit"><Shirt size={22}/> Nothing planned for today.</p>}
   </Panel><Panel title="Currently reading" tone="library" icon={<BookOpen size={19}/>} to="/planner/library">
    {books.status!=='ready'?<Status status={books.status}/>:books.data.length?<div className="life-books">{books.data.map(b=><Link className="life-book" key={b.id} to="/planner/library"><Thumbnail key={b.cover_url||b.id} src={b.cover_url||''} label={b.title} book/><span><strong>{b.title}</strong><small>{b.author||b.format||'Reading'}</small></span></Link>)}</div>:<p className="life-muted">No books marked as reading.</p>}
   </Panel></div></div>
 </main>;
}
