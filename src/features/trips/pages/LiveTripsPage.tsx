import {useState,type FormEvent} from 'react';
import {Pencil,MapPin,MoreHorizontal,Plus} from 'lucide-react';
import {formatDate} from '../../../lib/dates';
import {Link} from 'react-router-dom';
import {toTrip} from '../recordMapping';
import {Card} from '../../../components/Card';
import {FormField} from '../../../components/ui/FormField';
import {TimezoneSelect,CurrencySelect} from '../../../components/ui/TravelSelect';
import {TripForm} from '../components/TripForm';
import {parseDestination} from '../../../../shared/destinationValidation';
import type {DestinationRecord} from '../../../../shared/types/core';
import {accountApi,type MemberTrip} from '../accountApi';
import type {NewTrip} from '../../../../shared/tripValidation';
import type {DestinationWrite} from '../../../../shared/destinationValidation';
const api=accountApi();
type Props={onReload:()=>void;trips:MemberTrip[];selected:string;destinations:DestinationRecord[];onSelect:(id:string)=>void;onCreate:(v:NewTrip)=>Promise<void>;onEdit:(id:string,v:NewTrip,version:number)=>Promise<void>;onDestination:(id:string,v:DestinationWrite)=>Promise<void>};
export function LiveTripsPage({trips,selected,destinations,onSelect,onCreate,onEdit,onDestination,onReload}:Props){
 const [editing,setEditing]=useState<string|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const [details,setDetails]=useState(false),[menu,setMenu]=useState(false);
 const [archived,setArchived]=useState<MemberTrip[]>([]),[removed,setRemoved]=useState<{id:string;name:string;version:number}[]>([]),[showArchive,setShowArchive]=useState(false);
 const trip=trips.find(t=>t.id===selected);
 async function loadArchive(){await save(async()=>{setArchived(await api.trips(true));setRemoved(trip?.role==='admin'?await api.archivedDestinations(trip.id):[]);setShowArchive(true);});}
 async function archive(id:string,version:number,value:boolean,destinationId?:string){if(value&&!window.confirm('Archive this '+(destinationId?'destination':'trip')+'? Its plans will be preserved.'))return;await save(async()=>{await api.archive(id,version,value,destinationId);onReload();});}
 async function save(action:()=>Promise<void>){if(busy)return;setBusy(true);setError('');try{await action();setEditing(null);}catch{setError('Save could not be confirmed. Reload your trips before trying again.');}finally{setBusy(false);}}
 const destination=destinations.find(d=>d.id===editing);
 function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();const data=new FormData(e.currentTarget);
  const value=parseDestination({...Object.fromEntries(data),baseVersion:destination?.version??0});
  if(!value){setError('Check all fields, including arrival and departure dates, time zone and currency.');return;}
  void save(()=>onDestination(destination?.id??crypto.randomUUID(),value));
 }
 return <><div className="adventure-heading"><h1>My adventures ♡</h1><button onClick={()=>setEditing('new')}><Plus size={16}/> New trip</button></div>{error&&<p role="alert">{error}</p>}<fieldset disabled={busy} className="editor-form">
 {trip&&<section className="adventure-current"><small>Current adventure</small><div className="adventure-heading"><h2>{trip.name}</h2><button aria-label="Trip options" aria-expanded={menu} onClick={()=>setMenu(!menu)}><MoreHorizontal size={20}/></button></div><p>{formatDate(trip.startDate)} – {formatDate(trip.endDate)}</p><p>{destinations.map(d=>d.city).join(' · ')}</p><Link to={"/trips/"+trip.id}>Open trip →</Link>{menu&&<div className="editor-actions">{trip.role==='admin'&&<button onClick={()=>{setEditing('trip');setMenu(false);}}>Edit trip</button>}{trip.role==='admin'&&<button onClick={()=>void archive(trip.id,trip.version,true)}>Archive trip</button>}<button onClick={()=>{setDetails(true);setMenu(false);}}>Manage destinations</button>{trip.role==='admin'&&<Link to={"/trips/"+trip.id+"/members"}>Family access</Link>}</div>}</section>}
 {editing==='trip'&&trip&&<Card><TripForm key={trip.id} trip={toTrip(trip,destinations)} onSave={v=>void save(()=>onEdit(trip.id,v,trip.version))}/></Card>}
 {trips.some(t=>t.id!==selected)&&<><h2>{trip?'Other adventures':'Your adventures'}</h2>{trips.filter(t=>t.id!==selected).map(t=><Card key={t.id}><div className="adventure-heading"><div><strong>{t.name}</strong><p>{formatDate(t.startDate)} – {formatDate(t.endDate)}</p></div><button onClick={()=>onSelect(t.id)}>Open adventure</button><Link to={'/trips/'+t.id+'/manage'}>Manage</Link></div></Card>)}</>}
 <button className="adventure-new" onClick={()=>setEditing('new')}>+ Plan another adventure</button>
 {editing==='new'&&<Card><TripForm onSave={v=>void save(()=>onCreate(v))}/></Card>}
 {trip&&<button aria-expanded={details} onClick={()=>setDetails(!details)}>{details?'Hide destinations':'Manage destinations'}</button>}{trip&&details&&<><h2>Destinations</h2>{destinations.map(d=><Card key={d.id}><div className="trip-destination-row"><MapPin size={22} aria-hidden="true"/><div className="trip-destination-copy"><strong>{d.city}</strong><small>{d.country}</small><small>{formatDate(d.arrivalDate)} – {formatDate(d.departureDate)}</small></div>{trip.role!=='viewer'&&<button type="button" className="icon-action" aria-label={'Edit '+d.city} onClick={()=>setEditing(d.id)}><Pencil size={18}/></button>}{trip.role==='admin'&&<button onClick={()=>void archive(trip.id,d.version,true,d.id)}>Archive</button>}</div></Card>)}
 {trip.role!=='viewer'&&<button onClick={()=>setEditing('destination')}>Add destination</button>}
 {(editing==='destination'||destination)&&<Card><form key={editing} className="editor-form" onSubmit={submit}>
 {(['city','country'] as const).map(key=><FormField key={key} label={key==='city'?'City':'Country'}><input name={key} required maxLength={100} defaultValue={destination?.[key]}/></FormField>)}
 <FormField label="Time zone"><TimezoneSelect name="timezone" defaultValue={destination?.timezone} required/></FormField><FormField label="Currency"><CurrencySelect name="currency" defaultValue={destination?.currency} required/></FormField>{error&&<p role="alert">{error}</p>}<FormField label="Arrival"><input type="date" name="arrivalDate" required min={trip.startDate} max={trip.endDate} defaultValue={destination?.arrivalDate??trip.startDate}/></FormField>
 <FormField label="Departure"><input type="date" name="departureDate" required min={trip.startDate} max={trip.endDate} defaultValue={destination?.departureDate??trip.endDate}/></FormField>
 <FormField label="Notes"><textarea name="notes" maxLength={2000} defaultValue={destination?.notes??''}/></FormField><button type="submit">Save destination</button></form></Card>}</>}
 <button onClick={()=>showArchive?setShowArchive(false):void loadArchive()}>{showArchive?'Hide archive':'View archive'}</button>{showArchive&&<><h2>Archived adventures</h2>{archived.map(t=><Card key={t.id}><strong>{t.name}</strong><button onClick={()=>void archive(t.id,t.version,false)}>Restore trip</button></Card>)}{trip?.role==='admin'&&<><h2>Archived destinations</h2>{removed.map(d=><Card key={d.id}><strong>{d.name}</strong><button onClick={()=>void archive(trip.id,d.version,false,d.id)}>Restore destination</button></Card>)}</>}</>}
 {editing&&<button onClick={()=>setEditing(null)}>Cancel</button>}</fieldset>{busy&&<p role="status">Saving…</p>}</>;
}
