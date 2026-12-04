export type Account={id:string;name:string;balance_cents:number;included:number;updated_at:string};
export type Assignment={kind:string;target_id:string;account_id:string|null};
export type Flow={id:string;template_id?:string|null;name:string;person:string;due_date:string;kind:'bill'|'income';amount:number|null;pending:boolean};
export function assignedAccount(f:Flow,assignments:Assignment[]){
 const direct=assignments.find(a=>a.kind===f.kind&&a.target_id===f.id);
 return direct?direct.account_id:assignments.find(a=>a.kind===f.kind+'-template'&&a.target_id===f.template_id)?.account_id??null;
}
export function accountForecast(a:Account,flows:Flow[],assignments:Assignment[]){
 const pending=flows.filter(f=>f.pending&&assignedAccount(f,assignments)===a.id);
 return {projected:a.balance_cents+pending.reduce((s,f)=>s+(f.kind==='income'?1:-1)*(f.amount??0),0),unknown:pending.filter(f=>f.amount===null).length};
}
