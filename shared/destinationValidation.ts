import {validateDates} from './tripValidation';
export type DestinationWrite={city:string;country:string;timezone:string;currency:string;arrivalDate:string;departureDate:string;notes:string;baseVersion:number};
export function parseDestination(value:unknown):DestinationWrite|null{
 if(!value||typeof value!=='object')return null;
 const v=value as Partial<DestinationWrite>;
 if(typeof v.city!=='string'||!v.city.trim()||v.city.length>100||typeof v.country!=='string'||!v.country.trim()||v.country.length>100||typeof v.timezone!=='string'||v.timezone.length>100||typeof v.currency!=='string'||!/^[A-Z]{3}$/.test(v.currency)||typeof v.arrivalDate!=='string'||typeof v.departureDate!=='string'||validateDates(v.arrivalDate,v.departureDate)||typeof v.notes!=='string'||v.notes.length>2000||typeof v.baseVersion!=='number'||!Number.isSafeInteger(v.baseVersion)||v.baseVersion<0||v.baseVersion>=Number.MAX_SAFE_INTEGER)return null;
 try{new Intl.DateTimeFormat('en',{timeZone:v.timezone});}catch{return null;}
 return {city:v.city.trim(),country:v.country.trim(),timezone:v.timezone,currency:v.currency,arrivalDate:v.arrivalDate,departureDate:v.departureDate,notes:v.notes,baseVersion:v.baseVersion};
}
