import type {Database} from '../db/types';
import {json} from '../http';
export async function financeExport(request:Request,db:Database,owner:string){
 if(request.method!=='GET')return json({error:'Method not allowed'},405);
 const tables=['bills','income_entries','bill_templates','income_templates','finance_accounts','finance_account_assignments'] as const;
 const entries=await Promise.all(tables.map(async table=>[table,(await db.prepare('SELECT * FROM '+table+' WHERE owner_subject=?').bind(owner).all<Record<string,unknown>>()).results.map(({owner_subject,...row})=>row)]));
 return json(Object.fromEntries(entries));
}
