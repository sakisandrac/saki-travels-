import type {MemberTrip} from './accountApi';
import type {DestinationRecord} from '../../../shared/types/core';
import type {Trip} from './types';
export function toTrip(trip:MemberTrip,destinations:DestinationRecord[]):Trip{
 return {id:trip.id,name:trip.name,startDate:trip.startDate,endDate:trip.endDate,destinations:destinations.map(d=>({id:d.id,city:d.city,country:d.country,flag:'📍',arrivalDate:d.arrivalDate,departureDate:d.departureDate,notes:d.notes??''}))};
}
