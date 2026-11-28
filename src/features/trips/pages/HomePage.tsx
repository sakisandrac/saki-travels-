import { Link } from 'react-router-dom';
import { Card } from '../../../components/Card';
import { Progress } from '../../../components/ui/Progress';
import { localDate } from '../../../lib/dates';
import { TripHero } from '../components/TripHero';
import { DestinationCard } from '../components/DestinationCard';
import type { Trip } from '../types';
export function HomePage({ trip }: { trip: Trip }) {
  return <><TripHero trip={trip} today={localDate()}/><h2>Our destinations ♡</h2><div className="destination-list">{trip.destinations.map(destination=><DestinationCard key={destination.id} destination={destination}/>)}</div><h2>Before we go</h2><div className="tiles"><Card><Link to="/lists">Packing</Link><Progress label="Demo packed items" completed={3} total={10}/></Card><Card><Link to="/lists">Pre-trip tasks</Link><Progress label="Demo completed tasks" completed={1} total={4}/></Card></div><p className="preview-note">Preview only · offline downloads and sync are not enabled yet.</p></>;
}
