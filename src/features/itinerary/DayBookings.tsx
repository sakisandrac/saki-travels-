import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {Plane,Hotel,Car,Ticket,ChevronRight} from 'lucide-react';
import type {Booking} from '../../../shared/bookings';
const icons={flight:Plane,hotel:Hotel,transport:Car,reservation:Ticket};
export function dayBookings(bookings:Booking[],date:string){
 return bookings.flatMap(b=>{
 const rows:{id:string;booking:Booking;time:string;zone:string;label:string}[]=[];
 if(b.startDate===date)rows.push({id:b.id+':start',booking:b,time:b.startTime,zone:b.startZone,label:b.kind==='hotel'?'Check-in':b.kind==='reservation'?'Reservation':'Departure'});
 if(b.kind!=='reservation'&&b.endDate===date)rows.push({id:b.id+':end',booking:b,time:b.endTime,zone:b.endZone,label:b.kind==='hotel'?'Check-out':'Arrival'});
 return rows;
 }).sort((a,b)=>(a.time||'99:99').localeCompare(b.time||'99:99')||a.id.localeCompare(b.id));
}
export function DayBookings({tripId,date}:{tripId:string;date:string}){
 const [items,setItems]=useState<Booking[]>([]),[status,setStatus]=useState<'loading'|'ready'|'error'>('loading'),[revision,retry]=useState(0);
 useEffect(()=>{let active=true;setStatus('loading');setItems([]);void fetch('/api/trips/'+encodeURIComponent(tripId)+'/bookings',{credentials:'same-origin',cache:'no-store',redirect:'error'}).then(async r=>{if(!r.ok)throw Error();const v=await r.json();if(!Array.isArray(v.bookings))throw Error();if(active){setItems(v.bookings);setStatus('ready');}}).catch(()=>{if(active)setStatus('error');});return()=>{active=false;};},[tripId,revision]);
 if(date==='unscheduled')return null;
 const rows=dayBookings(items,date);
 if(status==='ready'&&!rows.length)return null;
 return <section className="calendar-agenda"><h2>Bookings for this day ♡</h2>{status==='loading'?<p role="status">Loading bookings…</p>:status==='error'?<p role="status">Unable to load bookings. <button type="button" onClick={()=>retry(n=>n+1)}>Retry</button></p>:rows.map(row=>{const Icon=icons[row.booking.kind];return <Link key={row.id} className="agenda-row" to={'/trips/'+encodeURIComponent(tripId)+'/bookings?booking='+encodeURIComponent(row.booking.id)}><span className="agenda-time">{row.time||'Anytime'}</span><Icon size={18}/><span><strong>{row.booking.title}</strong><small>{row.label} · {row.zone}</small></span><ChevronRight size={16}/></Link>;})}</section>;
}
