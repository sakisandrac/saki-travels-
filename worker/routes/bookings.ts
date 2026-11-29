import type {Database} from '../db/types';
import {json} from '../http';
import {parseBooking,type Booking} from '../../shared/bookings';
const membership=" FROM trips t JOIN trip_members m ON m.trip_id=t.id JOIN users u ON u.id=m.user_id WHERE t.id=? AND u.access_subject=? AND t.deleted_at IS NULL";
export async function bookingRoutes(request:Request,db:Database|undefined,subject:string):Promise<Response|null>{
 const match=/^\/api\/trips\/([a-zA-Z0-9_-]{1,128})\/bookings(?:\/([a-zA-Z0-9_-]{1,128}))?$/.exec(new URL(request.url).pathname);if(!match)return null;
 const [,trip,id]=match;
 if((!id&&request.method!=='GET')||(id&&request.method!=='PUT'))return json({error:'Method not allowed'},405);
 if(!db)return json({error:'Database unavailable'},503);
 const scope=[trip,subject],member=(await db.prepare('SELECT u.id,m.role'+membership).bind(...scope).all<{id:string;role:string}>()).results[0];if(!member)return json({error:'Not found'},404);
 if(!id){const rows=(await db.prepare('SELECT id,payload,version FROM bookings WHERE trip_id=? AND deleted_at IS NULL AND EXISTS (SELECT 1'+membership+') ORDER BY start_date,id').bind(trip,...scope).all<{id:string;payload:string;version:number}>()).results;return json({bookings:rows.map(r=>({...JSON.parse(r.payload),id:r.id,version:r.version} as Booking))});}
 if(!['admin','editor'].includes(member.role))return json({error:'Forbidden'},403);
 if(request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json')return json({error:'Expected JSON'},415);
 const v=parseBooking(await request.json().catch(()=>null));if(!v)return json({error:'Invalid booking'},400);
 for(const destinationId of new Set([v.destinationId,v.arrivalDestinationId].filter(Boolean))){const found=await db.prepare('SELECT id FROM destinations WHERE trip_id=? AND id=?').bind(trip,destinationId!).all();if(!found.results.length)return json({error:'Booking destination must belong to this trip'},400);}
 const {baseVersion,deleted,...fields}=v,guard='SELECT 1'+membership+" AND m.role IN ('admin','editor')",now=new Date().toISOString();
 const stmt=baseVersion===0?db.prepare('INSERT INTO bookings(trip_id,id,kind,start_date,payload,created_by,updated_by) SELECT ?,?,?,?,?,?,? WHERE EXISTS ('+guard+') ON CONFLICT DO NOTHING RETURNING version').bind(trip,id,v.kind,v.startDate,JSON.stringify(fields),member.id,member.id,...scope):db.prepare("UPDATE bookings SET kind=?,start_date=?,payload=?,updated_by=?,updated_at=?,deleted_at=CASE WHEN ?='1' THEN ? ELSE NULL END,version=version+1 WHERE trip_id=? AND id=? AND version=CAST(? AS INTEGER) AND deleted_at IS NULL AND EXISTS ("+guard+") RETURNING version").bind(v.kind,v.startDate,JSON.stringify(fields),member.id,now,deleted?'1':'0',now,trip,id,String(baseVersion),...scope);
 const saved=(await stmt.all<{version:number}>()).results[0];return saved?json({id,version:saved.version},baseVersion===0?201:200):json({error:'Booking changed; refresh'},409);
}
