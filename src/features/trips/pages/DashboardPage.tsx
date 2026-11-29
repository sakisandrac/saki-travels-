import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {Ticket,MapPin,ChevronRight} from 'lucide-react';
import {Progress} from '../../../components/ui/Progress';
import {localDate,formatDate,daysUntil} from '../../../lib/dates';
import {checklistApi} from '../../checklists/api';
import {itineraryApi} from '../../itinerary/api';
import type {Item} from '../../checklists/types';
import type {Trip} from '../types';
import type {DestinationRecord} from '../../../../shared/types/core';
import type {Booking} from '../../../../shared/bookings';
import type {Itinerary} from '../../../../shared/types/itinerary';
import {currentDestination,zonedDateTime,todaysActivities,upcomingBookings} from '../dashboard';
type Result<T>={status:'loading'|'error'}|{status:'ready';data:T};
function useSection<T>(key:string,load:()=>Promise<T>,enabled:boolean){
 const [state,setState]=useState<{key:string;result:Result<T>}>({key:'',result:{status:'loading'}}),[revision,retry]=useState(0);
 useEffect(()=>{if(!enabled)return;let active=true;setState({key,result:{status:'loading'}});void load().then(data=>{if(active)setState({key,result:{status:'ready',data}});},()=>{if(active)setState({key,result:{status:'error'}});});return()=>{active=false;};},[key,enabled,revision]);
 return {result:state.key===key?state.result:{status:'loading'} as Result<T>,retry:()=>retry(n=>n+1)};
}
function SectionStatus({status,retry}:{status:'loading'|'error';retry:()=>void}){return status==='loading'?<p role="status">Loading…</p>:<><p role="alert">Unable to load. Check your connection.</p><button onClick={retry}>Retry</button></>;}
export function DashboardPage({trip,destinations=[],subject='',demoItems}:{trip:Trip;destinations?:DestinationRecord[];subject?:string;demoItems?:Item[]}){
 const demo=demoItems!==undefined,[now,setNow]=useState(()=>new Date());
 useEffect(()=>{const timer=setInterval(()=>setNow(new Date()),60000);const refresh=()=>setNow(new Date());window.addEventListener('focus',refresh);return()=>{clearInterval(timer);window.removeEventListener('focus',refresh);};},[]);
 const current=currentDestination(destinations,now),today=current?zonedDateTime(now,current.timezone).date:localDate(now),phase=today<trip.startDate?'before':today>trip.endDate?'after':'during';
 const scope=JSON.stringify([subject,trip.id]),plans=useSection<Itinerary>(scope+':'+(current?.id??''),()=>itineraryApi(current!.id).load(),!demo&&!!current),packing=useSection<Item[]>(scope,()=>checklistApi().list({accountId:subject,tripId:trip.id}),!demo),bookings=useSection<Booking[]>(scope,async()=>{const r=await fetch('/api/trips/'+encodeURIComponent(trip.id)+'/bookings',{credentials:'same-origin',cache:'no-store',redirect:'error'});if(!r.ok)throw Error();const d=await r.json();if(!Array.isArray(d.bookings))throw Error();return d.bookings;},!demo);
 const items=demo?demoItems:packing.result.status==='ready'?packing.result.data:null;
 const progress=(kind:Item['kind'],owner?:Item['owner'])=>{const group=(items??[]).filter(i=>i.kind===kind&&(!owner||i.owner===owner));return <Progress label={owner??'Pre-trip tasks'} completed={group.filter(i=>i.done).length} total={group.length}/>;};
 const next=bookings.result.status==='ready'?upcomingBookings(bookings.result.data,now)[0]:undefined;
 const totalDays=daysUntil(trip.endDate,trip.startDate)+1,day=daysUntil(today,trip.startDate)+1;
 const activities=plans.result.status==='ready'?todaysActivities(plans.result.data,today):[];
 const packed=(items??[]).filter(i=>i.kind==='packing');
 const packingSection=<section className="dash-section dash-packing"><div className="dash-heading"><h2>{phase==='before'?'Getting ready':'Packing & tasks'}</h2><Link to={demo?"/lists":"/trips/"+trip.id+"/lists"}>View lists →</Link></div>{items?<><Progress label="Packed items" completed={packed.filter(i=>i.done).length} total={packed.length}/>{progress('tasks')}</>:<SectionStatus status={packing.result.status==='error'?'error':'loading'} retry={packing.retry}/>}</section>;
 return <div className="dashboard">
 <section className="dash-hero"><div className="dash-paper"><svg className="dash-bow" aria-hidden="true" width="32" height="28" viewBox="0 0 32 28" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M16 12C2-2 0 17 16 12C30-2 32 17 16 12M16 12L9 25M16 12L23 25"/><circle cx="16" cy="12" r="2" fill="currentColor"/></svg><div className="dash-hero-top"><div><span className="eyebrow">OUR LITTLE ADVENTURE</span><h1>{trip.name}</h1><p>{formatDate(trip.startDate)} – {formatDate(trip.endDate)}</p></div></div>
 <div className="dash-status"><span>{current?<><MapPin size={16} aria-hidden="true"/> {current.city}</>:phase==='before'?'Ready for takeoff':phase==='after'?'A lovely memory':'Adventure time'}</span><strong>{phase==='before'?daysUntil(trip.startDate,today)+' days to go':phase==='during'?'Day '+day+' of '+totalDays:'Trip complete'}</strong></div>
 {phase==='during'&&<progress aria-label="Trip progress" value={day} max={totalDays}/>}</div></section>
 {phase==='during'&&current&&<section className="dash-section"><span className="dash-kicker">{formatDate(today)} · {current.city} time</span><div className="dash-heading"><h2>Today's plans</h2><Link to={(demo?'':'/trips/'+trip.id)+'/explore/'+current.id}>Itinerary →</Link></div><div className="dash-list">{plans.result.status==='ready'?activities.length?activities.map(a=><Link className="dash-row" key={a.id} to={(demo?'':'/trips/'+trip.id)+'/explore/'+current.id}><span className="dash-icon"><MapPin size={20}/></span><span><strong>{a.title}{a.status==='completed'?' ✓':''}</strong><small>{a.startTime??'Flexible time'}</small></span><ChevronRight size={16}/></Link>):<p className="dash-empty">No activities planned today.</p>:<SectionStatus status={plans.result.status} retry={plans.retry}/>}</div><Link className="dash-add" to={(demo?'':'/trips/'+trip.id)+'/explore/'+current.id}>+ Plan this day</Link></section>}

 {phase==='before'&&packingSection}
 {phase!=='during'&&(<section className="dash-section"><div className="dash-heading"><h2>Our journey ♡</h2><Link to={demo?"/explore":"/trips/"+trip.id+"/explore"}>Explore →</Link></div><div className="dash-destinations">{trip.destinations.map(d=><Link className="dash-journey-row" key={d.id} to={(demo?'':'/trips/'+trip.id)+'/explore/'+d.id}><span className="dash-date">{formatDate(d.arrivalDate)}</span><span className="dash-journey-copy"><strong>{d.city}</strong><small>{d.id===current?.id?'Currently here':d.country}</small></span><span aria-hidden="true">{d.flag}</span><ChevronRight size={16}/></Link>)}</div>{!trip.destinations.length&&<Link to={demo?"/trips":"/trips/"+trip.id+"/manage"}>Add destinations</Link>}</section>)}
 <div className="dash-notes">{phase!=='after'&&<section className="dash-section dash-booking"><div className="dash-heading"><h2>Coming up next</h2><Link to={demo?"/bookings":"/trips/"+trip.id+"/bookings"}>All bookings →</Link></div><div className="dash-list">{demo?<p className="dash-empty">No saved demo bookings.</p>:bookings.result.status==='ready'?next?<Link className="dash-row" to={demo?"/bookings":"/trips/"+trip.id+"/bookings"}><span className="dash-icon"><Ticket size={20}/></span><span><strong>{next.title}</strong><small>{formatDate(next.startDate)} {next.startTime} · {next.startZone}</small><small>{[next.kind,next.provider].filter(Boolean).join(' · ')}</small></span><ChevronRight size={16}/></Link>:<p className="dash-empty">No upcoming bookings.</p>:<SectionStatus status={bookings.result.status} retry={bookings.retry}/>}</div></section>}</div>
 {phase==='during'&&(<section className="dash-section"><div className="dash-heading"><h2>Our journey ♡</h2><Link to={demo?"/explore":"/trips/"+trip.id+"/explore"}>Explore →</Link></div><div className="dash-destinations">{trip.destinations.map(d=><Link className="dash-journey-row" key={d.id} to={(demo?'':'/trips/'+trip.id)+'/explore/'+d.id}><span className="dash-date">{formatDate(d.arrivalDate)}</span><span className="dash-journey-copy"><strong>{d.city}</strong><small>{d.id===current?.id?'Currently here':d.country}</small></span><span aria-hidden="true">{d.flag}</span><ChevronRight size={16}/></Link>)}</div>{!trip.destinations.length&&<Link to={demo?"/trips":"/trips/"+trip.id+"/manage"}>Add destinations</Link>}</section>)}
 {phase==='during'&&packingSection}
 <p className="dash-signoff">collecting little memories ♡</p>
 {demo&&<p className="preview-note">Demo · live bookings and itinerary are not connected.</p>}{!demo&&<p className="preview-note">Progress reflects server-saved items.</p>}</div>;
}
