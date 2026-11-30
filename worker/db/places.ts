import type {Database} from './types';
import type {SavedPlace,PlaceWrite} from '../../shared/types/places';
import {can,type Role} from '../auth/permissions';
const membership=' FROM destinations d JOIN trips t ON t.id=d.trip_id JOIN trip_members m ON m.trip_id=t.id JOIN users u ON u.id=m.user_id WHERE d.id=? AND u.access_subject=? AND d.deleted_at IS NULL AND t.deleted_at IS NULL';
const guard='SELECT 1'+membership+" AND m.role IN ('admin','editor')";
async function member(db:Database,destinationId:string,subject:string){return (await db.prepare('SELECT u.id,m.role'+membership).bind(destinationId,subject).all<{id:string;role:Role}>()).results[0];}
export async function listPlaces(db:Database,destinationId:string,subject:string):Promise<SavedPlace[]|null>{
 if(!await member(db,destinationId,subject))return null;
 return (await db.prepare('SELECT p.id,p.destination_id AS destinationId,p.name,p.category,p.neighborhood,p.address,p.local_address AS localAddress,p.latitude,p.longitude,p.maps_url AS mapsUrl,p.website_url AS websiteUrl,p.opening_hours AS openingHours,p.priority,p.status,p.notes,p.image_url AS imageUrl,p.image_attribution AS imageAttribution,p.version FROM saved_places p WHERE p.destination_id=? AND p.deleted_at IS NULL AND EXISTS (SELECT 1'+membership+') ORDER BY p.name,p.id').bind(destinationId,destinationId,subject).all<SavedPlace>()).results;
}
export async function savePlace(db:Database,destinationId:string,subject:string,id:string,v:PlaceWrite):Promise<200|201|403|404|409>{
 const user=await member(db,destinationId,subject);if(!user)return 404;if(!can(user.role,'edit'))return 403;
 const scope=[destinationId,subject],now=new Date().toISOString();
 const fields=[v.name,v.category,v.neighborhood,v.address,v.localAddress,v.latitude===null?'':String(v.latitude),v.longitude===null?'':String(v.longitude),v.mapsUrl,v.websiteUrl,v.openingHours,v.priority,v.status,v.notes,v.imageUrl??'',v.imageAttribution??''];
 const stmt=v.deleted?db.prepare('UPDATE saved_places SET deleted_at=?,updated_at=?,updated_by=?,version=version+1 WHERE id=? AND destination_id=? AND version=CAST(? AS INTEGER) AND deleted_at IS NULL AND EXISTS ('+guard+') RETURNING version').bind(now,now,user.id,id,destinationId,String(v.baseVersion),...scope):v.baseVersion===0?db.prepare("INSERT INTO saved_places(id,destination_id,name,category,neighborhood,address,local_address,latitude,longitude,maps_url,website_url,opening_hours,priority,status,notes,image_url,image_attribution,created_by,updated_by) SELECT ?,?,?,?,?,?,?,CAST(NULLIF(?,'') AS REAL),CAST(NULLIF(?,'') AS REAL),?,?,?,?,?,?,?,?,?,? WHERE EXISTS ("+guard+") ON CONFLICT DO NOTHING RETURNING version").bind(id,destinationId,...fields,user.id,user.id,...scope):db.prepare("UPDATE saved_places SET name=?,category=?,neighborhood=?,address=?,local_address=?,latitude=CAST(NULLIF(?,'') AS REAL),longitude=CAST(NULLIF(?,'') AS REAL),maps_url=?,website_url=?,opening_hours=?,priority=?,status=?,notes=?,image_url=?,image_attribution=?,updated_by=?,updated_at=?,version=version+1 WHERE id=? AND destination_id=? AND version=CAST(? AS INTEGER) AND deleted_at IS NULL AND EXISTS ("+guard+") RETURNING version").bind(...fields,user.id,now,id,destinationId,String(v.baseVersion),...scope);
 return (await stmt.all<{version:number}>()).results.length?(v.baseVersion===0?201:200):409;
}
