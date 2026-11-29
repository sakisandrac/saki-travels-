import type {Database} from '../db/types';
import {json} from '../http';
export async function memberRoutes(request:Request,db:Database|undefined,subject:string):Promise<Response|null>{
 const match=/^\/api\/trips\/([a-zA-Z0-9_-]{1,128})\/members$/.exec(new URL(request.url).pathname);if(!match)return null;
 if(!['GET','POST'].includes(request.method))return json({error:'Method not allowed'},405);
 if(!db)return json({error:'Database unavailable'},503);
 const trip=match[1],scope=[trip,subject],guard="SELECT 1 FROM trip_members m JOIN users u ON u.id=m.user_id JOIN trips t ON t.id=m.trip_id WHERE m.trip_id=? AND u.access_subject=? AND m.role='admin' AND t.deleted_at IS NULL";
 if(!(await db.prepare(guard).bind(...scope).all()).results.length)return json({error:'Not found'},404);
 if(request.method==='GET'){const {results}=await db.prepare('SELECT u.email,m.role FROM trip_members m JOIN users u ON u.id=m.user_id WHERE m.trip_id=? AND EXISTS ('+guard+') ORDER BY u.email').bind(trip,...scope).all();return json({members:results});}
 if(request.headers.get('content-type')?.split(';')[0].trim()!=='application/json')return json({error:'Expected JSON'},415);
 const v=await request.json().catch(()=>null) as {email?:unknown;role?:unknown}|null;
 if(!v||typeof v.email!=='string'||v.email.length>254||!/^\S+@\S+\.\S+$/.test(v.email.trim())||(v.role!=='editor'&&v.role!=='viewer'))return json({error:'Invalid member'},400);
 const result=await db.prepare('INSERT INTO trip_members(trip_id,user_id,role) SELECT ?,id,? FROM users WHERE email=? COLLATE NOCASE AND EXISTS ('+guard+') ON CONFLICT DO NOTHING RETURNING user_id').bind(trip,v.role,v.email.trim().toLowerCase(),...scope).all();
 return result.results.length?json({added:true},201):json({error:'Account not registered or already a member'},409);
}
