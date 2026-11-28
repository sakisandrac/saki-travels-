import type {Item,StoredItem} from './types';
export function checklistChanges(previous:StoredItem[],next:Item[],now=new Date().toISOString()):StoredItem[]{
 const old=new Map(previous.map(i=>[i.id,i]));
 const changes:StoredItem[]=[];
 for(const item of next){
  const before=old.get(item.id);old.delete(item.id);
  const normalized={...item,version:before?.version??0,deletedAt:null};
  if(!before||Object.keys(normalized).some(key=>normalized[key as keyof StoredItem]!==before[key as keyof StoredItem]))changes.push(normalized);
 }
 for(const item of old.values())changes.push({...item,deletedAt:now});
 return changes;
}
