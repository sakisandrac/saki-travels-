export type DayNote={title:string;notes:string};
const prefix='day-notes:v1:';
export function dayNotes(day?:{title:string;notes:string}):DayNote[]{
 if(!day)return [];
 if(day.notes.startsWith(prefix)){try{const v=JSON.parse(day.notes.slice(prefix.length));if(Array.isArray(v)&&v.every(n=>n&&typeof n.title==='string'&&typeof n.notes==='string'))return v;}catch{/* preserve legacy text */}}
 return day.title.trim()||day.notes.trim()?[{title:day.title,notes:day.notes}]:[];
}
export function encodeDayNotes(notes:DayNote[]){return notes.length?prefix+JSON.stringify(notes):'';}
