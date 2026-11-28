import 'fake-indexeddb/auto';
import {beforeEach,afterEach,describe,it,expect,vi} from 'vitest';
import {OfflineDatabase} from '../../offline/database';
import {refreshChecklist,cachedChecklist,queueChecklist,flushChecklist} from './sync';
import {ChecklistApiError} from './api';
import {pendingEdits} from '../../offline/mutationQueue';
import type {StoredItem} from './types';
const scope={accountId:'a',tripId:'t'};
const item:StoredItem={id:'i',name:'Passport',category:'Essentials',owner:'Me',quantity:1,location:'Purse',notes:'',done:false,kind:'packing',version:1,deletedAt:null};
let db:OfflineDatabase;
beforeEach(()=>{db=new OfflineDatabase(crypto.randomUUID());});
afterEach(async()=>{await db.delete();});
describe('checklist sync',()=>{
 it('caches a snapshot by account and trip',async()=>{await refreshChecklist(scope,{list:async()=>[item],write:async()=>2},db);expect(await cachedChecklist(scope,db)).toEqual([item]);expect(await cachedChecklist({...scope,accountId:'b'},db)).toEqual([]);});
 it('preserves queued edits on refresh',async()=>{await queueChecklist(scope,{...item,done:true},db);await refreshChecklist(scope,{list:async()=>[item],write:async()=>2},db);expect((await cachedChecklist(scope,db))[0].done).toBe(true);});
 it('acknowledges successful writes',async()=>{await queueChecklist(scope,item,db);const write=vi.fn(async()=>2);expect(await flushChecklist(scope,{list:async()=>[],write},db)).toBe('saved');expect(await pendingEdits(scope,db)).toEqual([]);expect((await cachedChecklist(scope,db))[0].version).toBe(2);});
 it('retains conflicts',async()=>{await queueChecklist(scope,item,db);expect(await flushChecklist(scope,{list:async()=>[],write:async()=>{throw new ChecklistApiError(409);}},db)).toBe('conflict');expect(await pendingEdits(scope,db)).toHaveLength(1);});
 it('retains failed requests',async()=>{await queueChecklist(scope,item,db);expect(await flushChecklist(scope,{list:async()=>[],write:async()=>{throw new Error('offline');}},db)).toBe('pending');expect(await pendingEdits(scope,db)).toHaveLength(1);});
});
