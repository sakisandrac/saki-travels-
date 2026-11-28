import { Card } from '../../../components/Card';
import { daysUntil, formatDate } from '../../../lib/dates';
import type { Trip } from '../types';
export function TripHero({ trip, today }: { trip: Trip; today: string }) {
  const status = today < trip.startDate ? daysUntil(trip.startDate,today)+' days until takeoff' : today <= trip.endDate ? 'Adventure time!' : 'A lovely memory';
  return <Card className="hero"><div><p className="eyebrow">OUR NEXT ADVENTURE</p><h1>{trip.name}</h1><p>{formatDate(trip.startDate)} – {formatDate(trip.endDate)}</p><strong className="countdown">{status}</strong></div><img className="hero-art" src="/illustrations/suitcase.svg" alt="" width="100" height="120"/></Card>;
}
