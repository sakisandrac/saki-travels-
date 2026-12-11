import {useState} from 'react';
import {Link} from 'react-router-dom';
import {MapPin,Navigation,Ticket,CalendarDays,Hotel,Check} from 'lucide-react';
import type {DestinationRecord} from '../../../../shared/types/core';
import type {Itinerary,Activity} from '../../../../shared/types/itinerary';
import type {Booking} from '../../../../shared/bookings';
import {validMapsUrl} from '../../../../shared/bookings';
import {DayOutfits} from '../../itinerary/DayOutfits';
import {itineraryApi} from '../../itinerary/api';
import {zonedDateTime} from '../dashboard';
import './travel-today.css';

type Plan={destination:DestinationRecord;itinerary:Itinerary};
export function TravelToday({tripId,date,plans,bookings,now,closetAllowed,readOnly,onChange}:{tripId:string;date:string;plans:Plan[];bookings:Booking[];now:Date;closetAllowed:boolean;readOnly:boolean;onChange:()=>void}){
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 const base='/trips/'+encodeURIComponent(tripId);
 const active=plans.filter(({destination:d})=>d.arrivalDate<=date&&d.departureDate>=date);
 const activities=active.flatMap(({destination:d,itinerary})=>itinerary.activities.filter(a=>itinerary.days.some(day=>day.id===a.dayId&&day.date===date)).map(a=>({a,d}))).sort((x,y)=>(x.a.startTime||'99:99').localeCompare(y.a.startTime||'99:99')||x.a.sortOrder-y.a.sortOrder);
 const next=activities.find(({a})=>a.status==='planned');
 const done=activities.filter(({a})=>a.status==='completed').length;
 const hotel=bookings.find(b=>b.kind==='hotel'&&b.startDate<=date&&b.endDate>date);
 const events=bookings.flatMap(b=>[...(b.startDate===date?[{b,label:b.kind==='hotel'?'Check-in':b.kind==='reservation'?'Reservation':'Departure',time:b.startTime}]:[]),...(b.endDate===date&&b.kind!=='reservation'?[{b,label:b.kind==='hotel'?'Check-out':'Arrival',time:b.endTime}]:[])]);
 const directions=(query:string)=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(query);
 const activityPath=(a:Activity,d:DestinationRecord)=>base+'/explore/'+encodeURIComponent(d.id)+'?'+new URLSearchParams({date,activity:a.id});
 async function change(a:Activity,status:Activity['status']){
  setBusy(true);setError('');
  try{const {id,destinationId,version,...fields}=a;await itineraryApi(destinationId).save('activities',id,{...fields,status,baseVersion:version,deleted:false});onChange();}
  catch{setError('Could not update activity. Refresh and try again.');}finally{setBusy(false);}
 }
 return <div className="travel-today">
 <div className="today-columns"><div><section className="dash-section today-intro"><span className="scrap-eyebrow">✧ LITTLE ADVENTURES ✧</span><h2>{active.map(p=>p.destination.city).join(' → ')||'Travel day'}</h2><p>{date}{active[0]?' · '+zonedDateTime(now,active[0].destination.timezone).time+' local time':''}</p>{activities.length>0&&<><progress aria-label="Activities visited" value={done} max={activities.length}/><small>{done} of {activities.length} visited</small></>}</section>
 {next&&<section className="dash-section today-next"><span className="scrap-eyebrow">UP NEXT · {next.a.startTime||'TBD'}</span><h2>{next.a.title}</h2><p>{next.a.address||next.d.city}</p><div className="today-actions"><a href={directions(next.a.address||next.a.title+' '+next.d.city)} target="_blank" rel="noreferrer"><Navigation size={16}/> Directions</a>{!readOnly&&<button disabled={busy} onClick={()=>void change(next.a,'completed')}><Check size={16}/> Visited</button>}</div></section>}
 {hotel&&<section className="dash-section"><h2><Hotel size={18}/> Your hotel</h2><Link to={base+'/bookings?booking='+encodeURIComponent(hotel.id)}>{hotel.title}</Link><p>{hotel.address}</p><a href={hotel.mapsUrl&&validMapsUrl(hotel.mapsUrl)?hotel.mapsUrl:directions(hotel.address||hotel.title)} target="_blank" rel="noreferrer">Directions back ↗</a></section>}
 {closetAllowed&&active.map(({destination:d})=><DayOutfits key={d.id} tripId={tripId} date={date} destinationId={d.id}/>)}
 </div><div><section className="dash-section"><h2><CalendarDays size={18}/> Today's itinerary</h2>{!activities.length&&!events.length&&<p>No plans for this date yet.</p>}
 {events.sort((a,b)=>(a.time||'99:99').localeCompare(b.time||'99:99')).map(({b,label,time})=><Link className="dash-row" key={b.id+label} to={base+'/bookings?booking='+encodeURIComponent(b.id)}><Ticket size={18}/><span><strong>{b.title}</strong><small>{time||'TBD'} · {label}</small></span></Link>)}
 {activities.map(({a,d})=><div className="today-activity" key={a.id}><Link className="dash-row" to={activityPath(a,d)}><MapPin size={18}/><span><strong>{a.title}</strong><small>{a.startTime||'TBD'} · {a.status}</small></span></Link>{!readOnly&&<div className="today-actions">{a.status==='planned'?<><button disabled={busy} onClick={()=>void change(a,'completed')}>Visited</button><button disabled={busy} onClick={()=>void change(a,'skipped')}>Skip</button></>:<button disabled={busy} onClick={()=>void change(a,'planned')}>Undo</button>}</div>}</div>)}
 {error&&<p role="alert">{error}</p>}</section>
 {active.flatMap(({destination,itinerary})=>itinerary.days.filter(d=>d.date===date&&(d.title||d.notes)).map(d=><section className="dash-section" key={d.id}><h2>{d.title||destination.city+' notes'}</h2><p style={{whiteSpace:'pre-wrap'}}>{d.notes}</p></section>))}
 </div></div><nav className="today-shortcuts" aria-label="Travel shortcuts">{[['explore','Explore & map'],['bookings','Bookings'],['documents','Documents'],['calendar','Calendar'],['lists','Packing']].map(([path,label])=><Link key={path} to={base+'/'+path}>{label}</Link>)}</nav>
 </div>;
}
