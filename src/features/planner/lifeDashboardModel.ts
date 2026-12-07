import type {MemberTrip} from '../trips/accountApi';
export type SummaryBill={id:string;name:string;due_date:string;amount_cents:number|null;person:string;paid:number};
export function upcomingBills(bills:SummaryBill[],today:string,end:string){
 return bills.filter(b=>!b.paid&&b.due_date>=today&&b.due_date<=end).sort((a,b)=>a.due_date.localeCompare(b.due_date)||a.name.localeCompare(b.name));
}
export function pickAdventure(trips:MemberTrip[],today:string){
 return trips.filter(t=>t.endDate>=today).sort((a,b)=>Number(b.startDate<=today)-Number(a.startDate<=today)||a.startDate.localeCompare(b.startDate)||a.id.localeCompare(b.id))[0];
}
