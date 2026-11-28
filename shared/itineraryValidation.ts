import {validDate} from './tripValidation';
import type {Activity,ItineraryDay} from './types/itinerary';
export type DayWrite=Omit<ItineraryDay,'id'|'destinationId'|'version'>&{baseVersion:number};
export type ActivityWrite=Omit<Activity,'id'|'destinationId'|'version'>&{baseVersion:number;deleted:boolean};
const version=(v:unknown):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0&&v<Number.MAX_SAFE_INTEGER;
const str=(v:unknown,max:number):v is string=>typeof v==='string'&&v.length<=max;
const time=(v:unknown):v is string|null=>v===null||typeof v==='string'&&/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(v);
export function parseDay(value:unknown):DayWrite|null{
 if(!value||typeof value!=='object')return null;
 const v=value as Partial<DayWrite>;
 if(!version(v.baseVersion)||typeof v.date!=='string'||!validDate(v.date)||!str(v.title,150)||!str(v.notes,2000))return null;
 return {baseVersion:v.baseVersion,date:v.date,title:v.title.trim(),notes:v.notes};
}
export function parseActivity(value:unknown):ActivityWrite|null{
 if(!value||typeof value!=='object')return null;
 const v=value as Partial<ActivityWrite>;
 if(!version(v.baseVersion)||typeof v.deleted!=='boolean'||(v.deleted&&v.baseVersion===0)||!str(v.title,150)||!v.title.trim()||!(v.dayId===null||typeof v.dayId==='string'&&/^[a-zA-Z0-9_-]{1,128}$/.test(v.dayId))||!(v.placeId==null||typeof v.placeId==='string'&&/^[a-zA-Z0-9_-]{1,128}$/.test(v.placeId))||!time(v.startTime)||!time(v.endTime)||(v.endTime!==null&&(v.startTime===null||v.endTime<v.startTime))||!str(v.address,500)||!(v.estimatedCostMinor===null||typeof v.estimatedCostMinor==='number'&&Number.isSafeInteger(v.estimatedCostMinor)&&v.estimatedCostMinor>=0)||typeof v.currency!=='string'||!/^[A-Z]{3}$/.test(v.currency)||!(v.status==='planned'||v.status==='completed'||v.status==='skipped')||typeof v.sortOrder!=='number'||!Number.isSafeInteger(v.sortOrder)||v.sortOrder<0||!str(v.notes,2000))return null;
 return {baseVersion:v.baseVersion,deleted:v.deleted,title:v.title.trim(),dayId:v.dayId,placeId:v.placeId??null,startTime:v.startTime,endTime:v.endTime,address:v.address,estimatedCostMinor:v.estimatedCostMinor,currency:v.currency,status:v.status,sortOrder:v.sortOrder,notes:v.notes};
}
