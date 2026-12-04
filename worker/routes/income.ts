import type {Database} from '../db/types';
import {json} from '../http';
import {incomeOccurrences} from './incomeOccurrences';
const monthValid=(v:unknown):v is string=>typeof v==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(v);
const amountValid=(v:unknown)=>v===null||typeof v==='number'&&Number.isSafeInteger(v)&&v>=0&&v<=100000000000;
export async function incomeRoutes(request:Request,db:Database,owner:string):Promise<Response>{
 const url=new URL(request.url),path=url.pathname,q=(sql:string,...v:string[])=>db.prepare(sql).bind(...v);
 if(path==='/api/finance/income'&&request.method==='GET'){
 const month=url.searchParams.get('month');if(!monthValid(month))return json({error:'Invalid month'},400);
 return json((await q('SELECT id,template_id,due_date,name,person,expected_cents,actual_cents,received,notes FROM income_entries WHERE owner_subject=? AND substr(due_date,1,7)=? ORDER BY due_date,name',owner,month).all()).results);
 }
 if(path==='/api/finance/income/templates'&&request.method==='GET')return json((await q('SELECT id,name,person,expected_cents,notes,start_month,day,second_day,interval_days,anchor_date,archived FROM income_templates WHERE owner_subject=? ORDER BY archived,name',owner).all()).results);
 if(request.headers.get('Origin')!==url.origin)return json({error:'Forbidden'},403);
 if(path==='/api/finance/income/generate'&&request.method==='POST'){
 const {month}=await request.json() as {month?:string};if(!monthValid(month))return json({error:'Invalid month'},400);
 const ts=(await q('SELECT id,name,person,expected_cents,notes,start_month,day,second_day,interval_days,anchor_date FROM income_templates WHERE owner_subject=? AND archived=0',owner).all<{id:string;name:string;person:string;expected_cents:number|null;notes:string;start_month:string;day:number;second_day:number|null;interval_days:number|null;anchor_date:string|null}>()).results;
 for(const t of ts)for(const o of incomeOccurrences(t,month))await q("INSERT INTO income_entries(id,owner_subject,template_id,occurrence_key,due_date,name,person,expected_cents,notes) VALUES(?,?,?,?,?,?,?,CAST(NULLIF(?,'') AS INTEGER),?) ON CONFLICT(owner_subject,template_id,occurrence_key) DO NOTHING",crypto.randomUUID(),owner,t.id,o.key,o.date,t.name,t.person,t.expected_cents===null?'':String(t.expected_cents),t.notes).all();
 return json({ok:true});
 }
 const tid=/^\/api\/finance\/income\/templates\/([a-zA-Z0-9-]+)$/.exec(path)?.[1];
 if(tid&&request.method==='PUT'){
 const t=await request.json() as Record<string,unknown>;
 if(![0,1].includes(t.archived as number))return json({error:'Invalid status'},400);
 const result=await q('UPDATE income_templates SET archived=? WHERE id=? AND owner_subject=? RETURNING id',String(t.archived),tid,owner).all();return result.results.length?json({ok:true}):json({error:'Not found'},404);
 }
 const id=/^\/api\/finance\/income\/([a-zA-Z0-9-]+)$/.exec(path)?.[1];
 if(id&&request.method==='DELETE'){const result=await q('DELETE FROM income_entries WHERE id=? AND owner_subject=? AND template_id IS NULL RETURNING id',id,owner).all();return result.results.length?json({ok:true}):json({error:'Recurring entries cannot be deleted'},409);}
 if(!(path==='/api/finance/income'&&request.method==='POST')&&!(id&&request.method==='PUT'))return json({error:'Not found'},404);
 const b=await request.json() as Record<string,unknown>;
 if(typeof b.name!=='string'||!b.name.trim()||b.name.length>200||typeof b.person!=='string'||b.person.length>100||typeof b.notes!=='string'||b.notes.length>10000||typeof b.due_date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(b.due_date)||!Number.isFinite(Date.parse(b.due_date))||new Date(b.due_date).toISOString().slice(0,10)!==b.due_date||!amountValid(b.expected_cents)||!amountValid(b.actual_cents)||![0,1].includes(b.received as number)||b.received===1&&b.actual_cents===null)return json({error:'Invalid income entry'},400);
 const v=[b.name.trim(),b.person,b.due_date,b.expected_cents===null?'':String(b.expected_cents),b.actual_cents===null?'':String(b.actual_cents),String(b.received),b.notes];
 if(id){const result=await q("UPDATE income_entries SET name=?,person=?,due_date=?,expected_cents=CAST(NULLIF(?,'') AS INTEGER),actual_cents=CAST(NULLIF(?,'') AS INTEGER),received=?,notes=? WHERE id=? AND owner_subject=? RETURNING id",...v,id,owner).all();return result.results.length?json({id}):json({error:'Not found'},404);}
 const newId=crypto.randomUUID();
 if(b.recurring===true){
 const day=Number(b.due_date.slice(-2)),interval=b.interval_days??null,second=b.second_day??null,month=b.due_date.slice(0,7),template=crypto.randomUUID();
 if(!(interval===null||interval===7||interval===14)||interval!==null&&second!==null)return json({error:'Invalid recurrence'},400);
 if(!(second===null||typeof second==='number'&&Number.isInteger(second)&&second>day&&second<=31))return json({error:'Invalid second day'},400);
 if(!db.batch)return json({error:'Database batch unavailable'},503);
 await db.batch([q("INSERT INTO income_templates(id,owner_subject,name,person,expected_cents,notes,start_month,day,second_day,interval_days,anchor_date) VALUES(?,?,?,?,CAST(NULLIF(?,'') AS INTEGER),?,?,?,CAST(NULLIF(?,'') AS INTEGER),CAST(NULLIF(?,'') AS INTEGER),NULLIF(?,''))",template,owner,v[0],v[1],v[3],v[6],month,String(day),second===null?'':String(second),interval===null?'':String(interval),interval===null?'':b.due_date),q("INSERT INTO income_entries(name,person,due_date,expected_cents,actual_cents,received,notes,id,owner_subject,template_id,occurrence_key) VALUES(?,?,?,CAST(NULLIF(?,'') AS INTEGER),CAST(NULLIF(?,'') AS INTEGER),?,?,?,?,?,?)",...v,newId,owner,template,interval!==null?b.due_date:second===null?month:month+':1')]);
 }else await q("INSERT INTO income_entries(name,person,due_date,expected_cents,actual_cents,received,notes,id,owner_subject) VALUES(?,?,?,CAST(NULLIF(?,'') AS INTEGER),CAST(NULLIF(?,'') AS INTEGER),?,?,?,?)",...v,newId,owner).all();
 return json({id:newId},201);
}
