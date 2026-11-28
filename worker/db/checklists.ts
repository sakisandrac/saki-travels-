import type { Database } from './types';
import type { StoredItem } from '../../shared/types/checklists';
export async function listChecklist(db:Database,subject:string,tripId:string):Promise<StoredItem[]|null>{
  const {results:members}=await db.prepare('SELECT m.role FROM trip_members m JOIN users u ON u.id=m.user_id JOIN trips t ON t.id=m.trip_id WHERE u.access_subject=? AND t.id=? AND t.deleted_at IS NULL').bind(subject,tripId).all<{role:string}>();
  if(!members.length)return null;
  const {results}=await db.prepare('SELECT c.id,c.kind,c.name,c.category,c.owner,c.quantity,c.location,c.notes,c.done,c.version,c.deleted_at AS deletedAt FROM checklist_items c JOIN trips t ON t.id=c.trip_id JOIN trip_members m ON m.trip_id=t.id JOIN users u ON u.id=m.user_id WHERE u.access_subject=? AND t.id=? AND t.deleted_at IS NULL AND c.deleted_at IS NULL ORDER BY c.category,c.name,c.id').bind(subject,tripId).all<Omit<StoredItem,'done'>&{done:number}>();
  return results.map(i=>({...i,done:i.done===1}));
}
