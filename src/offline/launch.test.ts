import 'fake-indexeddb/auto';
import {describe,it,expect} from 'vitest';
import {OfflineDatabase} from './database';
import {clearDeviceAccount} from './trustedDevice';
import {newExpenseDraft} from './expenseDrafts';
const value={title:'Lunch',date:'2026-12-29',destinationId:null,currency:'JPY',amountMinor:1200,category:'food',paidBy:'Me',notes:'',baseVersion:0,deleted:false};
describe('offline launch safeguards',()=>{
 it('keeps other account files when clearing local data',async()=>{const db=new OfflineDatabase('launch-files');try{for(const subject of ['a','b'])await db.files.put({subject,tripId:'t',id:'f',name:'ticket.pdf',blob:new Blob(['test'])});await clearDeviceAccount('a',db);expect(await db.files.get(['a','t','f'])).toBeUndefined();expect(await db.files.get(['b','t','f'])).toBeDefined();}finally{await db.delete();}});
 it('refuses cleanup when an expense is pending',async()=>{const db=new OfflineDatabase('launch-drafts');try{await db.expenseDrafts.add({subject:'a',tripId:'t',id:'e',value:newExpenseDraft('a','t',value).value});await expect(clearDeviceAccount('a',db)).rejects.toThrow('Unsynced');expect(await db.expenseDrafts.count()).toBe(1);}finally{await db.delete();}});
 it('rejects offline updates to existing expenses',()=>expect(()=>newExpenseDraft('a','t',{...value,baseVersion:1})).toThrow());
});
