import type {Database} from './types';
import type {ChecklistWrite} from '../../shared/checklistValidation';
import {can,type Role} from '../auth/permissions';
const membership="SELECT 1 FROM trip_members m JOIN users u ON u.id=m.user_id JOIN trips t ON t.id=m.trip_id WHERE u.access_subject=? AND t.id=? AND t.deleted_at IS NULL AND m.role IN ('admin','editor')";
export async function writeChecklist(db:Database,subject:string,tripId:string,write:ChecklistWrite,mutationId:string):Promise<200|201|403|404|409>{
 const {results:members}=await db.prepare('SELECT m.role FROM trip_members m JOIN users u ON u.id=m.user_id JOIN trips t ON t.id=m.trip_id WHERE u.access_subject=? AND t.id=? AND t.deleted_at IS NULL').bind(subject,tripId).all<{role:Role}>();
 if(!members.length)return 404;
 if(!can(members[0].role,'edit'))return 403;
 const {item:i,baseVersion,deleted}=write;
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(write))))).map(x=>x.toString(16).padStart(2,'0')).join('');
 const receipt=async()=> (await db.prepare('SELECT payload_hash AS hash,version FROM checklist_receipts WHERE trip_id=? AND subject=? AND mutation_id=? AND EXISTS ('+membership+')').bind(tripId,subject,mutationId,subject,tripId).all<{hash:string;version:number}>()).results[0];
 const previous=await receipt();
 if(previous)return previous.hash===hash&&previous.version===baseVersion+1?(baseVersion===0?201:200):409;
 const fields=[i.kind,i.name,i.category,i.owner,String(i.quantity),i.location,i.notes,i.done?'1':'0'];
 const now=new Date().toISOString();
 const statement=baseVersion===0
 ? db.prepare('INSERT INTO checklist_items(trip_id,id,kind,name,category,owner,quantity,location,notes,done,updated_at,mutation_subject,mutation_id,mutation_hash) SELECT ?,?,?,?,?,?,?,?,?,?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM checklist_receipts WHERE trip_id=? AND subject=? AND mutation_id=?) AND EXISTS ('+membership+') ON CONFLICT(trip_id,id) DO NOTHING RETURNING version').bind(tripId,i.id,...fields,now,subject,mutationId,hash,tripId,subject,mutationId,subject,tripId)
 : db.prepare("UPDATE checklist_items SET kind=?,name=?,category=?,owner=?,quantity=?,location=?,notes=?,done=?,updated_at=?,mutation_subject=?,mutation_id=?,mutation_hash=?,deleted_at=CASE WHEN ?='1' THEN ? ELSE NULL END,version=version+1 WHERE trip_id=? AND id=? AND version=CAST(? AS INTEGER) AND deleted_at IS NULL AND NOT EXISTS (SELECT 1 FROM checklist_receipts WHERE trip_id=? AND subject=? AND mutation_id=?) AND EXISTS ("+membership+") RETURNING version").bind(...fields,now,subject,mutationId,hash,deleted?'1':'0',now,tripId,i.id,String(baseVersion),tripId,subject,mutationId,subject,tripId);
 const {results}=await statement.all<{version:number}>();
 if(results.length)return baseVersion===0?201:200;
 const replay=await receipt();
 return replay?.hash===hash&&replay.version===baseVersion+1?(baseVersion===0?201:200):409;
}
