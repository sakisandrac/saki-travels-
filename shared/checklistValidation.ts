import {owners,type Item} from './types/checklists';
export type ChecklistWrite={baseVersion:number;item:Item;deleted:boolean};
export function parseChecklistWrite(value:unknown):ChecklistWrite|null{
 if(!value||typeof value!=='object')return null;
 const v=value as Record<string,unknown>,i=v.item as Partial<Item>|undefined;
 if(!i||typeof i!=='object'||typeof v.baseVersion!=='number'||!Number.isSafeInteger(v.baseVersion)||v.baseVersion<0||v.baseVersion>=Number.MAX_SAFE_INTEGER||typeof v.deleted!=='boolean')return null;
 if(typeof i.id!=='string'||!/^[a-zA-Z0-9_-]{1,128}$/.test(i.id)||typeof i.name!=='string'||!i.name.trim()||i.name.length>150||typeof i.category!=='string'||!i.category.trim()||i.category.length>80)return null;
 if(!owners.includes(i.owner as Item['owner'])||(typeof i.location!=='string'||!i.location.trim()||i.location.length>80||i.location==='All bags')||!['packing','tasks'].includes(i.kind as string)||typeof i.quantity!=='number'||!Number.isInteger(i.quantity)||i.quantity<1||i.quantity>999||typeof i.notes!=='string'||i.notes.length>2000||typeof i.done!=='boolean')return null;
 if(v.deleted&&v.baseVersion===0)return null;
 return {baseVersion:v.baseVersion,deleted:v.deleted,item:{id:i.id,name:i.name.trim(),category:i.category.trim(),owner:i.owner!,location:i.location!,kind:i.kind!,quantity:i.quantity,notes:i.notes,done:i.done}};
}
