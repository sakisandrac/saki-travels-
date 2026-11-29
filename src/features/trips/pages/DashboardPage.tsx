import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {Calculator,Wallet,Map,FileText} from 'lucide-react';
import {Card} from '../../../components/Card';
import {Progress} from '../../../components/ui/Progress';
import {localDate,formatDate,daysUntil} from '../../../lib/dates';
import {TripHero} from '../components/TripHero';
import {DestinationCard} from '../components/DestinationCard';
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
 return <><TripHero trip={trip} today={today}/>{phase==='during'&&<Card><h2>{current?'In '+current.city+' ♡':'Adventure time ♡'}</h2><p>{formatDate(today)} · Day {daysUntil(today,trip.startDate)+1} of {daysUntil(trip.endDate,trip.startDate)+1}</p>{!current&&<p>No current destination scheduled.</p>}</Card>}
 <h2>Our journey ♡</h2><div className="destination-list">{trip.destinations.map(d=><div key={d.id}>{d.id===current?.id&&<strong>Current destination</strong>}<DestinationCard destination={d}/></div>)}</div>{!trip.destinations.length&&<Link to="/trips">Add destinations</Link>}
 {phase==='during'&&current&&<><h2>Today's plans ♡</h2><Card>{plans.result.status==='ready'?<>{todaysActivities(plans.result.data,today).map(a=><p key={a.id}><strong>{a.startTime??'Flexible'}</strong> · {a.title}{a.status==='completed'?' ✓':''}</p>)}{!todaysActivities(plans.result.data,today).length&&<p>No activities planned today.</p>}</>:<SectionStatus status={plans.result.status} retry={plans.retry}/>}<Link to={'/explore/'+current.id}>View itinerary</Link></Card></>}
 {phase!=='after'&&<><h2>Coming up next</h2><Card>{demo?<p>No saved demo bookings.</p>:bookings.result.status==='ready'?next?<><strong>{next.title}</strong><p>{formatDate(next.startDate)} {next.startTime} · {next.startZone}</p><p>{next.kind} · {next.provider}</p></>:<p>No upcoming bookings.</p>:<SectionStatus status={bookings.result.status} retry={bookings.retry}/>}<Link to="/bookings">View bookings</Link></Card></>}
 {phase!=='after'&&<><h2>{phase==='before'?'Getting ready':'Packing and tasks'}</h2><Card>{items?<>{(['Me','Partner','Child','Shared'] as const).map(owner=><div key={owner}>{progress('packing',owner)}</div>)}{progress('tasks')}</>:<SectionStatus status={packing.result.status==='error'?'error':'loading'} retry={packing.retry}/>}<Link to="/lists">View lists</Link></Card></>}
 <h2>Quick access</h2><div className="tiles">{[{label:'Currency',path:'/currency',Icon:Calculator},{label:'Expenses',path:'/expenses',Icon:Wallet},{label:'Maps',path:current?'/explore/'+current.id:'/explore',Icon:Map},{label:'Docs',path:'/documents',Icon:FileText}].map(({label,path,Icon})=><Card key={label}><Link to={path}><Icon size={22} aria-hidden="true"/> {label}</Link></Card>)}</div>{demo&&<p className="preview-note">Demo · live bookings and itinerary are not connected.</p>}{!demo&&<p className="preview-note">Progress reflects server-saved items. Offline dashboard downloads are not enabled yet.</p>}</>;
}
