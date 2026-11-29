import type {Database} from '../db/types';
import {json} from '../http';
import {MAX_DOCUMENT_BYTES,validDocument} from '../../shared/documents';
export interface DocumentBucket{put(key:string,value:ArrayBuffer):Promise<unknown>;get(key:string):Promise<{body:ReadableStream}|null>;delete(key:string):Promise<void>}
const memberSql=" FROM trips t JOIN trip_members m ON m.trip_id=t.id JOIN users u ON u.id=m.user_id WHERE t.id=? AND u.access_subject=? AND t.deleted_at IS NULL";
export async function documentRoutes(request:Request,db:Database|undefined,bucket:DocumentBucket|undefined,subject:string):Promise<Response|null>{
 const match=/^\/api\/trips\/([a-zA-Z0-9_-]{1,128})\/documents(?:\/([a-zA-Z0-9_-]{1,128}))?$/.exec(new URL(request.url).pathname);if(!match)return null;
 const [,trip,id]=match,method=request.method;
 if(!(id?['GET','DELETE']:['GET','POST']).includes(method))return json({error:'Method not allowed'},405);
 if(!db||!bucket)return json({error:'Document storage not configured'},503);
 const scope=[trip,subject],member=(await db.prepare('SELECT u.id,m.role'+memberSql).bind(...scope).all<{id:string;role:string}>()).results[0];if(!member)return json({error:'Not found'},404);
 const edit=['admin','editor'].includes(member.role);
 if(method!=='GET'&&!edit)return json({error:'Forbidden'},403);
 if(!id&&method==='GET'){const {results}=await db.prepare('SELECT id,name,mime_type AS type,size,booking_id AS bookingId,created_at AS createdAt FROM documents WHERE trip_id=? AND EXISTS (SELECT 1'+memberSql+') ORDER BY created_at DESC').bind(trip,...scope).all();return json({documents:results});}
 if(id){const row=(await db.prepare('SELECT name,mime_type AS type FROM documents WHERE trip_id=? AND id=? AND EXISTS (SELECT 1'+memberSql+')').bind(trip,id,...scope).all<{name:string;type:string}>()).results[0];if(!row)return json({error:'Not found'},404);
 const key=trip+'/'+id;
 if(method==='GET'){const object=await bucket.get(key);if(!object)return json({error:'File unavailable'},404);return new Response(object.body,{headers:{'Content-Type':row.type,'Content-Disposition':"attachment; filename*=UTF-8''"+encodeURIComponent(row.name).replace(/['()*]/g,c=>'%'+c.charCodeAt(0).toString(16)),'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox"}});}
 const removed=(await db.prepare("DELETE FROM documents WHERE trip_id=? AND id=? AND EXISTS (SELECT 1"+memberSql+" AND m.role IN ('admin','editor')) RETURNING id").bind(trip,id,...scope).all()).results;if(!removed.length)return json({error:'Not found'},404);await bucket.delete(key);return json({deleted:true});
 }
 const length=Number(request.headers.get('content-length'));if(length>MAX_DOCUMENT_BYTES)return json({error:'File too large'},413);
 const type=request.headers.get('content-type')??'',url=new URL(request.url),name=(url.searchParams.get('name')??'').trim(),booking=url.searchParams.get('bookingId')??'';
 if(!name||name.length>200||/[\x00-\x1f\x7f/\\]/.test(name)||!['application/pdf','image/jpeg','image/png'].includes(type)||!request.body)return json({error:'Invalid file'},400);
 if(booking&&!/^[a-zA-Z0-9_-]{1,128}$/.test(booking))return json({error:'Invalid booking'},400);
 const reader=request.body.getReader(),chunks:Uint8Array[]=[];let size=0;while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>MAX_DOCUMENT_BYTES){await reader.cancel();return json({error:'File too large'},413);}chunks.push(value);}
 const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}if(!validDocument(bytes,type))return json({error:'Invalid file content'},400);
 const doc=crypto.randomUUID(),key=trip+'/'+doc,created=new Date().toISOString();
 await bucket.put(key,bytes.buffer);
 try{const result=await db.prepare("INSERT INTO documents(trip_id,id,booking_id,name,mime_type,size,created_at,created_by) SELECT ?,?,NULLIF(?,''),?,?,CAST(? AS INTEGER),?,? WHERE EXISTS (SELECT 1"+memberSql+" AND m.role IN ('admin','editor')) AND (?='' OR EXISTS (SELECT 1 FROM bookings WHERE trip_id=? AND id=? AND deleted_at IS NULL)) RETURNING id").bind(trip,doc,booking,name,type,String(size),created,member.id,...scope,booking,trip,booking).all();if(!result.results.length){await bucket.delete(key);return json({error:'Booking or access unavailable'},409);}return json({id:doc},201);}catch{await bucket.delete(key);return json({error:'Upload failed'},500);}
}
