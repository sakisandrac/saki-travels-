import type {Database} from './types';
import type {ChecklistWrite} from '../../shared/checklistValidation';
import {can,type Role} from '../auth/permissions';
const membership="SELECT 1 FROM trip_members m JOIN users u ON u.id=m.user_id JOIN trips t ON t.id=m.trip_id WHERE u.access_subject=? AND t.id=? AND t.deleted_at IS NULL AND m.role IN ('admin','editor')";
export async function writeChecklist(db:Database,subject:string,tripId:string,write:ChecklistWrite):Promise<200|201|403|404|409>{
 const {results:members}=await db.prepare('SELECT m.role FROM trip_members m JOIN users u ON u.id=m.user_id JOIN trips t ON t.id=m.trip_id WHERE u.access_subject=? AND t.id=? AND t.deleted_at IS NULL').bind(subject,tripId).all<{role:Role}>();
 if(!members.length)return 404;
 if(!can(members[0].role,'edit'))return 403;
 const {item:i,baseVersion,deleted}=write;
 const fields=[i.kind,i.name,i.category,i.owner,String(i.quantity),i.location,i.notes,i.done?'1':'0'];
 const now=new Date().toISOString();
 const statement=baseVersion===0
 ? db.prepare('INSERT INTO checklist_items(trip_id,id,kind,name,category,owner,quantity,location,notes,done,updated_at) SELECT ?,?,?,?,?,?,?,?,?,?,? WHERE EXISTS ('+membership+') ON CONFLICT(trip_id,id) DO NOTHING RETURNING version').bind(tripId,i.id,...fields,now,subject,tripId)
 : db.prepare("UPDATE checklist_items SET kind=?,name=?,category=?,owner=?,quantity=?,location=?,notes=?,done=?,updated_at=?,deleted_at=CASE WHEN ?='1' THEN ? ELSE NULL END,version=version+1 WHERE trip_id=? AND id=? AND version=CAST(? AS INTEGER) AND deleted_at IS NULL AND EXISTS ("+membership+") RETURNING version").bind(...fields,now,deleted?'1':'0',now,tripId,i.id,String(baseVersion),subject,tripId);
 const {results}=await statement.all<{version:number}>();
 return results.length?(baseVersion===0?201:200):409;
}
