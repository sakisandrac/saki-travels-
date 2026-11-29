import {offlineDb} from './database';
import {accountApi} from '../features/trips/accountApi';
import {parseExpense,type ExpenseWrite,type Expense} from '../../shared/expenses';
export type ExpenseDraft={subject:string;tripId:string;id:string;value:ExpenseWrite};
export function newExpenseDraft(subject:string,tripId:string,value:unknown):ExpenseDraft{
 const v=parseExpense(value);if(!v||v.baseVersion!==0||v.deleted)throw Error('Invalid new expense');
 return {subject,tripId,id:crypto.randomUUID(),value:v};
}
export async function syncExpenseDrafts(subject:string,tripId:string){
 if((await accountApi().initialize()).subject!==subject)throw Error('Account changed');
 const drafts=await offlineDb.expenseDrafts.where('[subject+tripId]').equals([subject,tripId]).toArray();
 const url='/api/trips/'+encodeURIComponent(tripId)+'/expenses',options={credentials:'same-origin',cache:'no-store',redirect:'error'} as const;
 for(const draft of drafts){
 if((await accountApi().initialize()).subject!==subject)throw Error('Account changed');
 const r=await fetch(url+'/'+encodeURIComponent(draft.id),{...options,method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify(draft.value)});
 if(!r.ok){
 if(r.status!==409)throw Error('Expense remains pending');
 const list=await fetch(url,options);if(!list.ok)throw Error('Expense remains pending');
 const data=await list.json() as {expenses:Expense[]};
 const existing=data.expenses.find(x=>x.id===draft.id);
 if(!existing||existing.version!==1||JSON.stringify(parseExpense({...existing,baseVersion:0,deleted:false}))!==JSON.stringify(draft.value))throw Error('Expense conflict; draft retained');
 }
 await offlineDb.expenseDrafts.delete([subject,tripId,draft.id]);
 }
}
