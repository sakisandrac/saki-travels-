import type {Database} from './types';
import type {NewTrip} from '../../shared/tripValidation';
import {defaultItems} from '../../shared/checklistTemplates';
export async function createTrip(db:Database,subject:string,trip:NewTrip):Promise<string|null>{
 if(!db.batch)throw new Error('Atomic batch unavailable');
 const {results}=await db.prepare('SELECT id FROM users WHERE access_subject=?').bind(subject).all<{id:string}>();
 const user=results[0]?.id;
 if(!user)return null;
 const id=crypto.randomUUID();
 const items=defaultItems();
 await db.batch([
  db.prepare('INSERT INTO trips(id,name,start_date,end_date,created_by,updated_by) VALUES(?,?,?,?,?,?)').bind(id,trip.name,trip.startDate,trip.endDate,user,user),
  db.prepare("INSERT INTO trip_members(trip_id,user_id,role) VALUES(?,?,'admin')").bind(id,user),
  db.prepare("INSERT INTO checklist_items(trip_id,id,kind,name,category,owner,quantity,location,notes) SELECT ?,json_extract(value,'$.id'),json_extract(value,'$.kind'),json_extract(value,'$.name'),json_extract(value,'$.category'),json_extract(value,'$.owner'),json_extract(value,'$.quantity'),json_extract(value,'$.location'),json_extract(value,'$.notes') FROM json_each(?)").bind(id,JSON.stringify(items))
 ]);
 return id;
}
