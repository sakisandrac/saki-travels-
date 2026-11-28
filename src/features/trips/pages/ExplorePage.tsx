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
  return <><Link to="/explore">← All destinations</Link><Card><h1>{destination.city} {destination.flag}</h1><p>{formatDate(destination.arrivalDate)} – {formatDate(destination.departureDate)}</p><p>{destination.notes}</p></Card><ItineraryPanel key={destination.id} destination={destination} demo={demo} readOnly={readOnly} currency={currencies[destination.id]}/></>;
}
