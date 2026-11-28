import type { LocalRecord, Mutation, Scope } from '../../shared/types/sync';
import { offlineDb, type OfflineDatabase } from './database';

export async function queueEdit(scope: Scope, entity: string, record: LocalRecord, db: OfflineDatabase = offlineDb): Promise<Mutation> {
  const key: [string,string,string,string] = [scope.accountId,scope.tripId,entity,record.id];
  return db.transaction('rw',db.records,db.mutations,async()=>{
    const existing = await db.records.get(key);
    if (existing && existing.record.version !== record.version) throw new Error('Local record version changed');
    const pending = await db.mutations.where('[accountId+tripId]').equals([scope.accountId,scope.tripId]).filter(m=>m.entity===entity && m.recordId===record.id).first();
    if (pending) throw new Error('Record already has a pending edit');
    const mutation: Mutation = {...scope,id:crypto.randomUUID(),entity,recordId:record.id,baseVersion:record.version,record,createdAt:new Date().toISOString()};
    await db.records.put({...scope,entity,recordId:record.id,record});
    await db.mutations.add(mutation);
    return mutation;
  });
}
export async function pendingEdits(scope: Scope, db: OfflineDatabase = offlineDb): Promise<Mutation[]> {
  return db.mutations.where('[accountId+tripId]').equals([scope.accountId,scope.tripId]).sortBy('createdAt');
}
export async function clearAccount(accountId: string, discardPending = false, db: OfflineDatabase = offlineDb): Promise<void> {
  await db.transaction('rw',db.records,db.mutations,async()=>{
    if (!discardPending && await db.mutations.where('accountId').equals(accountId).count()) throw new Error('Unsynced edits remain');
    await db.records.where('accountId').equals(accountId).delete();
    await db.mutations.where('accountId').equals(accountId).delete();
  });
}
