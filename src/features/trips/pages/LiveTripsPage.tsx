import {HomeAgenda} from '../components/HomeAgenda';
import {useEffect,useState,type FormEvent} from 'react';
import {Pencil,MapPin,MoreHorizontal,Plus,Map,Ticket,ListChecks,Folder,Calculator,Download,Archive,Settings} from 'lucide-react';
import {formatDate} from '../../../lib/dates';
import {Link,useLocation} from 'react-router-dom';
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
 const location=useLocation();
 const [cities,setCities]=useState<Record<string,string[]>>({});
 const [openMenu,setOpenMenu]=useState('');
 useEffect(()=>{if(selected)return;let active=true;void Promise.all(trips.map(async t=>[t.id,(await api.destinations(t.id).catch(()=>[])).map(d=>d.city)] as const)).then(rows=>{if(active)setCities(Object.fromEntries(rows));});return()=>{active=false;};},[trips,selected]);
 const trip=trips.find(t=>t.id===selected);
 async function loadArchive(){await save(async()=>{setArchived(await api.trips(true));setRemoved(trip?.role==='admin'?await api.archivedDestinations(trip.id):[]);setShowArchive(true);});}
 useEffect(()=>{if(location.pathname==='/archive')void loadArchive();},[location.pathname]);
 async function archive(id:string,version:number,value:boolean,destinationId?:string){if(value&&!window.confirm('Archive this '+(destinationId?'destination':'trip')+'? Its plans will be preserved.'))return;await save(async()=>{await api.archive(id,version,value,destinationId);onReload();});}
 async function save(action:()=>Promise<void>){if(busy)return;setBusy(true);setError('');try{await action();setEditing(null);}catch{setError('Save could not be confirmed. Reload your trips before trying again.');}finally{setBusy(false);}}
 const destination=destinations.find(d=>d.id===editing);
 function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();const data=new FormData(e.currentTarget);
  const value=parseDestination({...Object.fromEntries(data),baseVersion:destination?.version??0});
  if(!value){setError('Check all fields, including arrival and departure dates, time zone and currency.');return;}
  void save(()=>onDestination(destination?.id??crypto.randomUUID(),value));
 }
 return <>{trip?<div className="adventure-heading"><h1>Manage adventure ♡</h1></div>:location.pathname==='/archive'?<h1>Archived adventures ♡</h1>:<h1 className="journal-sr-only">My adventures</h1>}{!trip&&location.pathname==='/trips'&&<HomeAgenda trips={trips}/>} {error&&<p role="alert">{error}</p>}<fieldset disabled={busy} className="editor-form">
 {trip&&<section className="adventure-current"><small>Current adventure</small><div className="adventure-heading"><h2>{trip.name}</h2><button aria-label="Trip options" aria-expanded={menu} onClick={()=>setMenu(!menu)}><MoreHorizontal size={20}/></button></div><p>{formatDate(trip.startDate)} – {formatDate(trip.endDate)}</p><p>{destinations.map(d=>d.city).join(' · ')}</p><Link to={"/trips/"+trip.id}>Open trip →</Link>{menu&&<div className="editor-actions">{trip.role==='admin'&&<button onClick={()=>{setEditing('trip');setMenu(false);}}>Edit trip</button>}{trip.role==='admin'&&<button onClick={()=>void archive(trip.id,trip.version,true)}>Archive trip</button>}<button onClick={()=>{setDetails(true);setMenu(false);}}>Manage destinations</button>{trip.role==='admin'&&<Link to={"/trips/"+trip.id+"/members"}>Family access</Link>}</div>}</section>}
 {editing==='trip'&&trip&&<Card><TripForm key={trip.id} trip={toTrip(trip,destinations)} onSave={v=>void save(()=>onEdit(trip.id,v,trip.version))}/><button type="button" data-action="cancel" onClick={()=>setEditing(null)}>Cancel</button></Card>}
 {!trip&&location.pathname!=='/archive'&&<><div className="journal-section-heading"><h2>My adventures</h2><button onClick={()=>setEditing('new')}><Plus size={15}/> New journal</button></div>{trips.filter(t=>t.id!==selected).map((t,i)=><article className="journal-cover" key={t.id}><div className="journal-cover-top"><div className="journal-polaroid"><div className="journal-postcard"><svg viewBox="0 0 120 100" aria-hidden="true"><circle cx="87" cy="24" r="14" fill="#f6c3d3"/><path d="M0 77L35 28 65 67 84 43 120 83V100H0Z" fill="#d9b9c8"/><path d="M22 46L35 28 49 46 36 42Z" fill="#fffaf5"/><path d="M0 85Q35 66 70 87T120 82V100H0Z" fill="#e9d8c8"/><path d="M17 18l19 7 16-8-12 13 4 12-10-9-13 5 7-10z" fill="#a3446c"/></svg></div><small>{cities[t.id]?.[0]??'somewhere lovely'} ♡</small></div><div className="journal-cover-copy"><small>VOL. {String(i+1).padStart(2,'0')} · {t.startDate.slice(0,4)}</small><div className="adventure-heading"><div><small>{t.startDate>new Date().toISOString().slice(0,10)?'UPCOMING ADVENTURE':'ADVENTURE'}</small><h3>{t.name}</h3><p>{formatDate(t.startDate)} – {formatDate(t.endDate)}</p><small>{cities[t.id]?.join(' · ')}</small></div><button aria-label={'Options for '+t.name} aria-expanded={openMenu===t.id} onClick={()=>setOpenMenu(openMenu===t.id?'':t.id)}><MoreHorizontal size={20}/></button></div><span className="journal-stamp">Adventure awaits ♡</span></div></div>{openMenu===t.id&&<Link to={'/trips/'+t.id+'/manage'}>Manage adventure</Link>}<div className="hub-shortcuts">{[{path:'explore',label:'Explore',Icon:Map},{path:'bookings',label:'Bookings',Icon:Ticket},{path:'lists',label:'Lists',Icon:ListChecks},{path:'documents',label:'Docs',Icon:Folder}].map(({path,label,Icon})=><Link key={path} to={'/trips/'+t.id+'/'+path}><span><Icon size={22}/></span>{label}</Link>)}</div><button className="hub-open" onClick={()=>onSelect(t.id)}>Open my journal →</button></article>)}</>}
 {!trip&&location.pathname!=='/archive'&&<>{editing==='new'&&<Card><TripForm onSave={v=>void save(()=>onCreate(v))}/><button type="button" data-action="cancel" onClick={()=>setEditing(null)}>Cancel</button></Card>}<h2 className="journal-pouch-title">My travel pouch</h2><div className="hub-essentials">{[{path:'/currency',label:'Currency',Icon:Calculator},{path:'/settings#downloads',label:'Offline',Icon:Download},{path:'/archive',label:'Memories',Icon:Archive},{path:'/settings',label:'Settings',Icon:Settings}].map(({path,label,Icon})=><Link key={path} to={path}><Icon size={24}/>{label}</Link>)}</div></>}
 {trip&&editing==='new'&&<Card><TripForm onSave={v=>void save(()=>onCreate(v))}/><button type="button" data-action="cancel" onClick={()=>setEditing(null)}>Cancel</button></Card>}
 {trip&&<button aria-expanded={details} onClick={()=>setDetails(!details)}>{details?'Hide destinations':'Manage destinations'}</button>}{trip&&details&&<><h2>Destinations</h2>{destinations.map(d=><Card key={d.id}><div className="trip-destination-row"><MapPin size={22} aria-hidden="true"/><div className="trip-destination-copy"><strong>{d.city}</strong><small>{d.country}</small><small>{formatDate(d.arrivalDate)} – {formatDate(d.departureDate)}</small></div>{trip.role!=='viewer'&&<button type="button" className="icon-action" aria-label={'Edit '+d.city} onClick={()=>setEditing(d.id)}><Pencil size={18}/></button>}{trip.role==='admin'&&<button onClick={()=>void archive(trip.id,d.version,true,d.id)}>Archive</button>}</div></Card>)}
 {trip.role!=='viewer'&&<button onClick={()=>setEditing('destination')}>Add destination</button>}
 {(editing==='destination'||destination)&&<Card><form key={editing} className="editor-form" onSubmit={submit}>
 {(['city','country'] as const).map(key=><FormField key={key} label={key==='city'?'City':'Country'}><input name={key} required maxLength={100} defaultValue={destination?.[key]}/></FormField>)}
 <FormField label="Time zone"><TimezoneSelect name="timezone" defaultValue={destination?.timezone} required/></FormField><FormField label="Currency"><CurrencySelect name="currency" defaultValue={destination?.currency} required/></FormField>{error&&<p role="alert">{error}</p>}<FormField label="Arrival"><input type="date" name="arrivalDate" required min={trip.startDate} max={trip.endDate} defaultValue={destination?.arrivalDate??trip.startDate}/></FormField>
 <FormField label="Departure"><input type="date" name="departureDate" required min={trip.startDate} max={trip.endDate} defaultValue={destination?.departureDate??trip.endDate}/></FormField>
 <FormField label="Notes"><textarea name="notes" maxLength={2000} defaultValue={destination?.notes??''}/></FormField><button data-action="save" type="submit">Save destination</button><button type="button" data-action="cancel" onClick={()=>setEditing(null)}>Cancel</button></form></Card>}</>}
 {trip&&<button onClick={()=>showArchive?setShowArchive(false):void loadArchive()}>{showArchive?'Hide archive':'View archive'}</button>}{showArchive&&<><h2>Archived adventures</h2>{archived.map(t=><Card key={t.id}><strong>{t.name}</strong><button onClick={()=>void archive(t.id,t.version,false)}>Restore trip</button></Card>)}{trip?.role==='admin'&&<><h2>Archived destinations</h2>{removed.map(d=><Card key={d.id}><strong>{d.name}</strong><button onClick={()=>void archive(trip.id,d.version,false,d.id)}>Restore destination</button></Card>)}</>}</>}
 </fieldset>{busy&&<p role="status">Saving…</p>}</>;
}
