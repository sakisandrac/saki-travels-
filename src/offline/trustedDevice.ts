import {offlineDb,type OfflineDatabase} from './database';
export const trustKey='saki-offline-device';
export const trustDuration=30*24*60*60*1000;
export function trustedSubject(raw:string|null,now=Date.now()):string{
 try{const v=JSON.parse(raw??'null');return typeof v?.subject==='string'&&v.subject&&Number.isFinite(v.expires)&&v.expires>now&&v.expires<=now+trustDuration?v.subject:'';}catch{return '';}
}
export function readTrust(){try{return trustedSubject(localStorage.getItem(trustKey));}catch{return '';}}
export function trustDevice(subject:string){if(!subject)throw Error('Sign in first');localStorage.setItem(trustKey,JSON.stringify({subject,expires:Date.now()+trustDuration}));}
export function forgetTrust(){localStorage.removeItem(trustKey);}
export async function clearDeviceAccount(subject:string,db:OfflineDatabase=offlineDb){
 await db.transaction('rw',db.downloads,db.records,db.mutations,db.files,db.expenseDrafts,async()=>{
 if(await db.expenseDrafts.where('subject').equals(subject).count()||await db.mutations.where('accountId').equals(subject).count())throw Error('Unsynced edits remain. Reconnect and sync before clearing.');
 await db.files.where('subject').equals(subject).delete();
 await db.downloads.where('subject').equals(subject).delete();
 await db.records.where('accountId').equals(subject).delete();
 });
}
