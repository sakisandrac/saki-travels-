import {itineraryApi} from '../../itinerary/api';
import {activityDraft} from '../../places/location';
import {parseActivity} from '../../../../shared/itineraryValidation';
import {FormField} from '../../../components/ui/FormField';
import {itineraryDates} from '../../itinerary/dates';
import {DayBookings} from '../../itinerary/DayBookings';
import {placesApi} from '../../places/api';
import {BackControl} from '../../../components/ui/BackControl';
import {PageHeading} from '../../../components/ui/PageHeading';
import {Map,MapPin,CalendarDays} from 'lucide-react';
import type {Itinerary} from '../../../../shared/types/itinerary';
import {useEffect,useState,useRef,type FormEvent} from 'react';
import {PlacesPanel} from '../../places/PlacesPanel';
import type {SavedPlace} from '../../../../shared/types/places';
import {ItineraryPanel} from '../../itinerary/ItineraryPanel';
import { Link, useParams, useLocation } from 'react-router-dom';
import { EmptyState } from '../../../components/ui/EmptyState';
import { DestinationCard } from '../components/DestinationCard';
import { formatDate } from '../../../lib/dates';
import type { Trip } from '../types';
export function ExplorePage({closetAllowed=false,trip,demo=true,readOnly=false,currencies={}}:{closetAllowed?:boolean;trip:Trip;demo?:boolean;readOnly?:boolean;currencies?:Record<string,string>}) {
 const {pathname,search}=useLocation();
 if(new URLSearchParams(search).get('view')==='itinerary')return <FullTripItinerary closetAllowed={closetAllowed} key={trip.id} trip={trip} demo={demo} readOnly={readOnly} currencies={currencies} back={pathname}/>;
  return <><PageHeading title="Explore" icon={Map}/><Link className="full-itinerary-link" to={pathname+"?view=itinerary"}><CalendarDays size={22}/><span><strong>Entire trip itinerary</strong><small>All days · {formatDate(trip.startDate)} – {formatDate(trip.endDate)}</small></span></Link><div className="destination-list">{trip.destinations.map(destination=><DestinationCard key={destination.id} destination={destination}/>)}</div></>;
}
export function DestinationPage({ closetAllowed=false,trip,demo=true,readOnly=false,currencies={} }: { closetAllowed?:boolean;trip: Trip;demo?:boolean;readOnly?:boolean;currencies?:Record<string,string> }) {
  const { destinationId } = useParams();
  const {search,key}=useLocation();
  const params=new URLSearchParams(search);
  const destination = trip.destinations.find(item=>item.id===destinationId);
  if (!destination) return <EmptyState title="Destination not found" description="Return to Explore to choose a destination."/>;
  return <><BackControl to={demo?"/explore":"/trips/"+trip.id+"/explore"} label="All destinations"/><header className="destination-heading"><PageHeading title={destination.city} icon={MapPin}/><p>{destination.country} · {formatDate(destination.arrivalDate)} – {formatDate(destination.departureDate)}</p>{destination.notes&&<small>{destination.notes}</small>}</header><DestinationTabs closetAllowed={closetAllowed} tripId={trip.id} key={destination.id+':'+key} initialDate={params.get('date')} focusActivity={params.get('activity')} destination={destination} demo={demo} readOnly={readOnly} currency={currencies[destination.id]}/></>;
}

function DestinationTabs({closetAllowed=false,tripId,destination,demo,readOnly,currency,initialDate,focusActivity,placesOnly=false}:{closetAllowed?:boolean;placesOnly?:boolean;initialDate:string|null;focusActivity:string|null;tripId:string;destination:Trip['destinations'][number];demo:boolean;readOnly:boolean;currency?:string}){
 const [itinerary,setItinerary]=useState<Itinerary>({days:[],activities:[]});
 const [tab,setTab]=useState<'itinerary'|'places'|'ideas'>(placesOnly?'places':'itinerary'),[places,setPlaces]=useState<SavedPlace[]>([]),[draft,setDraft]=useState<SavedPlace|null>(null);
 const [revision,setRevision]=useState(0),[saving,setSaving]=useState(false),[scheduleError,setScheduleError]=useState(''),[notice,setNotice]=useState('');
 const dialog=useRef<HTMLDialogElement>(null),lock=useRef(false);
 const dates=itineraryDates(destination.arrivalDate,destination.departureDate);
 useEffect(()=>{if(draft&&!dialog.current?.open)dialog.current?.showModal();else if(!draft&&dialog.current?.open)dialog.current.close();},[draft]);
 function closeSchedule(){if(!lock.current){setDraft(null);setScheduleError('');}}
 async function schedule(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(!draft||readOnly||lock.current)return;
  const f=new FormData(e.currentTarget),date=String(f.get('date')),startTime=String(f.get('time')||'')||null;
  if(!dates.includes(date)){setScheduleError('Choose a date within this destination.');return;}
  lock.current=true;setSaving(true);setScheduleError('');
  try{
   const api=itineraryApi(destination.id),data=demo?itinerary:await api.load();
   let day=data.days.find(d=>d.date===date);
   const dayId=day?.id??crypto.randomUUID();
   const v=parseActivity({...activityDraft(draft),dayId,startTime,endTime:null,estimatedCostMinor:null,currency:currency??'JPY',status:'planned',sortOrder:data.activities.length,baseVersion:0,deleted:false});
   if(!v)throw new Error('Invalid activity');
   if(!day){day={id:dayId,destinationId:destination.id,date,title:'',notes:'',version:1};if(!demo)await api.save('days',dayId,{date,title:'',notes:'',baseVersion:0});}
   const id=crypto.randomUUID();
   if(!demo){await api.save('activities',id,v);setItinerary(await api.load());setRevision(n=>n+1);}
   else {const {baseVersion,deleted,...fields}=v;setItinerary({...data,days:data.days.some(d=>d.id===dayId)?data.days:[...data.days,day],activities:[...data.activities,{...fields,id,destinationId:destination.id,version:1}]});}
   setNotice(draft.name+' scheduled for '+formatDate(date)+'.');setDraft(null);
  }catch{setScheduleError('Could not confirm scheduling. Check the itinerary before retrying.');}finally{lock.current=false;setSaving(false);}
 }

 return <>{!placesOnly&&<div className="destination-tabs"><button aria-pressed={tab==='itinerary'} onClick={()=>setTab('itinerary')}>Itinerary</button><button aria-pressed={tab==='places'} onClick={()=>setTab('places')}>Saved places</button><button aria-pressed={tab==='ideas'} onClick={()=>setTab('ideas')}>Ideas</button></div>}<div hidden={tab==='places'}><ItineraryPanel closetAllowed={closetAllowed} key={revision} ideas={tab==='ideas'} initialDate={initialDate} focusActivity={focusActivity} tripId={tripId} destination={destination} demo={demo} readOnly={readOnly} currency={currency} places={places} onPlaces={setPlaces} onItinerary={setItinerary}/></div><div hidden={tab!=='places'}>{notice&&<p role="status">{notice}</p>}<PlacesPanel destinationId={destination.id} demo={demo} readOnly={readOnly} places={places} onPlaces={setPlaces} itinerary={itinerary} onAdd={p=>{setNotice('');setScheduleError('');setDraft(p);}}/></div><dialog ref={dialog} className="delete-confirmation" aria-label="Schedule a visit" onCancel={e=>{e.preventDefault();closeSchedule();}}>{draft&&<form className="editor-form delete-confirmation-content" onSubmit={schedule}><h2>Schedule a visit ♡</h2><p>{draft.name} · {destination.city}</p><FormField label="Date"><select name="date" required defaultValue=""><option value="" disabled>Choose a date</option>{dates.map(d=><option key={d} value={d}>{formatDate(d)}</option>)}</select></FormField><FormField label="Time (optional)"><input type="time" name="time"/></FormField>{scheduleError&&<p role="alert">{scheduleError}</p>}<button data-action="save" disabled={saving||!dates.length}>{saving?'Saving…':'Schedule visit'}</button><button type="button" data-action="cancel" disabled={saving} onClick={closeSchedule}>Cancel</button></form>}</dialog></>;
}

function FullTripItinerary({closetAllowed=false,trip,demo,readOnly,currencies,back}:{closetAllowed?:boolean;trip:Trip;demo:boolean;readOnly:boolean;currencies:Record<string,string>;back:string}){
 const dates=itineraryDates(trip.startDate,trip.endDate);
 const [selected,setSelected]=useState(trip.startDate);
 const [tab,setTab]=useState<'itinerary'|'places'>('itinerary');
 const [placeDestination,setPlaceDestination]=useState('all');
 const date=dates.includes(selected)?selected:dates[0]??trip.startDate;
 const destinations=trip.destinations.filter(d=>d.arrivalDate<=date&&d.departureDate>=date);
 return <><BackControl to={back} label="All destinations"/><PageHeading title="Entire trip" icon={CalendarDays}/><div className="destination-tabs" style={{marginBottom:16}}><button aria-pressed={tab==='itinerary'} onClick={()=>setTab('itinerary')}>Itinerary</button><button aria-pressed={tab==='places'} onClick={()=>setTab('places')}>Saved places</button></div>{tab==='places'?<><FormField label="Destination"><select value={placeDestination} onChange={e=>setPlaceDestination(e.target.value)}><option value="all">All destinations</option>{trip.destinations.map(d=><option key={d.id} value={d.id}>{d.city} · {formatDate(d.arrivalDate)}</option>)}</select></FormField>{trip.destinations.filter(d=>placeDestination==='all'||d.id===placeDestination).map(d=><section key={d.id}><PageHeading nested title={d.city} icon={MapPin}/><DestinationTabs closetAllowed={closetAllowed} placesOnly tripId={trip.id} destination={d} demo={demo} readOnly={readOnly} currency={currencies[d.id]} initialDate={null} focusActivity={null}/></section>)}</>:<><div className="date-strip" aria-label="All trip days">{dates.map(d=><button type="button" key={d} aria-pressed={date===d} onClick={()=>setSelected(d)}><small>{new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{weekday:'short',timeZone:'UTC'})}</small><strong>{d.slice(-2)}</strong><small>{new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',timeZone:'UTC'})}</small></button>)}</div>{destinations.length?destinations.map(d=><TripDay closetAllowed={closetAllowed} key={d.id+':'+date} tripId={trip.id} destination={d} date={date} demo={demo} readOnly={readOnly} currency={currencies[d.id]}/>):<p>No destination assigned for this day. Trip bookings appear below.</p>}{!demo&&<DayBookings tripId={trip.id} date={date}/>}</>}</>;
}
function TripDay({closetAllowed=false,tripId,destination,date,demo,readOnly,currency}:{closetAllowed?:boolean;tripId:string;destination:Trip['destinations'][number];date:string;demo:boolean;readOnly:boolean;currency?:string}){
 const [places,setPlaces]=useState<SavedPlace[]>([]),[error,setError]=useState(false);
 useEffect(()=>{if(demo)return;let active=true;void placesApi(destination.id).load().then(p=>{if(active)setPlaces(p);},()=>{if(active)setError(true);});return()=>{active=false;};},[destination.id,demo]);
 return <section><PageHeading nested title={destination.city} icon={MapPin}/>{error&&<p role="status">Unable to load saved places.</p>}<ItineraryPanel closetAllowed={closetAllowed} tripId={tripId} destination={destination} initialDate={date} demo={demo} readOnly={readOnly} currency={currency} places={places} onPlaces={setPlaces} hideDateStrip hideBookings/></section>;
}
