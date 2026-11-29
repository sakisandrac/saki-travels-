import type {Database} from '../db/types';
import {json} from '../http';
export async function lifecycleRoutes(request:Request,db:Database|undefined,subject:string):Promise<Response|null>{
 const path=new URL(request.url).pathname;
 const match=/^\/api\/trips\/([a-zA-Z0-9_-]{1,128})(?:\/destinations\/([a-zA-Z0-9_-]{1,128}))?\/archive$/.exec(path);
 if(!match)return null;
 if(!db)return json({error:'Database not configured'},503);
 const [,tripId,destinationId]=match;
 const guard="SELECT 1 FROM trip_members m JOIN users u ON u.id=m.user_id WHERE m.trip_id=? AND u.access_subject=? AND m.role='admin'";
 if(!(await db.prepare(guard).bind(tripId,subject).all()).results.length)return json({error:'Not found'},404);
 if(request.method==='GET'&&!destinationId){
  const {results}=await db.prepare("SELECT id,city AS name,version FROM destinations WHERE trip_id=? AND deleted_at IS NOT NULL AND EXISTS ("+guard+") ORDER BY city").bind(tripId,tripId,subject).all();
  return json({destinations:results});
 }
 if(request.method!=='POST')return json({error:'Method not allowed'},405);
 const raw=await request.json().catch(()=>null);
 if(!raw||typeof raw.archived!=='boolean'||!Number.isSafeInteger(raw.baseVersion)||raw.baseVersion<1)return json({error:'Invalid archive request'},400);
 const table=destinationId?'destinations':'trips';
 const now=new Date().toISOString();
 const scope=destinationId?" AND trip_id=? AND EXISTS (SELECT 1 FROM trips t WHERE t.id=destinations.trip_id AND t.deleted_at IS NULL AND t.start_date<=destinations.arrival_date AND t.end_date>=destinations.departure_date)":"";
 const sql="UPDATE "+table+" SET deleted_at="+(raw.archived?"?":"NULL")+",updated_at=?,updated_by=(SELECT id FROM users WHERE access_subject=?),version=version+1 WHERE id=? AND version=CAST(? AS INTEGER) AND deleted_at IS "+(raw.archived?"NULL":"NOT NULL")+scope+" AND EXISTS ("+guard+") RETURNING id,version";
 const args=[...(raw.archived?[now]:[]),now,subject,destinationId??tripId,String(raw.baseVersion),...(destinationId?[tripId]:[]),tripId,subject];
 const {results}=await db.prepare(sql).bind(...args).all();
 return results.length?json(results[0]):json({error:'Record changed or destination dates no longer fit the trip'},409);
}
