import {placeCategories,type PlaceWrite} from './types/places';
const str=(v:unknown,max:number):v is string=>typeof v==='string'&&v.length<=max;
function url(v:unknown):v is string{if(!str(v,2000))return false;if(!v)return true;try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password;}catch{return false;}}
const coord=(v:unknown,max:number):v is number=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=max;
export function parsePlace(value:unknown):PlaceWrite|null{
 if(!value||typeof value!=='object')return null;
 const v=value as Partial<PlaceWrite>;
 if(!str(v.name,150)||!v.name.trim()||!v.category||!placeCategories.includes(v.category)||!str(v.neighborhood,150)||!str(v.address,500)||!str(v.localAddress,500)||!((v.latitude===null&&v.longitude===null)||(coord(v.latitude,90)&&coord(v.longitude,180)))||!url(v.mapsUrl)||!url(v.websiteUrl)||!str(v.openingHours,1000)||!(v.priority==='normal'||v.priority==='must_visit')||!(v.status==='want'||v.status==='visited'||v.status==='skipped')||!str(v.notes,2000)||typeof v.baseVersion!=='number'||!Number.isSafeInteger(v.baseVersion)||v.baseVersion<0||v.baseVersion>=Number.MAX_SAFE_INTEGER||typeof v.deleted!=='boolean'||(v.deleted&&v.baseVersion===0))return null;
 if(!str(v.descriptionAttribution??'',2000)||!url(v.imageUrl??'')||!str(v.imageAttribution??'',2000))return null;
 return {descriptionAttribution:v.descriptionAttribution??'',imageUrl:v.imageUrl??'',imageAttribution:v.imageAttribution??'',name:v.name.trim(),category:v.category,neighborhood:v.neighborhood,address:v.address,localAddress:v.localAddress,latitude:v.latitude,longitude:v.longitude,mapsUrl:v.mapsUrl,websiteUrl:v.websiteUrl,openingHours:v.openingHours,priority:v.priority,status:v.status,notes:v.notes,baseVersion:v.baseVersion,deleted:v.deleted};
}
