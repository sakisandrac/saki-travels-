import './travel-scrapbook.css';
import {TravelToday} from './TravelToday';
import {PageHeading} from '../../../components/ui/PageHeading';
import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {Ticket,MapPin,ChevronRight,Home,Luggage} from 'lucide-react';
import {Progress} from '../../../components/ui/Progress';
import {localDate,formatDate,daysUntil} from '../../../lib/dates';
import {checklistApi} from '../../checklists/api';
import {agendaEntries,agendaDay} from '../components/HomeAgenda';
import {itineraryApi} from '../../itinerary/api';
import type {Item} from '../../checklists/types';
import type {Trip} from '../types';
import type {DestinationRecord} from '../../../../shared/types/core';
import type {Booking} from '../../../../shared/bookings';
import type {Itinerary} from '../../../../shared/types/itinerary';
import {currentDestination,zonedDateTime,upcomingBookings} from '../dashboard';
type Result<T>={status:'loading'|'error'}|{status:'ready';data:T};
function useSection<T>(key:string,load:()=>Promise<T>,enabled:boolean){
 const [state,setState]=useState<{key:string;result:Result<T>}>({key:'',result:{status:'loading'}}),[revision,retry]=useState(0);
 useEffect(()=>{if(!enabled)return;let active=true;setState({key,result:{status:'loading'}});void load().then(data=>{if(active)setState({key,result:{status:'ready',data}});},()=>{if(active)setState({key,result:{status:'error'}});});return()=>{active=false;};},[key,enabled,revision]);
 return {result:state.key===key?state.result:{status:'loading'} as Result<T>,retry:()=>retry(n=>n+1)};
}
function SectionStatus({status,retry}:{status:'loading'|'error';retry:()=>void}){return status==='loading'?<p role="status">Loading…</p>:<><p role="alert">Unable to load. Check your connection.</p><button onClick={retry}>Retry</button></>;}
export function DashboardPage({trip,destinations=[],subject='',demoItems,closetAllowed=false,readOnly=false}:{trip:Trip;destinations?:DestinationRecord[];subject?:string;demoItems?:Item[];closetAllowed?:boolean;readOnly?:boolean}){
 const demo=demoItems!==undefined,[now,setNow]=useState(()=>new Date());
 useEffect(()=>{const timer=setInterval(()=>setNow(new Date()),60000);const refresh=()=>setNow(new Date());window.addEventListener('focus',refresh);return()=>{clearInterval(timer);window.removeEventListener('focus',refresh);};},[]);
 const current=currentDestination(destinations,now),today=current?zonedDateTime(now,current.timezone).date:localDate(now),phase=today<trip.startDate?'before':today>trip.endDate?'after':'during';
 const [view,setView]=useState<'today'|'overview'|null>(null),[preview,setPreview]=useState('');
 const showToday=!demo&&(view==='today'||(view===null&&phase==='during'));
 const scope=JSON.stringify([subject,trip.id]),plans=useSection<{destination:DestinationRecord;itinerary:Itinerary}[]>(scope+':'+JSON.stringify(destinations.map(d=>[d.id,d.arrivalDate,d.departureDate,d.timezone])),()=>Promise.all(destinations.map(async destination=>({destination,itinerary:await itineraryApi(destination.id).load()}))),!demo),packing=useSection<Item[]>(scope,()=>checklistApi().list({accountId:subject,tripId:trip.id}),!demo),bookings=useSection<Booking[]>(scope,async()=>{const r=await fetch('/api/trips/'+encodeURIComponent(trip.id)+'/bookings',{credentials:'same-origin',cache:'no-store',redirect:'error'});if(!r.ok)throw Error();const d=await r.json();if(!Array.isArray(d.bookings))throw Error();return d.bookings;},!demo);
 const items=demo?demoItems:packing.result.status==='ready'?packing.result.data:null;
 const progress=(kind:Item['kind'],owner?:Item['owner'])=>{const group=(items??[]).filter(i=>i.kind===kind&&(!owner||i.owner===owner));return <Progress label={owner??'Pre-trip tasks'} completed={group.filter(i=>i.done).length} total={group.length}/>;};
 const next=bookings.result.status==='ready'?upcomingBookings(bookings.result.data,now)[0]:undefined;
 const totalDays=daysUntil(trip.endDate,trip.startDate)+1,day=daysUntil(today,trip.startDate)+1;
 const rows=agendaEntries({trip:{id:trip.id,name:trip.name} as Parameters<typeof agendaEntries>[0]['trip'],bookings:bookings.result.status==='ready'?bookings.result.data:[],plans:plans.result.status==='ready'?plans.result.data:[]},now);
 const nextLater=next&&agendaDay(next.startDate,next.startZone,now)<0?next:undefined;
 const packed=(items??[]).filter(i=>i.kind==='packing');
 const packingSection=<section className="dash-section dash-packing"><div className="dash-heading"><Luggage size={22}/><h2>{phase==='before'?'Getting ready':'Packing & tasks'}</h2><Link to={demo?"/lists":"/trips/"+trip.id+"/lists"}>View lists →</Link></div>{items?<div className="scrap-progress"><Progress label="Packed items" completed={packed.filter(i=>i.done).length} total={packed.length}/>{progress('tasks')}</div>:<SectionStatus status={packing.result.status==='error'?'error':'loading'} retry={packing.retry}/>}</section>;
 const switcher=!demo&&<div className="today-switch"><button aria-pressed={showToday} onClick={()=>setView('today')}>Travel Today</button><button aria-pressed={!showToday} onClick={()=>setView('overview')}>Trip overview</button>{showToday&&<><input aria-label="Preview travel date" type="date" min={trip.startDate} max={trip.endDate} value={preview||(phase==='before'?trip.startDate:phase==='after'?trip.endDate:today)} onChange={e=>setPreview(e.target.value)}/><button onClick={()=>setPreview('')}>Reset date</button></>}</div>;
 if(showToday)return <><PageHeading title="Travel Today" icon={Home}/>{switcher}<div className="dashboard travel-scrapbook">{plans.result.status==='ready'&&bookings.result.status==='ready'?<TravelToday tripId={trip.id} date={preview||(phase==='before'?trip.startDate:phase==='after'?trip.endDate:today)} plans={plans.result.data} bookings={bookings.result.data} now={now} closetAllowed={closetAllowed} readOnly={readOnly} onChange={plans.retry}/>:<SectionStatus status={plans.result.status==='error'||bookings.result.status==='error'?'error':'loading'} retry={()=>{plans.retry();bookings.retry();}}/>}</div></>;
 return <><PageHeading title="Trip overview" icon={Home}/>{switcher}<div className="dashboard travel-scrapbook">
 {!demo&&[0,1].map(day=>{const entries=rows.filter(r=>r.day===day);return entries.length?<section className="dash-section dash-schedule" key={day}><div className="dash-heading"><h2>{day===0?"Today's schedule":"Tomorrow"}</h2><Link to={'/trips/'+trip.id+'/calendar'}>Calendar →</Link></div><div className="dash-list">{entries.map(e=><Link className="dash-row" key={e.key} to={e.path}><span className="dash-icon">{e.booking?<Ticket size={20}/>:<MapPin size={20}/>}</span><span><strong>{e.title}</strong><small>{e.time||'Anytime'} · {e.detail}</small></span><ChevronRight size={16}/></Link>)}</div></section>:null;})}
 {!demo&&plans.result.status!=='ready'&&<SectionStatus status={plans.result.status} retry={plans.retry}/>}
 {!demo&&bookings.result.status!=='ready'&&<SectionStatus status={bookings.result.status} retry={bookings.retry}/>}
 <div className="dash-summary">{nextLater&&<section className="dash-section dash-booking"><div className="dash-heading"><h2>Next departure ♡</h2><Link to={'/trips/'+trip.id+'/bookings'}>All bookings →</Link></div><div className="dash-list"><Link className="dash-row" to={'/trips/'+trip.id+'/bookings?booking='+encodeURIComponent(nextLater.id)}><span className="dash-icon"><Ticket size={20}/></span><span><strong>{nextLater.title}</strong><small>{formatDate(nextLater.startDate)} {nextLater.startTime} · {nextLater.startZone}</small></span><ChevronRight size={16}/></Link></div></section>}
 <section className="dash-hero dash-countdown"><div className="dash-paper"><span className="scrap-eyebrow">✧ LITTLE ADVENTURES ✧</span><div className="dash-status"><span>{current?<><MapPin size={16} aria-hidden="true"/> {current.city}</>:phase==='before'?'Ready for takeoff':phase==='after'?'A lovely memory':'Adventure time'}</span><strong>{phase==='before'?daysUntil(trip.startDate,today)+' days to go':phase==='during'?'Day '+day+' of '+totalDays:'Trip complete'}</strong></div>
 {phase==='during'&&<progress aria-label="Trip progress" value={day} max={totalDays}/>}</div></section></div>
 {(<section className="dash-section dash-journey"><div className="dash-heading"><h2>Our journey ♡</h2><Link to={demo?"/explore":"/trips/"+trip.id+"/explore"}>Explore →</Link></div><div className="dash-destinations">{trip.destinations.map(d=><Link className="dash-journey-row" key={d.id} to={(demo?'':'/trips/'+trip.id)+'/explore/'+d.id}><span className="dash-date">{formatDate(d.arrivalDate)}</span><span className="dash-journey-copy"><strong>{d.city}</strong><small>{d.id===current?.id?'Currently here':d.country}</small></span><span className="scrap-stamp" aria-hidden="true">{d.flag}</span><ChevronRight size={16}/></Link>)}</div>{!trip.destinations.length&&<Link to={demo?"/trips":"/trips/"+trip.id+"/manage"}>Add destinations</Link>}</section>)}
 {phase!=='after'&&packingSection}
 <p className="dash-signoff">collecting little memories ♡</p>
 {demo&&<p className="preview-note">Demo · live bookings and itinerary are not connected.</p>}</div></>;
}
