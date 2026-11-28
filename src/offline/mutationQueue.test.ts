import 'fake-indexeddb/auto';
import { beforeEach, afterEach, describe, it, expect } from 'vitest';
import { OfflineDatabase } from './database';
import { queueEdit, pendingEdits, clearAccount } from './mutationQueue';
let db: OfflineDatabase;
const scope = {accountId:'a',tripId:'t'};
const record = {id:'r',version:1,deletedAt:null};
beforeEach(()=>{db=new OfflineDatabase('test-'+crypto.randomUUID());});
afterEach(async()=>{await db.delete();});
describe('offline queue',()=>{
  it('stores record and mutation together',async()=>{
    const m=await queueEdit(scope,'trip',record,db);
    expect(await db.records.get(['a','t','trip','r'])).toMatchObject({record});
    expect(await pendingEdits(scope,db)).toEqual([m]);
  });
  it('isolates accounts and trips',async()=>{
    await queueEdit(scope,'trip',record,db);
    expect(await pendingEdits({...scope,accountId:'b'},db)).toEqual([]);
    expect(await pendingEdits({...scope,tripId:'other'},db)).toEqual([]);
  });
  it('rejects a second pending edit without overwriting',async()=>{
    await queueEdit(scope,'trip',record,db);
    await expect(queueEdit(scope,'trip',{...record,deletedAt:'now'},db)).rejects.toThrow();
    expect((await db.records.get(['a','t','trip','r']))?.record).toEqual(record);
  });
  it('protects pending edits from accidental logout cleanup',async()=>{
    await queueEdit(scope,'trip',record,db);
    await expect(clearAccount('a',false,db)).rejects.toThrow();
    expect(await pendingEdits(scope,db)).toHaveLength(1);
  });
  it('clears only the selected account after explicit discard',async()=>{
    await queueEdit(scope,'trip',record,db);
    await queueEdit({...scope,accountId:'b'},'trip',record,db);
    await clearAccount('a',true,db);
    expect(await pendingEdits(scope,db)).toEqual([]);
    expect(await db.records.get(['a','t','trip','r'])).toBeUndefined();
    expect(await pendingEdits({...scope,accountId:'b'},db)).toHaveLength(1);
  });
});
