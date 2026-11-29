import type {DestinationRecord} from '../../../shared/types/core';
import type {Booking} from '../../../shared/bookings';
import type {Itinerary} from '../../../shared/types/itinerary';
export function zonedDateTime(now:Date,zone:string){
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now);
 const get=(k:string)=>parts.find(p=>p.type===k)?.value??'';
 return {date:get('year')+'-'+get('month')+'-'+get('day'),time:get('hour')+':'+get('minute')};
}
export function currentDestination(destinations:DestinationRecord[],now:Date){
 return [...destinations].sort((a,b)=>b.arrivalDate.localeCompare(a.arrivalDate)||b.sortOrder-a.sortOrder).find(d=>{const {date}=zonedDateTime(now,d.timezone);return date>=d.arrivalDate&&date<=d.departureDate;});
}
export function todaysActivities(itinerary:Itinerary,date:string){
 const day=itinerary.days.find(d=>d.date===date);
 return day?itinerary.activities.filter(a=>a.dayId===day.id&&a.status!=='skipped').sort((a,b)=>(a.startTime??'99:99').localeCompare(b.startTime??'99:99')||a.sortOrder-b.sortOrder):[];
}
export function upcomingBookings(bookings:Booking[],now:Date){
 return bookings.filter(b=>{const local=zonedDateTime(now,b.startZone);return b.startDate>local.date||b.startDate===local.date&&(!b.startTime||b.startTime>=local.time);}).sort((a,b)=>(a.startDate+a.startTime).localeCompare(b.startDate+b.startTime));
}
