import type {Database} from '../db/types';
import {json} from '../http';
import {locations} from '../../shared/types/checklists';
export async function bagRoutes(request:Request,db:Database|undefined,subject:string):Promise<Response|null>{
 const match=/^\/api\/trips\/([a-zA-Z0-9_-]{1,128})\/bags$/.exec(new URL(request.url).pathname);if(!match)return null;
 if(!db)return json({error:'Database unavailable'},503);
 const trip=match[1],guard="SELECT m.role FROM trip_members m JOIN users u ON u.id=m.user_id JOIN trips t ON t.id=m.trip_id WHERE m.trip_id=? AND u.access_subject=? AND t.deleted_at IS NULL";
 const member=(await db.prepare(guard).bind(trip,subject).all<{role:string}>()).results[0];if(!member)return json({error:'Not found'},404);
 const row=(await db.prepare('SELECT names,version FROM packing_bags WHERE trip_id=?').bind(trip).all<{names:string;version:number}>()).results[0];
 const names:string[]=row?JSON.parse(row.names):locations;
 if(request.method==='GET')return json({names,version:row?.version??0});
 if(request.method!=='POST')return json({error:'Method not allowed'},405);
 if(member.role==='viewer')return json({error:'Forbidden'},403);
 const v=await request.json().catch(()=>null) as {old?:string;name?:string;version?:number}|null;
 if(!v||v.version!==(row?.version??0)||typeof v.name!=='string'||v.name.length>80||typeof v.old!=='string')return json({error:'Invalid or stale bag change'},409);
 const name=v.name.trim(),old=v.old;
 if(old==='Not assigned'||(old&&!names.includes(old))||(!old&&!name)||name==='All bags'||(name&&names.some(n=>n.toLowerCase()===name.toLowerCase()&&n!==old)))return json({error:'Invalid bag name'},400);
 const next=old?names.flatMap(n=>n===old?(name?[name]:[]):[n]):[...names,name];
 if(next.length>100)return json({error:'Too many bags'},400);
 if(!db.batch)return json({error:'Database unavailable'},503);
 // A single guarded statement updates the registry; the trigger atomically reassigns items.
 const result=await db.prepare("INSERT INTO packing_bags(trip_id,names,version,old_name,new_name) SELECT ?,?,1,?,? WHERE ?='0' AND EXISTS ("+guard+" AND m.role IN ('admin','editor')) ON CONFLICT(trip_id) DO NOTHING RETURNING version").bind(trip,JSON.stringify(next),old,name,String(v.version),trip,subject);
 const statement=row?db.prepare("UPDATE packing_bags SET names=?,version=version+1,old_name=?,new_name=? WHERE trip_id=? AND version=CAST(? AS INTEGER) AND EXISTS ("+guard+" AND m.role IN ('admin','editor')) RETURNING version").bind(JSON.stringify(next),old,name,trip,String(v.version),trip,subject):result;
 const saved=await statement.all();return saved.results.length?json({names:next,version:(row?.version??0)+1}):json({error:'Bag list changed'},409);
}
