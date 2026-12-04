import type {Database} from '../db/types';
import {json} from '../http';
export async function financeAccountRoutes(request:Request,db:Database,owner:string):Promise<Response>{
 const url=new URL(request.url),path=url.pathname,q=(sql:string,...v:string[])=>db.prepare(sql).bind(...v);
 if(path==='/api/finance/accounts'&&request.method==='GET'){
 const accounts=(await q('SELECT id,name,balance_cents,included,updated_at FROM finance_accounts WHERE owner_subject=? ORDER BY name',owner).all()).results;
 const assignments=(await q('SELECT kind,target_id,account_id FROM finance_account_assignments WHERE owner_subject=?',owner).all()).results;
 return json({accounts,assignments});
 }
 if(request.headers.get('Origin')!==url.origin)return json({error:'Forbidden'},403);
 if(path==='/api/finance/accounts/assign'&&request.method==='PUT'){
 const b=await request.json() as Record<string,unknown>;
 const tables:Record<string,string>={'bill':'bills','income':'income_entries','bill-template':'bill_templates','income-template':'income_templates'};
 if(typeof b.kind!=='string'||!Object.hasOwn(tables,b.kind)||typeof b.target_id!=='string'||!(b.account_id===null||typeof b.account_id==='string'))return json({error:'Invalid assignment'},400);
 if(!(await q('SELECT id FROM '+tables[b.kind]+' WHERE owner_subject=? AND id=?',owner,b.target_id).all()).results.length)return json({error:'Not found'},404);
 if(b.account_id!==null&&!(await q('SELECT id FROM finance_accounts WHERE owner_subject=? AND id=?',owner,b.account_id).all()).results.length)return json({error:'Account not found'},404);
 await q("INSERT INTO finance_account_assignments(owner_subject,kind,target_id,account_id) VALUES(?,?,?,NULLIF(?,'')) ON CONFLICT(owner_subject,kind,target_id) DO UPDATE SET account_id=excluded.account_id",owner,b.kind,b.target_id,b.account_id??'').all();
 return json({ok:true});
 }
 const id=/^\/api\/finance\/accounts\/([a-zA-Z0-9-]+)$/.exec(path)?.[1];
 if(!(path==='/api/finance/accounts'&&request.method==='POST')&&!(id&&request.method==='PUT'))return json({error:'Not found'},404);
 const b=await request.json() as Record<string,unknown>;
 if(typeof b.name!=='string'||!b.name.trim()||b.name.length>100||typeof b.balance_cents!=='number'||!Number.isSafeInteger(b.balance_cents)||Math.abs(b.balance_cents)>100000000000||!(b.included===0||b.included===1))return json({error:'Invalid account'},400);
 if(id){const result=await q('UPDATE finance_accounts SET name=?,balance_cents=?,included=?,updated_at=CURRENT_TIMESTAMP WHERE owner_subject=? AND id=? RETURNING id',b.name.trim(),String(b.balance_cents),String(b.included),owner,id).all();return result.results.length?json({ok:true}):json({error:'Not found'},404);}
 await q('INSERT INTO finance_accounts(id,owner_subject,name,balance_cents,included) VALUES(?,?,?,?,?)',crypto.randomUUID(),owner,b.name.trim(),String(b.balance_cents),String(b.included)).all();return json({ok:true},201);
}
