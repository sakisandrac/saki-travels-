import {validDate} from '../../../shared/tripValidation';
export function itineraryDates(start:string,end:string):string[]{
 if(!validDate(start)||!validDate(end)||end<start)return [];
 const result:string[]=[];const date=new Date(start+'T00:00:00Z');
 while(date.toISOString().slice(0,10)<=end&&result.length<366){result.push(date.toISOString().slice(0,10));date.setUTCDate(date.getUTCDate()+1);}
 return result;
}
