import type {Itinerary} from '../../../../shared/types/itinerary';
import {useState} from 'react';
import {PlacesPanel} from '../../places/PlacesPanel';
import type {SavedPlace} from '../../../../shared/types/places';
import {ItineraryPanel} from '../../itinerary/ItineraryPanel';
import { Link, useParams } from 'react-router-dom';
import { Card } from '../../../components/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { DestinationCard } from '../components/DestinationCard';
import { formatDate } from '../../../lib/dates';
import type { Trip } from '../types';
export function ExplorePage({ trip }: { trip: Trip }) {
  return <><h1>Explore ♡</h1><div className="destination-list">{trip.destinations.map(destination=><DestinationCard key={destination.id} destination={destination}/>)}</div></>;
}
export function DestinationPage({ trip,demo=true,readOnly=false,currencies={} }: { trip: Trip;demo?:boolean;readOnly?:boolean;currencies?:Record<string,string> }) {
  const { destinationId } = useParams();
  const destination = trip.destinations.find(item=>item.id===destinationId);
  if (!destination) return <EmptyState title="Destination not found" description="Return to Explore to choose a destination."/>;
  return <><Link to="/explore">← All destinations</Link><Card><h1>{destination.city} {destination.flag}</h1><p>{formatDate(destination.arrivalDate)} – {formatDate(destination.departureDate)}</p><p>{destination.notes}</p></Card><DestinationTabs key={destination.id} destination={destination} demo={demo} readOnly={readOnly} currency={currencies[destination.id]}/></>;
}

function DestinationTabs({destination,demo,readOnly,currency}:{destination:Trip['destinations'][number];demo:boolean;readOnly:boolean;currency?:string}){
 const [itinerary,setItinerary]=useState<Itinerary>({days:[],activities:[]});
 const [tab,setTab]=useState<'itinerary'|'places'>('itinerary'),[places,setPlaces]=useState<SavedPlace[]>([]),[draft,setDraft]=useState<SavedPlace|null>(null);
 return <><div className="editor-actions"><button aria-pressed={tab==='itinerary'} onClick={()=>setTab('itinerary')}>Itinerary</button><button aria-pressed={tab==='places'} onClick={()=>setTab('places')}>Saved places</button></div><p className="preview-note">{tab==='itinerary'?'Choose a day, then add activities or places you want to visit.':'Collect places here, then schedule a visit when you are ready.'}</p><div hidden={tab!=='itinerary'}><ItineraryPanel destination={destination} demo={demo} readOnly={readOnly} currency={currency} places={places} onItinerary={setItinerary} placeDraft={draft} onDraftConsumed={()=>setDraft(null)}/></div><div hidden={tab!=='places'}><PlacesPanel destinationId={destination.id} demo={demo} readOnly={readOnly} places={places} onPlaces={setPlaces} itinerary={itinerary} onAdd={p=>{setDraft(p);setTab('itinerary');}}/></div></>;
}
