import type { Trip } from './types';
// Fictional dates and locations only. Replace through the data layer, not UI components.
export const demoTrip: Trip = { id: 'demo', name: 'A little spring escape', startDate: '2027-04-10', endDate: '2027-04-17', destinations: [
  { id: 'kyoto', city: 'Kyoto', country: 'Japan', flag: '🇯🇵', arrivalDate: '2027-04-10', departureDate: '2027-04-14', notes: 'A fictional example destination.' },
  { id: 'osaka', city: 'Osaka', country: 'Japan', flag: '🇯🇵', arrivalDate: '2027-04-14', departureDate: '2027-04-17', notes: 'A fictional example destination.' },
]};
