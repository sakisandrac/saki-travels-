import {scheduledOccurrences} from './monthlyOccurrence';
export function incomeOccurrences(t:{start_month:string;day:number;second_day:number|null;interval_days?:number|null;anchor_date?:string|null},month:string){
 if(!t.interval_days)return scheduledOccurrences({startMonth:t.start_month,day:t.day,secondDay:t.second_day,startNumber:null},month,null);
 if(![7,14].includes(t.interval_days)||!t.anchor_date)return [];
 const anchor=Date.parse(t.anchor_date+'T00:00:00Z'),start=Date.parse(month+'-01T00:00:00Z'),end=Date.UTC(Number(month.slice(0,4)),Number(month.slice(5,7)),1),step=t.interval_days*86400000;
 if(!Number.isFinite(anchor)||month<t.start_month)return [];
 const first=anchor+Math.max(0,Math.ceil((start-anchor)/step))*step;
 const result:{date:string;key:string;number:null}[]=[];
 for(let d=first;d<end;d+=step){const date=new Date(d).toISOString().slice(0,10);result.push({date,key:date,number:null});}
 return result;
}
