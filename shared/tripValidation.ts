export function validDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value+'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0,10)===value;
}
export function validateDates(start: string,end: string): string | null {
  if (!validDate(start)||!validDate(end)) return 'Choose valid dates.';
  return end<start ? 'End date must be on or after start date.' : null;
}

export type NewTrip={name:string;startDate:string;endDate:string};
export function parseNewTrip(value:unknown):NewTrip|null{
 if(!value||typeof value!=='object')return null;
 const v=value as Partial<NewTrip>;
 if(typeof v.name!=='string'||!v.name.trim()||v.name.length>100||typeof v.startDate!=='string'||typeof v.endDate!=='string'||validateDates(v.startDate,v.endDate))return null;
 return {name:v.name.trim(),startDate:v.startDate,endDate:v.endDate};
}
