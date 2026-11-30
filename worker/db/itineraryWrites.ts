import type {Database} from './types';
import type {DayWrite,ActivityWrite} from '../../shared/itineraryValidation';
import {can,type Role} from '../auth/permissions';
const membership=' FROM destinations d JOIN trips t ON t.id=d.trip_id JOIN trip_members m ON m.trip_id=t.id JOIN users u ON u.id=m.user_id WHERE d.id=? AND u.access_subject=? AND d.deleted_at IS NULL AND t.deleted_at IS NULL';
const guard="SELECT 1"+membership+" AND m.role IN ('admin','editor')";
type Status=200|201|400|403|404|409;
export async function writeItinerary(db:Database,subject:string,destinationId:string,id:string,v:DayWrite|ActivityWrite,targetId?:string):Promise<Status>{
 const {results}=await db.prepare('SELECT u.id,m.role,d.arrival_date AS arrival,d.departure_date AS departure'+membership).bind(destinationId,subject).all<{id:string;role:Role;arrival:string;departure:string}>();
 const member=results[0];if(!member)return 404;if(!can(member.role,'edit'))return 403;
 if(targetId&&targetId!==destinationId){
  if('date' in v||v.deleted||!v.baseVersion)return 400;
  const fields=[targetId,v.placeId??'',v.dayId??'',v.title,v.startTime??'',v.endTime??'',v.address,v.estimatedCostMinor===null?'':String(v.estimatedCostMinor),v.currency,v.status,String(v.sortOrder),v.notes,member.id,new Date().toISOString(),id,destinationId,String(v.baseVersion)];
  const sql="UPDATE activities SET destination_id=?,place_id=NULLIF(?,''),itinerary_day_id=NULLIF(?,''),title=?,start_time=NULLIF(?,''),end_time=NULLIF(?,''),address=?,estimated_cost_minor=CAST(NULLIF(?,'') AS INTEGER),currency=?,status=?,sort_order=CAST(? AS INTEGER),notes=?,updated_by=?,updated_at=?,version=version+1 WHERE id=? AND destination_id=? AND version=CAST(? AS INTEGER) AND deleted_at IS NULL AND EXISTS ("+guard+") AND EXISTS ("+guard+" AND d.trip_id=(SELECT trip_id FROM destinations WHERE id=?)) AND (?='' OR EXISTS (SELECT 1 FROM itinerary_days y JOIN destinations z ON z.id=y.destination_id WHERE y.id=? AND y.destination_id=? AND y.date BETWEEN z.arrival_date AND z.departure_date)) AND (?='' OR EXISTS (SELECT 1 FROM saved_places p WHERE p.id=? AND p.destination_id=? AND p.deleted_at IS NULL)) RETURNING version";
  const saved=await db.prepare(sql).bind(...fields,destinationId,subject,targetId,subject,destinationId,v.dayId??'',v.dayId??'',targetId,v.placeId??'',v.placeId??'',targetId).all<{version:number}>();
  return saved.results.length?200:409;
 }
 const scope=[destinationId,subject];
 let stmt;
 if('date' in v){
  if(v.date<member.arrival||v.date>member.departure)return 400;
  const dayGuard=guard+' AND d.arrival_date<=? AND d.departure_date>=?';
  const bounds=[...scope,v.date,v.date];
  stmt=v.baseVersion===0?db.prepare('INSERT INTO itinerary_days(id,destination_id,date,title,notes) SELECT ?,?,?,?,? WHERE EXISTS ('+dayGuard+') ON CONFLICT DO NOTHING RETURNING version').bind(id,destinationId,v.date,v.title,v.notes,...bounds):db.prepare('UPDATE itinerary_days SET title=?,notes=?,version=version+1 WHERE id=? AND destination_id=? AND date=? AND version=CAST(? AS INTEGER) AND EXISTS ('+dayGuard+') RETURNING version').bind(v.title,v.notes,id,destinationId,v.date,String(v.baseVersion),...bounds);
 }else{
  const dayGuard=" AND (?='' OR EXISTS (SELECT 1 FROM itinerary_days y JOIN destinations z ON z.id=y.destination_id WHERE y.id=? AND y.destination_id=? AND y.date BETWEEN z.arrival_date AND z.departure_date))";
  const placeGuard=" AND (?='' OR EXISTS (SELECT 1 FROM saved_places p WHERE p.id=? AND p.destination_id=? AND p.deleted_at IS NULL))";
  const bounds=[...scope,v.dayId??'',v.dayId??'',destinationId,v.placeId??'',v.placeId??'',destinationId];
  const fields=[v.placeId??'',v.dayId??'',v.title,v.startTime??'',v.endTime??'',v.address,v.estimatedCostMinor===null?'':String(v.estimatedCostMinor),v.currency,v.status,String(v.sortOrder),v.notes];
  if(v.deleted)stmt=db.prepare("UPDATE activities SET deleted_at=?,updated_at=?,updated_by=?,version=version+1 WHERE id=? AND destination_id=? AND version=CAST(? AS INTEGER) AND deleted_at IS NULL AND EXISTS ("+guard+") RETURNING version").bind(new Date().toISOString(),new Date().toISOString(),member.id,id,destinationId,String(v.baseVersion),...scope);
  else if(v.baseVersion===0)stmt=db.prepare("INSERT INTO activities(id,destination_id,place_id,itinerary_day_id,title,start_time,end_time,address,estimated_cost_minor,currency,status,sort_order,notes,created_by,updated_by) SELECT ?,?,NULLIF(?,''),NULLIF(?,''),?,NULLIF(?,''),NULLIF(?,''),?,CAST(NULLIF(?,'') AS INTEGER),?,?,CAST(? AS INTEGER),?,?,? WHERE EXISTS ("+guard+")"+dayGuard+placeGuard+" ON CONFLICT DO NOTHING RETURNING version").bind(id,destinationId,...fields,member.id,member.id,...bounds);
  else stmt=db.prepare("UPDATE activities SET place_id=NULLIF(?,''),itinerary_day_id=NULLIF(?,''),title=?,start_time=NULLIF(?,''),end_time=NULLIF(?,''),address=?,estimated_cost_minor=CAST(NULLIF(?,'') AS INTEGER),currency=?,status=?,sort_order=CAST(? AS INTEGER),notes=?,updated_by=?,updated_at=?,version=version+1 WHERE id=? AND destination_id=? AND version=CAST(? AS INTEGER) AND deleted_at IS NULL AND EXISTS ("+guard+")"+dayGuard+placeGuard.replace("p.deleted_at IS NULL","(p.deleted_at IS NULL OR p.id=activities.place_id)")+" RETURNING version").bind(...fields,member.id,new Date().toISOString(),id,destinationId,String(v.baseVersion),...bounds);
 }
 const saved=await stmt.all<{version:number}>();return saved.results.length?(v.baseVersion===0?201:200):409;
}
