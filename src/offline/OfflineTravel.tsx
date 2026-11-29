import {OfflineExtras} from './OfflineExtras';
import {useEffect,useState} from 'react';
import {offlineDb} from './database';
import type {Download} from './download';
import {LiveListsPage} from '../features/checklists/pages/LiveListsPage';
import {CurrencyConverter} from '../features/expenses/CurrencyConverter';
export function OfflineTravel({subject}:{subject:string}){
 const [downloads,setDownloads]=useState<Download[]>([]),[selected,setSelected]=useState(''),[error,setError]=useState('');
 useEffect(()=>{let active=true;void offlineDb.downloads.where('subject').equals(subject).toArray().then(d=>{if(active){setDownloads(d);setSelected(d[0]?.trip.id??'');}},()=>{if(active)setError('Unable to read downloads');});return()=>{active=false;};},[subject]);
 const d=downloads.find(x=>x.trip.id===selected);
 return <section><h1>Downloaded trips ♡</h1><p role="status">Offline copy · reconnect to refresh. Maps and new document downloads require internet.</p>{error&&<p role="alert">{error}</p>}{!d?<p>No downloaded trip on this device. Connect to download one.</p>:<><label>Trip<select value={selected} onChange={e=>setSelected(e.target.value)}>{downloads.map(x=><option key={x.trip.id} value={x.trip.id}>{x.trip.name}</option>)}</select></label><p>Downloaded {new Date(d.savedAt).toLocaleString()}</p>{d.destinations.map(city=>{const data=d.days.find(x=>x.destinationId===city.id);return <details key={city.id}><summary>{city.city} · {city.arrivalDate} – {city.departureDate}</summary>{data?.itinerary.days.map(day=><section key={day.id}><h3>{day.date} {day.title}</h3><p>{day.notes}</p>{data.itinerary.activities.filter(a=>a.dayId===day.id).map(a=><p key={a.id}>{a.startTime??'Flexible'} · {a.title} · {a.address} {a.notes}</p>)}</section>)}<h3>Saved places</h3>{data?.places.map(p=><p key={p.id}>{p.name} · {p.address} · {p.localAddress}</p>)}</details>;})}<h2>Bookings</h2>{d.bookings.map(b=><section key={b.id}><strong>{b.title}</strong><p>{b.startDate} {b.startTime} {b.startZone} – {b.endDate} {b.endTime} {b.endZone}</p><p>{b.reference} · {b.address} · {b.details} · {b.notes}</p></section>)}<OfflineExtras key={d.trip.id} subject={subject} tripId={d.trip.id} readOnly={d.trip.role==='viewer'} expenses={d.expenses}/><h2>Lists</h2><LiveListsPage key={d.trip.id} scope={{accountId:subject,tripId:d.trip.id}} readOnly={d.trip.role==='viewer'}/></>}<CurrencyConverter/></section>;
}
