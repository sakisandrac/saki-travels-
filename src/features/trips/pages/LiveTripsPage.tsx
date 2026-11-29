import {useState,type FormEvent} from 'react';
import {Pencil,MapPin} from 'lucide-react';
import {formatDate} from '../../../lib/dates';
import {Card} from '../../../components/Card';
import {FormField} from '../../../components/ui/FormField';
import {TimezoneSelect,CurrencySelect} from '../../../components/ui/TravelSelect';
import {TripForm} from '../components/TripForm';
import {parseDestination} from '../../../../shared/destinationValidation';
import type {DestinationRecord} from '../../../../shared/types/core';
import type {MemberTrip} from '../accountApi';
import type {NewTrip} from '../../../../shared/tripValidation';
import type {DestinationWrite} from '../../../../shared/destinationValidation';
type Props={trips:MemberTrip[];selected:string;destinations:DestinationRecord[];onSelect:(id:string)=>void;onCreate:(v:NewTrip)=>Promise<void>;onDestination:(id:string,v:DestinationWrite)=>Promise<void>};
export function LiveTripsPage({trips,selected,destinations,onSelect,onCreate,onDestination}:Props){
 const [editing,setEditing]=useState<string|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const trip=trips.find(t=>t.id===selected);
 async function save(action:()=>Promise<void>){if(busy)return;setBusy(true);setError('');try{await action();setEditing(null);}catch{setError('Save could not be confirmed. Reload your trips before trying again.');}finally{setBusy(false);}}
 const destination=destinations.find(d=>d.id===editing);
 function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();const data=new FormData(e.currentTarget);
  const value=parseDestination({...Object.fromEntries(data),baseVersion:destination?.version??0});
  if(!value){setError('Check all fields, including arrival and departure dates, time zone and currency.');return;}
  void save(()=>onDestination(destination?.id??crypto.randomUUID(),value));
 }
 return <><h1>My trips ♡</h1>{error&&<p role="alert">{error}</p>}<fieldset disabled={busy} className="editor-form">
 {trips.length>0&&<FormField label="Current trip"><select value={selected} onChange={e=>{setEditing(null);onSelect(e.target.value);}}>{trips.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></FormField>}
 <button onClick={()=>setEditing('new')}>New trip</button>
 {editing==='new'&&<Card><TripForm onSave={v=>void save(()=>onCreate(v))}/></Card>}
 {trip&&<><h2>Destinations</h2>{destinations.map(d=><Card key={d.id}><div className="trip-destination-row"><MapPin size={22} aria-hidden="true"/><div className="trip-destination-copy"><strong>{d.city}</strong><small>{d.country}</small><small>{formatDate(d.arrivalDate)} – {formatDate(d.departureDate)}</small></div>{trip.role!=='viewer'&&<button type="button" className="icon-action" aria-label={'Edit '+d.city} onClick={()=>setEditing(d.id)}><Pencil size={18}/></button>}</div></Card>)}
 {trip.role!=='viewer'&&<button onClick={()=>setEditing('destination')}>Add destination</button>}
 {(editing==='destination'||destination)&&<Card><form key={editing} className="editor-form" onSubmit={submit}>
 {(['city','country'] as const).map(key=><FormField key={key} label={key==='city'?'City':'Country'}><input name={key} required maxLength={100} defaultValue={destination?.[key]}/></FormField>)}
 <FormField label="Time zone"><TimezoneSelect name="timezone" defaultValue={destination?.timezone} required/></FormField><FormField label="Currency"><CurrencySelect name="currency" defaultValue={destination?.currency} required/></FormField>{error&&<p role="alert">{error}</p>}<FormField label="Arrival"><input type="date" name="arrivalDate" required min={trip.startDate} max={trip.endDate} defaultValue={destination?.arrivalDate??trip.startDate}/></FormField>
 <FormField label="Departure"><input type="date" name="departureDate" required min={trip.startDate} max={trip.endDate} defaultValue={destination?.departureDate??trip.endDate}/></FormField>
 <FormField label="Notes"><textarea name="notes" maxLength={2000} defaultValue={destination?.notes??''}/></FormField><button type="submit">Save destination</button></form></Card>}</>}
 {editing&&<button onClick={()=>setEditing(null)}>Cancel</button>}</fieldset>{busy&&<p role="status">Saving…</p>}</>;
}
