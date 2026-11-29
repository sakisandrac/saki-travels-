import {itineraryDates} from '../../itinerary/dates';
import {DayBookings} from '../../itinerary/DayBookings';
import {placesApi} from '../../places/api';
import {BackControl} from '../../../components/ui/BackControl';
import {PageHeading} from '../../../components/ui/PageHeading';
import {Map,MapPin,CalendarDays} from 'lucide-react';
import type {Itinerary} from '../../../../shared/types/itinerary';
import {useEffect,useState} from 'react';
import {PlacesPanel} from '../../places/PlacesPanel';
import type {SavedPlace} from '../../../../shared/types/places';
import {ItineraryPanel} from '../../itinerary/ItineraryPanel';
import { Link, useParams, useLocation } from 'react-router-dom';
import { EmptyState } from '../../../components/ui/EmptyState';
import { DestinationCard } from '../components/DestinationCard';
import { formatDate } from '../../../lib/dates';
import type { Trip } from '../types';
export function ExplorePage({trip,demo=true,readOnly=false,currencies={}}:{trip:Trip;demo?:boolean;readOnly?:boolean;currencies?:Record<string,string>}) {
 const {pathname,search}=useLocation();
 if(new URLSearchParams(search).get('view')==='itinerary')return <FullTripItinerary key={trip.id} trip={trip} demo={demo} readOnly={readOnly} currencies={currencies} back={pathname}/>;
  return <><PageHeading title="Explore" icon={Map}/><Link className="full-itinerary-link" to={pathname+"?view=itinerary"}><CalendarDays size={22}/><span><strong>Entire trip itinerary</strong><small>All days · {formatDate(trip.startDate)} – {formatDate(trip.endDate)}</small></span></Link><div className="destination-list">{trip.destinations.map(destination=><DestinationCard key={destination.id} destination={destination}/>)}</div></>;
}
export function DestinationPage({ trip,demo=true,readOnly=false,currencies={} }: { trip: Trip;demo?:boolean;readOnly?:boolean;currencies?:Record<string,string> }) {
  const { destinationId } = useParams();
  const {search,key}=useLocation();
  const params=new URLSearchParams(search);
  const destination = trip.destinations.find(item=>item.id===destinationId);
  if (!destination) return <EmptyState title="Destination not found" description="Return to Explore to choose a destination."/>;
  return <><BackControl to={demo?"/explore":"/trips/"+trip.id+"/explore"} label="All destinations"/><header className="destination-heading"><PageHeading title={destination.city} icon={MapPin}/><p>{destination.country} · {formatDate(destination.arrivalDate)} – {formatDate(destination.departureDate)}</p>{destination.notes&&<small>{destination.notes}</small>}</header><DestinationTabs tripId={trip.id} key={destination.id+':'+key} initialDate={params.get('date')} focusActivity={params.get('activity')} destination={destination} demo={demo} readOnly={readOnly} currency={currencies[destination.id]}/></>;
}

function DestinationTabs({tripId,destination,demo,readOnly,currency,initialDate,focusActivity}:{initialDate:string|null;focusActivity:string|null;tripId:string;destination:Trip['destinations'][number];demo:boolean;readOnly:boolean;currency?:string}){
 const [itinerary,setItinerary]=useState<Itinerary>({days:[],activities:[]});
 const [tab,setTab]=useState<'itinerary'|'places'|'ideas'>('itinerary'),[places,setPlaces]=useState<SavedPlace[]>([]),[draft,setDraft]=useState<SavedPlace|null>(null);
 return <><div className="destination-tabs"><button aria-pressed={tab==='itinerary'} onClick={()=>setTab('itinerary')}>Itinerary</button><button aria-pressed={tab==='places'} onClick={()=>setTab('places')}>Saved places</button><button aria-pressed={tab==='ideas'} onClick={()=>setTab('ideas')}>Ideas</button></div><div hidden={tab==='places'}><ItineraryPanel ideas={tab==='ideas'} initialDate={initialDate} focusActivity={focusActivity} tripId={tripId} destination={destination} demo={demo} readOnly={readOnly} currency={currency} places={places} onPlaces={setPlaces} onItinerary={setItinerary} placeDraft={draft} onDraftConsumed={()=>setDraft(null)}/></div><div hidden={tab!=='places'}><PlacesPanel destinationId={destination.id} demo={demo} readOnly={readOnly} places={places} onPlaces={setPlaces} itinerary={itinerary} onAdd={p=>{setDraft(p);setTab('itinerary');}}/></div></>;
}

function FullTripItinerary({trip,demo,readOnly,currencies,back}:{trip:Trip;demo:boolean;readOnly:boolean;currencies:Record<string,string>;back:string}){
 const dates=itineraryDates(trip.startDate,trip.endDate);
 const [selected,setSelected]=useState(trip.startDate);
 const date=dates.includes(selected)?selected:dates[0]??trip.startDate;
 const destinations=trip.destinations.filter(d=>d.arrivalDate<=date&&d.departureDate>=date);
 return <><BackControl to={back} label="All destinations"/><PageHeading title="Entire trip itinerary" icon={CalendarDays}/><div className="date-strip" aria-label="All trip days">{dates.map(d=><button type="button" key={d} aria-pressed={date===d} onClick={()=>setSelected(d)}><small>{new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{weekday:'short',timeZone:'UTC'})}</small><strong>{d.slice(-2)}</strong><small>{new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',timeZone:'UTC'})}</small></button>)}</div>{destinations.length?destinations.map(d=><TripDay key={d.id+':'+date} tripId={trip.id} destination={d} date={date} demo={demo} readOnly={readOnly} currency={currencies[d.id]}/>):<p>No destination assigned for this day. Trip bookings appear below.</p>}{!demo&&<DayBookings tripId={trip.id} date={date}/>}</>;
}
function TripDay({tripId,destination,date,demo,readOnly,currency}:{tripId:string;destination:Trip['destinations'][number];date:string;demo:boolean;readOnly:boolean;currency?:string}){
 const [places,setPlaces]=useState<SavedPlace[]>([]),[error,setError]=useState(false);
 useEffect(()=>{if(demo)return;let active=true;void placesApi(destination.id).load().then(p=>{if(active)setPlaces(p);},()=>{if(active)setError(true);});return()=>{active=false;};},[destination.id,demo]);
 return <section><PageHeading nested title={destination.city} icon={MapPin}/>{error&&<p role="status">Unable to load saved places.</p>}<ItineraryPanel tripId={tripId} destination={destination} initialDate={date} demo={demo} readOnly={readOnly} currency={currency} places={places} onPlaces={setPlaces} hideDateStrip hideBookings/></section>;
}
