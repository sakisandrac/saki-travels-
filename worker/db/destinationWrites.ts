import type {Database} from './types';
import type {DestinationWrite} from '../../shared/destinationValidation';
import {can,type Role} from '../auth/permissions';
export async function saveDestination(db:Database,subject:string,tripId:string,id:string,v:DestinationWrite):Promise<200|201|400|403|404|409>{
 const {results}=await db.prepare('SELECT u.id,m.role,t.start_date AS startDate,t.end_date AS endDate FROM trips t JOIN trip_members m ON m.trip_id=t.id JOIN users u ON u.id=m.user_id WHERE t.id=? AND u.access_subject=? AND t.deleted_at IS NULL').bind(tripId,subject).all<{id:string;role:Role;startDate:string;endDate:string}>();
 const member=results[0];
 if(!member)return 404;
 if(!can(member.role,'edit'))return 403;
 if(v.arrivalDate<member.startDate||v.departureDate>member.endDate)return 400;
 const guard="SELECT 1 FROM trips t JOIN trip_members m ON m.trip_id=t.id JOIN users u ON u.id=m.user_id WHERE t.id=? AND u.access_subject=? AND t.deleted_at IS NULL AND m.role IN ('admin','editor') AND t.start_date<=? AND t.end_date>=?";
 const fields=[v.city,v.country,v.timezone,v.currency,v.arrivalDate,v.departureDate,v.notes];
 const scope=[tripId,subject,v.arrivalDate,v.departureDate];
 const stmt=v.baseVersion===0
 ?db.prepare('INSERT INTO destinations(id,trip_id,city,country,timezone,currency,arrival_date,departure_date,notes,created_by,updated_by,sort_order) SELECT ?,?,?,?,?,?,?,?,?,?,?,COALESCE((SELECT MAX(sort_order)+1 FROM destinations WHERE trip_id=?),0) WHERE EXISTS ('+guard+') ON CONFLICT(id) DO NOTHING RETURNING version').bind(id,tripId,...fields,member.id,member.id,tripId,...scope)
 :db.prepare('UPDATE destinations SET city=?,country=?,timezone=?,currency=?,arrival_date=?,departure_date=?,notes=?,updated_by=?,updated_at=?,version=version+1 WHERE id=? AND trip_id=? AND version=CAST(? AS INTEGER) AND deleted_at IS NULL AND EXISTS ('+guard+') RETURNING version').bind(...fields,member.id,new Date().toISOString(),id,tripId,String(v.baseVersion),...scope);
 const saved=await stmt.all<{version:number}>();
 return saved.results.length?(v.baseVersion===0?201:200):409;
}
