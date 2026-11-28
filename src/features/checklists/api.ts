import type {StoredItem} from './types';
import type {Scope} from '../../../shared/types/sync';
import {parseChecklistWrite,type ChecklistWrite} from '../../../shared/checklistValidation';
export class ChecklistApiError extends Error {
 constructor(public status:number){super('Checklist request failed ('+status+')');}
}
export function checklistApi(fetcher:typeof fetch=fetch){
 async function json(path:string,init?:RequestInit):Promise<unknown>{
  const response=await fetcher(path,{...init,credentials:'same-origin',cache:'no-store',redirect:'error'});
  if(!response.ok)throw new ChecklistApiError(response.status);
  return response.json();
 }
 async function verify(scope:Scope){
  const identity=await json('/api/me') as {subject?:string};
  if(identity?.subject!==scope.accountId)throw new Error('Account changed');
 }
 const path=(scope:Scope)=>'/api/trips/'+encodeURIComponent(scope.tripId)+'/checklists';
 return {
  async list(scope:Scope):Promise<StoredItem[]>{
   await verify(scope);
   const result=await json(path(scope)) as {items?:unknown[]};
   if(!Array.isArray(result?.items))throw new Error('Invalid checklist response');
   return result.items.map(value=>{
    const i=value as StoredItem;
    const parsed=parseChecklistWrite({item:i,baseVersion:i?.version,deleted:false});
    if(!parsed||i.version<1||i.deletedAt!==null)throw new Error('Invalid checklist record');
    return {...parsed.item,version:i.version,deletedAt:null};
   });
  },
  async write(scope:Scope,write:ChecklistWrite,mutationId:string):Promise<number>{
   await verify(scope);
   const result=await json(path(scope),{method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':mutationId},body:JSON.stringify(write)}) as {version?:number};
   if(result?.version!==write.baseVersion+1)throw new Error('Invalid write response');
   return result.version;
  }
 };
}
