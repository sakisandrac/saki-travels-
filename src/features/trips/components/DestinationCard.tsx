import { ChevronRight } from 'lucide-react';
import { useLocation, Link } from 'react-router-dom';
import { formatDate } from '../../../lib/dates';
import type { Destination } from '../types';
export function DestinationCard({ destination }: { destination: Destination }) {
  const base=useLocation().pathname.match(/^\/trips\/[^/]+/)?.[0]??'';
  return <Link className="destination-card" to={base+'/explore/'+destination.id}><span className="destination-icon" aria-hidden="true">{destination.flag}</span><span className="destination-copy"><strong>{destination.city}</strong><span>{destination.country} · {formatDate(destination.arrivalDate)} – {formatDate(destination.departureDate)}</span></span><ChevronRight size={18} aria-hidden="true"/></Link>;
}
