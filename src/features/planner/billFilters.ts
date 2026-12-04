type Filterable={person:string;paid:number;cleared:number;autopay:number};
export function filterBills<T extends Filterable>(rows:T[],person:string,status:string,method='all'):T[]{
 return rows.filter(b=>(method==='all'||(method==='auto'?!!b.autopay:method==='manual'?!b.autopay:false))&&(person==='all'||(person==='none'?!b.person.trim():person==='person:'+b.person.trim()))&&(status==='all'||(status==='unpaid'?!b.paid:status==='pending'?!!b.paid&&!b.cleared:status==='cleared'?!!b.cleared:status==='auto'?!!b.autopay:status==='manual'?!b.autopay:false)));
}
export function personColor(person:string){
 const key=person.trim().toLowerCase();
 if(key==='saki')return {background:'#f5d9e8',color:'#923d68'};
 if(key==='mom')return {background:'#dcebf7',color:'#345d80'};
 if(key==='noah')return {background:'#dceee1',color:'#356749'};
 let hash=2166136261;for(const c of key)hash=Math.imul(hash^c.charCodeAt(0),16777619)>>>0;
 const hue=hash%360;
 return {background:`hsl(${hue}, 48%, 89%)`,color:`hsl(${hue}, 45%, 30%)`};
}

export type BillKind='expense'|'debt'|'installment'|'once';
export function billKind(b:{name:string;template_id?:string|null;installment_total?:number|null;category?:string|null}):BillKind {
 if(b.installment_total!=null)return 'installment';
 if(!b.template_id)return 'once';
 if(b.category==='expense'||b.category==='debt')return b.category;
 if(/\b(heloc|loc|loan)\b/i.test(b.name))return 'expense';
 return /\b(credit|card|capital one|citi|chase|barclay|bcca|nordstrom|macys|paypal|boa|wf cred)\b/i.test(b.name)?'debt':'expense';
}
