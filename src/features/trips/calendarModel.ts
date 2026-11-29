import {useEffect,useState} from 'react';
import {accountApi,type MemberTrip} from './accountApi';
import {itineraryApi} from '../itinerary/api';
import {todaysActivities} from './dashboard';
import type {Booking} from '../../../shared/bookings';
import type {DestinationRecord} from '../../../shared/types/core';
import type {Itinerary} from '../../../shared/types/itinerary';
export type CalendarEvent={id:string;sourceId:string;tripId:string;tripName:string;destinationId?:string;title:string;date:string;time:string;zone:string;kind:Booking['kind']|'activity';label:string;path:string};
export type Snapshot={trip:MemberTrip;bookings:Booking[];destinations?:DestinationRecord[];plans:{destination:DestinationRecord;itinerary:Itinerary}[]};
export function calendarEvents(s:Snapshot):CalendarEvent[]{
 const base='/trips/'+encodeURIComponent(s.trip.id),rows:CalendarEvent[]=[];
 const common={tripId:s.trip.id,tripName:s.trip.name};
 for(const {destination:d,itinerary} of s.plans)for(const day of itinerary.days)for(const a of todaysActivities(itinerary,day.date))rows.push({...common,id:base+'/'+d.id+'/'+a.id,sourceId:a.id,destinationId:d.id,title:a.title,date:day.date,time:a.startTime??'',zone:d.timezone,kind:'activity',label:d.city,path:base+'/explore/'+encodeURIComponent(d.id)+'?'+new URLSearchParams({date:day.date,activity:a.id})});
 for(const b of s.bookings){const add=(date:string,time:string,zone:string,label:string,key:string,destinationId?:string)=>{if(date&&zone)rows.push({...common,id:base+'/booking/'+b.id+'/'+key,sourceId:b.id,destinationId,title:b.title,date,time,zone,kind:b.kind,label,path:base+'/bookings?booking='+encodeURIComponent(b.id)});};add(b.startDate,b.startTime,b.startZone,b.kind==='hotel'?'Check-in':b.kind==='reservation'?'Reservation':'Departure','start',b.destinationId);if(b.kind!=='reservation')add(b.endDate,b.endTime,b.endZone,b.kind==='hotel'?'Check-out':'Arrival','end',b.arrivalDestinationId||b.destinationId);}
 return rows.sort((a,b)=>a.date.localeCompare(b.date)||(a.time||'99:99').localeCompare(b.time||'99:99')||a.id.localeCompare(b.id));
}
export function shiftDate(date:string,days:number){const d=new Date(date+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10);}
export function useCalendarSnapshots(trips:MemberTrip[]){
 const [loading,setLoading]=useState(true);
 const [snapshots,setSnapshots]=useState<Snapshot[]>([]),[failed,setFailed]=useState(false),[revision,retry]=useState(0);
 useEffect(()=>{let active=true;setSnapshots([]);setFailed(false);setLoading(true);const api=accountApi();void Promise.allSettled(trips.map(async trip=>{
 const [bookings,destinations]=await Promise.allSettled([fetch('/api/trips/'+encodeURIComponent(trip.id)+'/bookings',{credentials:'same-origin',cache:'no-store',redirect:'error'}).then(async r=>{if(!r.ok)throw Error();const v=await r.json();if(!Array.isArray(v.bookings))throw Error();return v.bookings as Booking[];}),api.destinations(trip.id)]);
 const plans=await Promise.allSettled((destinations.status==='fulfilled'?destinations.value:[]).map(async destination=>({destination,itinerary:await itineraryApi(destination.id).load()})));
 return {snapshot:{trip,bookings:bookings.status==='fulfilled'?bookings.value:[],destinations:destinations.status==='fulfilled'?destinations.value:[],plans:plans.flatMap(p=>p.status==='fulfilled'?[p.value]:[])},failed:bookings.status==='rejected'||destinations.status==='rejected'||plans.some(p=>p.status==='rejected')};
 })).then(results=>{if(!active)return;setLoading(false);setSnapshots(results.flatMap(r=>r.status==='fulfilled'?[r.value.snapshot]:[]));setFailed(results.some(r=>r.status==='rejected'||r.value.failed));});return()=>{active=false;};},[trips,revision]);
 return {snapshots:snapshots.filter(s=>trips.some(t=>t.id===s.trip.id)),failed,loading,retry:()=>retry(n=>n+1)};
}
