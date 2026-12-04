type Filterable={person:string;paid:number;cleared:number;autopay:number};
export function filterBills<T extends Filterable>(rows:T[],person:string,status:string,method='all'):T[]{
 return rows.filter(b=>(method==='all'||(method==='auto'?!!b.autopay:method==='manual'?!b.autopay:false))&&(person==='all'||(person==='none'?!b.person.trim():person==='person:'+b.person.trim()))&&(status==='all'||(status==='unpaid'?!b.paid:status==='pending'?!!b.paid&&!b.cleared:status==='cleared'?!!b.cleared:status==='auto'?!!b.autopay:status==='manual'?!b.autopay:false)));
}
export function personColor(person:string){
 const palette=[['#f6dce9','#71354f'],['#e1eddf','#35563a'],['#e4e0f5','#4e427c'],['#fae7d5','#754b28'],['#dcebf5','#34566d']];
 let hash=0;for(const c of person.trim().toLowerCase())hash=(hash*31+c.charCodeAt(0))>>>0;
 const [background,color]=palette[hash%palette.length];return {background,color};
}
