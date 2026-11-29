import type {Expense} from '../../shared/expenses';
import {accountApi} from '../features/trips/accountApi';
import {itineraryApi} from '../features/itinerary/api';
import {placesApi} from '../features/places/api';
import {refreshChecklist} from '../features/checklists/sync';
import {offlineDb} from './database';
import type {MemberTrip} from '../features/trips/accountApi';
import type {DestinationRecord} from '../../shared/types/core';
import type {Itinerary} from '../../shared/types/itinerary';
import type {SavedPlace} from '../../shared/types/places';
import type {Booking} from '../../shared/bookings';
export type Download={subject:string;trip:MemberTrip;destinations:DestinationRecord[];days:{destinationId:string;itinerary:Itinerary;places:SavedPlace[]}[];bookings:Booking[];expenses?:Expense[];savedAt:string};
export async function downloadTrip(subject:string,trip:MemberTrip){
 const api=accountApi(),account=await api.initialize();if(account.subject!==subject)throw Error('Account changed');
 const destinations=await api.destinations(trip.id);
 const days=await Promise.all(destinations.map(async d=>({destinationId:d.id,itinerary:await itineraryApi(d.id).load(),places:await placesApi(d.id).load()})));
 const response=await fetch('/api/trips/'+encodeURIComponent(trip.id)+'/bookings',{credentials:'same-origin',cache:'no-store',redirect:'error'});if(!response.ok)throw Error('Bookings unavailable');const data=await response.json();if(!Array.isArray(data.bookings))throw Error('Invalid bookings');
 const er=await fetch('/api/trips/'+encodeURIComponent(trip.id)+'/expenses',{credentials:'same-origin',cache:'no-store',redirect:'error'});if(!er.ok)throw Error('Expenses unavailable');const ed=await er.json();if(!Array.isArray(ed.expenses))throw Error('Invalid expenses');
 await refreshChecklist({accountId:subject,tripId:trip.id});
 if((await api.initialize()).subject!==subject)throw Error('Account changed');
 const snapshot:Download={subject,trip,destinations,days,bookings:data.bookings,expenses:ed.expenses,savedAt:new Date().toISOString()};
 await offlineDb.downloads.put(snapshot);
}
