import {validDate} from './tripValidation';
export const bookingKinds=['flight','hotel','transport','reservation'] as const;
export type BookingKind=typeof bookingKinds[number];
export type BookingFields={mapsUrl?:string;destinationId?:string;arrivalDestinationId?:string;kind:BookingKind;title:string;startDate:string;startTime:string;startZone:string;endDate:string;endTime:string;endZone:string;provider:string;reference:string;origin:string;destination:string;address:string;details:string;notes:string};
export type Booking=BookingFields&{id:string;version:number};
export type BookingWrite=BookingFields&{baseVersion:number;deleted:boolean};
export function validMapsUrl(value:string){try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&(['maps.google.com','maps.app.goo.gl'].includes(u.hostname)||(['www.google.com','google.com'].includes(u.hostname)&&u.pathname.startsWith('/maps'))||(u.hostname==='goo.gl'&&u.pathname.startsWith('/maps/')));}catch{return false;}}
export function parseBooking(raw:unknown):BookingWrite|null{
 if(!raw||typeof raw!=='object')return null;
 const v=raw as BookingWrite;
 if(!bookingKinds.includes(v.kind)||!Number.isSafeInteger(v.baseVersion)||v.baseVersion<0||v.baseVersion>=Number.MAX_SAFE_INTEGER||typeof v.deleted!=='boolean'||(v.deleted&&!v.baseVersion))return null;
 const limits={title:150,startDate:10,startTime:5,startZone:100,endDate:10,endTime:5,endZone:100,provider:150,reference:150,origin:300,destination:300,address:500,details:2000,notes:2000} as const;
 for(const k of Object.keys(limits) as (keyof typeof limits)[])if(typeof v[k]!=='string'||v[k].length>limits[k])return null;
 const time=(s:string)=>!s||/^([01]\d|2[0-3]):[0-5]\d$/.test(s);
 const zone=(s:string)=>{try{if(!s)return false;new Intl.DateTimeFormat('en',{timeZone:s});return true;}catch{return false;}};
 if(!v.title.trim()||!validDate(v.startDate)||!zone(v.startZone)||!time(v.startTime)||!time(v.endTime)||(v.endDate?(!validDate(v.endDate)||!zone(v.endZone)):!!(v.endTime||v.endZone)))return null;
 if(v.endDate&&v.startZone===v.endZone&&(v.endDate<v.startDate||(v.endDate===v.startDate&&v.startTime&&v.endTime&&v.endTime<v.startTime)))return null;
 if(v.mapsUrl!==undefined&&(typeof v.mapsUrl!=='string'||v.mapsUrl.length>2000||(v.mapsUrl.trim()&&!validMapsUrl(v.mapsUrl.trim()))))return null;
 const fields=Object.fromEntries(Object.keys(limits).map(k=>[k,v[k as keyof typeof limits]])) as Pick<BookingFields,keyof typeof limits>;
 for(const id of [v.destinationId,v.arrivalDestinationId])if(id!==undefined&&(typeof id!=='string'||(id!==''&&!/^[a-zA-Z0-9_-]{1,128}$/.test(id))))return null;
 return {...fields,...(v.mapsUrl!==undefined?{mapsUrl:v.mapsUrl.trim()}:{}),...(v.destinationId!==undefined?{destinationId:v.destinationId}:{}),...(v.arrivalDestinationId!==undefined?{arrivalDestinationId:v.arrivalDestinationId}:{}),title:v.title.trim(),kind:v.kind,baseVersion:v.baseVersion,deleted:v.deleted};
}
