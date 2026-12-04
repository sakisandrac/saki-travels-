export type InstallmentTemplate={id:string;name:string;person:string;amount_cents:number|null;variable_amount:number;archived:number;schedule_json:string;installment_total:number|null};
const index=(m:string)=>Number(m.slice(0,4))*12+Number(m.slice(5,7))-1;
const monthAt=(i:number)=>String(Math.floor(i/12)).padStart(4,'0')+'-'+String(i%12+1).padStart(2,'0');
export function installmentForecast(t:InstallmentTemplate,month:string){
 const total=t.installment_total;if(total===null||total<=0)return null;
 let s:{startMonth:string;startNumber:number|null;day:number;secondDay?:number|null;step?:number;secondAmountCents?:number};
 try{s=JSON.parse(t.schedule_json);}catch{return null;}
 if(!s||!/^\d{4}-(0[1-9]|1[0-2])$/.test(s.startMonth)||!Number.isInteger(s.day)||s.day<1||s.day>31)return null;
 const start=s.startNumber??1,step=s.step??1,frequency=s.secondDay==null?1:2;
 if(!Number.isFinite(start)||start<0.5||start>total||!(step===1||step===0.5))return null;
 const count=Math.floor((total-start)/step)+1;
 const elapsed=Math.min(count,Math.max(0,(index(month)-index(s.startMonth)+1)*frequency));
 const remaining=count-elapsed,progress=elapsed?start+(elapsed-1)*step:Math.max(0,start-step);
 const finalIndex=count-1,endMonth=monthAt(index(s.startMonth)+Math.floor(finalIndex/frequency));
 const day=finalIndex%frequency===1?s.secondDay!:s.day;
 const lastDay=new Date(Date.UTC(Number(endMonth.slice(0,4)),Number(endMonth.slice(5,7)),0)).getUTCDate();
 const second=s.secondAmountCents??t.amount_cents;const remainingSecond=frequency===2?Math.floor(count/2)-Math.floor(elapsed/2):0;
 return {progress,total,remaining,endDate:endMonth+'-'+String(Math.min(day,lastDay)).padStart(2,'0'),monthly:t.variable_amount||t.amount_cents===null?null:t.amount_cents+(frequency===2?(second??0):0),remainingAmount:t.variable_amount||t.amount_cents===null?null:t.amount_cents*(remaining-remainingSecond)+(second??0)*remainingSecond,frequency};
}
