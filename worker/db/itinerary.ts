import type {Database} from './types';
import type {Itinerary,ItineraryDay,Activity} from '../../shared/types/itinerary';
const scope=' JOIN destinations d ON d.id=x.destination_id JOIN trips t ON t.id=d.trip_id JOIN trip_members m ON m.trip_id=t.id JOIN users u ON u.id=m.user_id WHERE d.id=? AND u.access_subject=? AND d.deleted_at IS NULL AND t.deleted_at IS NULL';
export async function listItinerary(db:Database,subject:string,destinationId:string):Promise<Itinerary|null>{
 const {results:members}=await db.prepare('SELECT 1 FROM destinations d JOIN trips t ON t.id=d.trip_id JOIN trip_members m ON m.trip_id=t.id JOIN users u ON u.id=m.user_id WHERE d.id=? AND u.access_subject=? AND d.deleted_at IS NULL AND t.deleted_at IS NULL').bind(destinationId,subject).all<{role:string}>();
 if(!members.length)return null;
 const {results:days}=await db.prepare('SELECT x.id,x.destination_id AS destinationId,x.date,x.title,x.notes,x.version FROM itinerary_days x'+scope+' ORDER BY x.date').bind(destinationId,subject).all<ItineraryDay>();
 const {results:activities}=await db.prepare('SELECT x.id,x.destination_id AS destinationId,x.itinerary_day_id AS dayId,x.place_id AS placeId,x.title,x.start_time AS startTime,x.end_time AS endTime,x.address,x.estimated_cost_minor AS estimatedCostMinor,x.currency,x.status,x.sort_order AS sortOrder,x.notes,x.version FROM activities x'+scope+' AND x.deleted_at IS NULL ORDER BY x.sort_order,x.id').bind(destinationId,subject).all<Activity>();
 return {days,activities};
}
