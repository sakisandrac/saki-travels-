import type {Scope} from '../../../shared/types/sync';
import type {StoredItem} from './types';
import {offlineDb,type OfflineDatabase} from '../../offline/database';
import {queueEdit,pendingEdits} from '../../offline/mutationQueue';
import {checklistApi,ChecklistApiError} from './api';
const entity='checklist';
type Api=ReturnType<typeof checklistApi>;
export async function refreshChecklist(scope:Scope,api:Api=checklistApi(),db:OfflineDatabase=offlineDb){
 const items=await api.list(scope);
 await db.transaction('rw',db.records,db.mutations,async()=>{
  const pending=new Set((await pendingEdits(scope,db)).filter(m=>m.entity===entity).map(m=>m.recordId));
  const records=db.records.where('[accountId+tripId]').equals([scope.accountId,scope.tripId]).filter(r=>r.entity===entity);
  await records.filter(r=>!pending.has(r.recordId)).delete();
  await db.records.bulkPut(items.filter(i=>!pending.has(i.id)).map(record=>({...scope,entity,recordId:record.id,record})));
 });
}
export async function cachedChecklist(scope:Scope,db:OfflineDatabase=offlineDb):Promise<StoredItem[]>{
 const rows=await db.records.where('[accountId+tripId]').equals([scope.accountId,scope.tripId]).filter(r=>r.entity===entity&&!r.record.deletedAt).toArray();
 return rows.map(r=>r.record as StoredItem);
}
export function queueChecklist(scope:Scope,item:StoredItem,db:OfflineDatabase=offlineDb){return queueEdit(scope,entity,item,db);}
// One explicit attempt. Ambiguous failures remain queued; no automatic retries until receipts exist.
export async function flushChecklist(scope:Scope,api:Api=checklistApi(),db:OfflineDatabase=offlineDb):Promise<'saved'|'conflict'|'pending'>{
 for(const mutation of (await pendingEdits(scope,db)).filter(m=>m.entity===entity)){
  const item=mutation.record as StoredItem;
  let version:number;
  try{version=await api.write(scope,{item,baseVersion:mutation.baseVersion,deleted:item.deletedAt!==null});}
  catch(error){return error instanceof ChecklistApiError&&error.status===409?'conflict':'pending';}
  await db.transaction('rw',db.records,db.mutations,async()=>{
   if(!await db.mutations.get(mutation.id))return;
   await db.records.put({...scope,entity,recordId:item.id,record:{...item,version}});
   await db.mutations.delete(mutation.id);
  });
 }
 return 'saved';
}
