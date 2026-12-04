export function monthlyOccurrence(schedule:{startMonth:string;day:number;startNumber:number|null},month:string,total:number|null){
 const index=(m:string)=>Number(m.slice(0,4))*12+Number(m.slice(5,7))-1;
 const offset=index(month)-index(schedule.startMonth);
 if(!Number.isInteger(offset)||offset<0||!Number.isInteger(schedule.day)||schedule.day<1||schedule.day>31)return null;
 const number=total===null?null:(schedule.startNumber??1)+offset;
 if(number!==null&&total!==null&&number>total)return null;
 const last=new Date(Date.UTC(Number(month.slice(0,4)),Number(month.slice(5,7)),0)).getUTCDate();
 return {date:month+'-'+String(Math.min(last,schedule.day)).padStart(2,'0'),number};
}
