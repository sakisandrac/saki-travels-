type Schedule={startMonth:string;day:number;startNumber:number|null;secondDay?:number|null;step?:number;annual?:boolean;secondAmountCents?:number;useEstimate?:boolean};
export function scheduledOccurrences(schedule:Schedule,month:string,total:number|null){
 const index=(m:string)=>Number(m.slice(0,4))*12+Number(m.slice(5,7))-1;
 const offset=index(month)-index(schedule.startMonth);
 if(!Number.isInteger(offset)||offset<0||!Number.isInteger(schedule.day)||schedule.day<1||schedule.day>31)return [];
 if(schedule.annual&&offset%12!==0)return [];
 const days=schedule.secondDay==null?[schedule.day]:[schedule.day,schedule.secondDay];
 const last=new Date(Date.UTC(Number(month.slice(0,4)),Number(month.slice(5,7)),0)).getUTCDate();
 return days.flatMap((day,i)=>{
  const number=total===null?null:(schedule.startNumber??1)+((schedule.annual?offset/12:offset)*days.length+i)*(schedule.step??1);
  if(number!==null&&total!==null&&number>total)return [];
  return [{date:month+'-'+String(Math.min(last,day)).padStart(2,'0'),number,key:days.length===1?month:month+':'+(i+1)}];
 });
}
export function monthlyOccurrence(schedule:Schedule,month:string,total:number|null){
 const first=scheduledOccurrences(schedule,month,total)[0];
 return first?{date:first.date,number:first.number}:null;
}
