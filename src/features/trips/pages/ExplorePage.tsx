import {BackControl} from '../../../components/ui/BackControl';
import {PageHeading} from '../../../components/ui/PageHeading';
import {Map,MapPin} from 'lucide-react';
import type {Itinerary} from '../../../../shared/types/itinerary';
import {useState} from 'react';
import {PlacesPanel} from '../../places/PlacesPanel';
import type {SavedPlace} from '../../../../shared/types/places';
import {ItineraryPanel} from '../../itinerary/ItineraryPanel';
import { Link, useParams, useLocation } from 'react-router-dom';
import { EmptyState } from '../../../components/ui/EmptyState';
import { DestinationCard } from '../components/DestinationCard';
import { formatDate } from '../../../lib/dates';
import type { Trip } from '../types';
export function ExplorePage({ trip }: { trip: Trip }) {
  return <><PageHeading title="Explore" icon={Map}/><div className="destination-list">{trip.destinations.map(destination=><DestinationCard key={destination.id} destination={destination}/>)}</div></>;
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
