import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {CalendarDays,MapPin,Ticket,ChevronRight} from 'lucide-react';
import {accountApi,type MemberTrip} from '../accountApi';
import {itineraryApi} from '../../itinerary/api';
import {todaysActivities,zonedDateTime} from '../dashboard';
import type {Booking} from '../../../../shared/bookings';
import type {DestinationRecord} from '../../../../shared/types/core';
import type {Itinerary} from '../../../../shared/types/itinerary';
type Entry={key:string;title:string;detail:string;time:string;day:number;path:string;booking:boolean};
type Snapshot={trip:MemberTrip;bookings:Booking[];plans:{destination:DestinationRecord;itinerary:Itinerary}[]};
export function agendaDay(date:string,zone:string,now:Date){const today=zonedDateTime(now,zone).date;const tomorrow=new Date(Date.parse(today+'T00:00:00Z')+86400000).toISOString().slice(0,10);return date===today?0:date===tomorrow?1:-1;}
export function agendaEntries(s:Snapshot,now:Date):Entry[]{
 const base='/trips/'+encodeURIComponent(s.trip.id),rows:Entry[]=[];
 for(const {destination:d,itinerary} of s.plans)for(const day of itinerary.days){const offset=agendaDay(day.date,d.timezone,now);if(offset<0)continue;for(const a of todaysActivities(itinerary,day.date))rows.push({key:base+d.id+a.id,title:a.title,detail:s.trip.name+' · '+d.city+' · '+d.timezone,time:a.startTime??'',day:offset,path:base+'/explore/'+encodeURIComponent(d.id)+'?'+new URLSearchParams({date:day.date,activity:a.id}),booking:false});}
 for(const b of s.bookings){const add=(date:string,time:string,zone:string,label:string,key:string)=>{if(!date||!zone)return;const day=agendaDay(date,zone,now);if(day<0)return;rows.push({key:base+b.id+key,title:b.title,detail:s.trip.name+' · '+label+' · '+zone,time,day,path:base+'/bookings?booking='+encodeURIComponent(b.id),booking:true});};add(b.startDate,b.startTime,b.startZone,b.kind==='hotel'?'Check-in':b.kind==='reservation'?'Reservation':'Departure','start');if(b.kind!=='reservation')add(b.endDate,b.endTime,b.endZone,b.kind==='hotel'?'Check-out':'Arrival','end');}
 return rows.sort((a,b)=>a.day-b.day||(a.time||'99:99').localeCompare(b.time||'99:99')||a.key.localeCompare(b.key));
}
export function HomeAgenda({trips}:{trips:MemberTrip[]}){
 const [snapshots,setSnapshots]=useState<Snapshot[]>([]),[failed,setFailed]=useState(false),[now,setNow]=useState(()=>new Date()),[revision,retry]=useState(0);
 useEffect(()=>{const tick=()=>setNow(new Date());const timer=setInterval(tick,60000);window.addEventListener('focus',tick);return()=>{clearInterval(timer);window.removeEventListener('focus',tick);};},[]);
 useEffect(()=>{let active=true;setSnapshots([]);setFailed(false);const api=accountApi();void Promise.allSettled(trips.map(async trip=>{
 const [bookings,destinations]=await Promise.allSettled([fetch('/api/trips/'+encodeURIComponent(trip.id)+'/bookings',{credentials:'same-origin',cache:'no-store',redirect:'error'}).then(async r=>{if(!r.ok)throw Error();const v=await r.json();if(!Array.isArray(v.bookings))throw Error();return v.bookings as Booking[];}),api.destinations(trip.id)]);
 const plans=await Promise.allSettled((destinations.status==='fulfilled'?destinations.value:[]).map(async destination=>({destination,itinerary:await itineraryApi(destination.id).load()})));
 return {snapshot:{trip,bookings:bookings.status==='fulfilled'?bookings.value:[],plans:plans.flatMap(p=>p.status==='fulfilled'?[p.value]:[])},failed:bookings.status==='rejected'||destinations.status==='rejected'||plans.some(p=>p.status==='rejected')};
 })).then(results=>{if(!active)return;setSnapshots(results.flatMap(r=>r.status==='fulfilled'?[r.value.snapshot]:[]));setFailed(results.some(r=>r.status==='rejected'||r.value.failed));});return()=>{active=false;};},[trips,revision]);
 const rows=snapshots.filter(s=>trips.some(t=>t.id===s.trip.id)).flatMap(s=>agendaEntries(s,now)).sort((a,b)=>a.day-b.day||(a.time||'99:99').localeCompare(b.time||'99:99'));
 if(!rows.length&&!failed)return null;
 return <section className="home-agenda"><h2><CalendarDays size={20}/> My little agenda ♡</h2>{[0,1].map(day=>{const entries=rows.filter(r=>r.day===day);return entries.length?<div key={day}><h3>{day===0?'Today':'Tomorrow'}</h3>{entries.map(e=><Link className="agenda-row" key={e.key} to={e.path}><span className="agenda-time">{e.time||'Anytime'}</span>{e.booking?<Ticket size={18}/>:<MapPin size={18}/>}<span><strong>{e.title}</strong><small>{e.detail}</small></span><ChevronRight size={16}/></Link>)}</div>:null;})}{failed&&<p role="status">Some plans could not be loaded. <button onClick={()=>retry(n=>n+1)}>Retry</button></p>}</section>;
}
