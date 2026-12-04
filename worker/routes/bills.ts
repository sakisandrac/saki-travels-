import type {Database} from '../db/types';
import {json} from '../http';
export async function billRoutes(request:Request,db:Database,owner:string):Promise<Response>{
 const url=new URL(request.url),path=url.pathname;
 const q=(sql:string,...values:string[])=>db.prepare(sql).bind(...values);
 if(path==='/api/finance/bills'&&request.method==='GET'){
  const month=url.searchParams.get('month')??'';
  if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month))return json({error:'Invalid month'},400);
  return json((await q('SELECT id,name,due_date,amount_cents,person,autopay,paid,cleared,notes,installment_number,installment_total FROM bills WHERE owner_subject=? AND substr(due_date,1,7)=? ORDER BY due_date,name',owner,month).all()).results);
 }
 if(request.headers.get('Origin')!==url.origin)return json({error:'Forbidden'},403);
 const id=/^\/api\/finance\/bills\/([a-zA-Z0-9-]+)$/.exec(path)?.[1];
 if(id&&request.method==='DELETE'){
  await q('DELETE FROM bills WHERE owner_subject=? AND id=? AND template_id IS NULL',owner,id).all();return json({ok:true});
 }
 if(!(path==='/api/finance/bills'&&request.method==='POST')&&!(id&&request.method==='PUT'))return json({error:'Not found'},404);
 if(!request.headers.get('Content-Type')?.startsWith('application/json'))return json({error:'Expected JSON'},415);
 const b=await request.json() as Record<string,unknown>;
 const validDate=typeof b.due_date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(b.due_date)&&Number.isFinite(Date.parse(b.due_date))&&new Date(b.due_date).toISOString().slice(0,10)===b.due_date;
 if(typeof b.name!=='string'||!b.name.trim()||b.name.length>200||!validDate||!(b.amount_cents===null||(typeof b.amount_cents==='number'&&Number.isSafeInteger(b.amount_cents)&&b.amount_cents>=0&&b.amount_cents<=100000000000))||typeof b.person!=='string'||b.person.length>100||typeof b.notes!=='string'||b.notes.length>10000||![b.autopay,b.paid,b.cleared].every(v=>v===0||v===1))return json({error:'Invalid bill'},400);
 const values=[b.name.trim(),String(b.due_date),b.amount_cents===null?'':String(b.amount_cents),b.person,String(b.autopay),String(b.paid),String(b.cleared),b.notes];
 if(id){const r=await q("UPDATE bills SET name=?,due_date=?,amount_cents=CAST(NULLIF(?,'') AS INTEGER),person=?,autopay=?,paid=?,cleared=?,notes=? WHERE owner_subject=? AND id=? RETURNING id",...values,owner,id).all();return r.results.length?json({id}):json({error:'Not found'},404);}
 const newId=crypto.randomUUID();
 await q("INSERT INTO bills(name,due_date,amount_cents,person,autopay,paid,cleared,notes,owner_subject,id) VALUES(?,?,CAST(NULLIF(?,'') AS INTEGER),?,?,?,?,?,?,?)",...values,owner,newId).all();
 return json({id:newId},201);
}
