import type {Database} from '../db/types';
import {scheduledOccurrences} from './monthlyOccurrence';
import {json} from '../http';
const validBalance=(v:unknown)=>v===null||typeof v==='number'&&Number.isSafeInteger(v)&&v>=0&&v<=100000000000;
export async function billRoutes(request:Request,db:Database,owner:string):Promise<Response>{
 const url=new URL(request.url),path=url.pathname;
 const q=(sql:string,...values:string[])=>db.prepare(sql).bind(...values);
 if(path==='/api/finance/bills'&&request.method==='GET'){
  const month=url.searchParams.get('month')??'';
  if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month))return json({error:'Invalid month'},400);
  return json((await q("SELECT id,template_id,name,due_date,amount_cents,person,autopay,paid,cleared,notes,installment_number,installment_total,(SELECT json_extract(schedule_json,'$.category') FROM bill_templates t WHERE t.id=bills.template_id AND t.owner_subject=bills.owner_subject) AS category,(SELECT json_extract(schedule_json,'$.balanceCents') FROM bill_templates t WHERE t.id=bills.template_id AND t.owner_subject=bills.owner_subject) AS balance_cents,(SELECT json_extract(schedule_json,'$.minimumCents') FROM bill_templates t WHERE t.id=bills.template_id AND t.owner_subject=bills.owner_subject) AS minimum_cents FROM bills WHERE owner_subject=? AND substr(due_date,1,7)=? ORDER BY due_date,name",owner,month).all()).results);
 }
 if(path==='/api/finance/bills/templates'&&request.method==='GET'){
  return json((await q('SELECT id,name,amount_cents,variable_amount,person,autopay,notes,schedule_json,installment_total,archived FROM bill_templates WHERE owner_subject=? ORDER BY archived,name',owner).all()).results);
 }
 if(request.headers.get('Origin')!==url.origin)return json({error:'Forbidden'},403);
 if(path==='/api/finance/bills/generate'&&request.method==='POST'){
  const {month}=await request.json() as {month?:string};
  if(typeof month!=='string'||!/^\d{4}-(0[1-9]|1[0-2])$/.test(month))return json({error:'Invalid month'},400);
  const templates=(await q("SELECT id,name,amount_cents,variable_amount,person,autopay,notes,schedule_json,installment_total FROM bill_templates WHERE owner_subject=? AND archived=0 AND recurrence='monthly'",owner).all<{id:string;name:string;amount_cents:number|null;variable_amount:number;person:string;autopay:number;notes:string;schedule_json:string;installment_total:number|null}>()).results;
  for(const t of templates){
   const schedule=JSON.parse(t.schedule_json);
   for(const occurrence of scheduledOccurrences(schedule,month,t.installment_total)){
   if(schedule.resumeMonth && month<schedule.resumeMonth)continue;
   const amount=occurrence.key.endsWith(':2')?schedule.secondAmountCents??t.amount_cents:t.amount_cents;
   await q("INSERT INTO bills(id,owner_subject,template_id,occurrence_key,due_date,name,amount_cents,person,autopay,notes,installment_number,installment_total) VALUES(?,?,?,?,?,?,CAST(NULLIF(?,'') AS INTEGER),?,?,?,CAST(NULLIF(?,'') AS REAL),CAST(NULLIF(?,'') AS INTEGER)) ON CONFLICT(owner_subject,template_id,occurrence_key) DO NOTHING",crypto.randomUUID(),owner,t.id,occurrence.key,occurrence.date,t.name,(t.variable_amount&&!schedule.useEstimate)||amount===null?'':String(amount),t.person,String(t.autopay),t.notes,occurrence.number===null?'':String(occurrence.number),t.installment_total===null?'':String(t.installment_total)).all();
   }
  }
  return json({ok:true});
 }
 const personId=/^\/api\/finance\/bills\/templates\/([a-zA-Z0-9-]+)\/person$/.exec(path)?.[1];
 if(personId&&request.method==='PUT'){
  const t=await request.json() as Record<string,unknown>;
  if(typeof t.person!=='string'||t.person.length>100||typeof t.apply_existing!=='boolean')return json({error:'Invalid person'},400);
  const found=(await q('SELECT id FROM bill_templates WHERE owner_subject=? AND id=?',owner,personId).all()).results[0];
  if(!found)return json({error:'Not found'},404);
  const update=q('UPDATE bill_templates SET person=? WHERE owner_subject=? AND id=?',t.person.trim(),owner,personId);
  if(t.apply_existing){if(!db.batch)return json({error:'Database batch unavailable'},503);await db.batch([update,q('UPDATE bills SET person=? WHERE owner_subject=? AND template_id=?',t.person.trim(),owner,personId)]);}else await update.all();
  return json({ok:true});
 }
 const templateId=/^\/api\/finance\/bills\/templates\/([a-zA-Z0-9-]+)$/.exec(path)?.[1];
 if(templateId&&request.method==='PUT'){
  const t=await request.json() as Record<string,unknown>;
  if(typeof t.name!=='string'||!t.name.trim()||t.name.length>200||typeof t.person!=='string'||t.person.length>100||typeof t.notes!=='string'||t.notes.length>10000||![t.autopay,t.variable_amount,t.archived].every(v=>v===0||v===1)||!(t.amount_cents===null||typeof t.amount_cents==='number'&&Number.isSafeInteger(t.amount_cents)&&t.amount_cents>=0&&t.amount_cents<=100000000000))return json({error:'Invalid template'},400);
  const current=(await q('SELECT schedule_json,archived FROM bill_templates WHERE owner_subject=? AND id=?',owner,templateId).all<{schedule_json:string;archived:number}>()).results[0];
  if(!current)return json({error:'Not found'},404);
  const schedule=JSON.parse(current.schedule_json);
  if(t.category!==undefined){if(t.category!==null&&t.category!=='expense'&&t.category!=='debt')return json({error:'Invalid category'},400);schedule.category=t.category;}
  if(t.balance_cents!==undefined){if(!validBalance(t.balance_cents))return json({error:'Invalid balance'},400);schedule.balanceCents=t.balance_cents;}
  if(t.minimum_cents!==undefined){if(!validBalance(t.minimum_cents))return json({error:'Invalid minimum'},400);schedule.minimumCents=t.minimum_cents;}
  if(t.day!==undefined){if(typeof t.day!=='number'||!Number.isInteger(t.day)||t.day<1||t.day>31||(schedule.secondDay!=null&&t.day>=schedule.secondDay))return json({error:'Invalid due day'},400);schedule.day=t.day;}
  const month=t.effective_month;
  if(month!==undefined&&(typeof month!=='string'||!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)))return json({error:'Invalid month'},400);
  if(current.archived===1&&t.archived===0&&typeof month==='string')schedule.resumeMonth=month;
  const update=q("UPDATE bill_templates SET name=?,amount_cents=CAST(NULLIF(?,'') AS INTEGER),person=?,autopay=?,notes=?,variable_amount=?,archived=?,schedule_json=? WHERE owner_subject=? AND id=? RETURNING id",t.name.trim(),t.amount_cents===null?'':String(t.amount_cents),t.person,String(t.autopay),t.notes,String(t.variable_amount),String(t.archived),JSON.stringify(schedule),owner,templateId);
  if(t.archived===1&&t.remove_pending===true&&typeof month==='string'){if(!db.batch)return json({error:'Database batch unavailable'},503);await db.batch([update,q('DELETE FROM bills WHERE owner_subject=? AND template_id=? AND due_date>=? AND paid=0 AND cleared=0',owner,templateId,month+'-01')]);}else await update.all();
  return json({ok:true});
 }
 const id=/^\/api\/finance\/bills\/([a-zA-Z0-9-]+)$/.exec(path)?.[1];
 if(id&&request.method==='DELETE'){
  const r=await q('DELETE FROM bills WHERE owner_subject=? AND id=? AND template_id IS NULL RETURNING id',owner,id).all();return r.results.length?json({ok:true}):json({error:'Recurring entries cannot be deleted yet'},409);
 }
 if(!(path==='/api/finance/bills'&&request.method==='POST')&&!(id&&request.method==='PUT'))return json({error:'Not found'},404);
 if(!request.headers.get('Content-Type')?.startsWith('application/json'))return json({error:'Expected JSON'},415);
 const b=await request.json() as Record<string,unknown>;
 const validDate=typeof b.due_date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(b.due_date)&&Number.isFinite(Date.parse(b.due_date))&&new Date(b.due_date).toISOString().slice(0,10)===b.due_date;
 if(typeof b.name!=='string'||!b.name.trim()||b.name.length>200||!validDate||!(b.amount_cents===null||(typeof b.amount_cents==='number'&&Number.isSafeInteger(b.amount_cents)&&b.amount_cents>=0&&b.amount_cents<=100000000000))||typeof b.person!=='string'||b.person.length>100||typeof b.notes!=='string'||b.notes.length>10000||![b.autopay,b.paid,b.cleared].every(v=>v===0||v===1))return json({error:'Invalid bill'},400);
 const values=[b.name.trim(),String(b.due_date),b.amount_cents===null?'':String(b.amount_cents),b.person,String(b.autopay),String(b.paid),String(b.cleared),b.notes];
 if(id&&b.update_card_details===true){
  if(b.category!=null&&b.category!=='expense'&&b.category!=='debt'||b.balance_cents!==undefined&&!validBalance(b.balance_cents)||b.minimum_cents!==undefined&&!validBalance(b.minimum_cents))return json({error:'Invalid card details'},400);
  const found=(await q('SELECT t.id,t.schedule_json FROM bill_templates t JOIN bills b ON b.template_id=t.id AND b.owner_subject=t.owner_subject WHERE b.owner_subject=? AND b.id=?',owner,id).all<{id:string;schedule_json:string}>()).results[0];
  if(found){if(!db.batch)return json({error:'Database batch unavailable'},503);const schedule=JSON.parse(found.schedule_json);if(b.category!==undefined)schedule.category=b.category;if(b.balance_cents!==undefined)schedule.balanceCents=b.balance_cents;if(b.minimum_cents!==undefined)schedule.minimumCents=b.minimum_cents;await db.batch([q('UPDATE bill_templates SET schedule_json=? WHERE owner_subject=? AND id=?',JSON.stringify(schedule),owner,found.id),q("UPDATE bills SET name=?,due_date=?,amount_cents=CAST(NULLIF(?,'') AS INTEGER),person=?,autopay=?,paid=?,cleared=?,notes=? WHERE owner_subject=? AND id=?",...values,owner,id)]);return json({id});}
 }
 if(id){const r=await q("UPDATE bills SET name=?,due_date=?,amount_cents=CAST(NULLIF(?,'') AS INTEGER),person=?,autopay=?,paid=?,cleared=?,notes=? WHERE owner_subject=? AND id=? RETURNING id",...values,owner,id).all();return r.results.length?json({id}):json({error:'Not found'},404);}
 const newId=crypto.randomUUID();
 if(b.recurring===true){
  const total=b.installment_total??null,start=b.installment_number??null;
  if(b.category!=null&&b.category!=='expense'&&b.category!=='debt'||b.balance_cents!==undefined&&!validBalance(b.balance_cents)||b.minimum_cents!==undefined&&!validBalance(b.minimum_cents))return json({error:'Invalid debt details'},400);
  const annual=b.annual===true,secondAmount=b.second_amount_cents??null;
  if(annual&&(b.second_day!=null||total!==null)||!(secondAmount===null||typeof secondAmount==='number'&&Number.isSafeInteger(secondAmount)&&secondAmount>=0&&secondAmount<=100000000000)||secondAmount!==null&&b.second_day==null)return json({error:'Invalid schedule'},400);
  const day=Number(String(b.due_date).slice(-2)),second=b.second_day??null,step=b.installment_step??1;
  if(!(second===null||typeof second==='number'&&Number.isInteger(second)&&second>day&&second<=31)||!(step===1||step===0.5)||second===null&&step!==1)return json({error:'Invalid payment schedule'},400);
  if(typeof b.variable_amount!=='boolean'||!(total===null&&start===null||typeof total==='number'&&Number.isInteger(total)&&total>0&&total<=1200&&typeof start==='number'&&Number.isInteger(start*2)&&start>=0.5&&start<=total))return json({error:'Invalid installment schedule'},400);
  if(!db.batch)return json({error:'Database batch unavailable'},503);
  const template=crypto.randomUUID(),date=String(b.due_date),month=date.slice(0,7);
  await db.batch([
   q("INSERT INTO bill_templates(id,owner_subject,name,amount_cents,variable_amount,person,autopay,notes,schedule_json,installment_total) VALUES(?,?,?,CAST(NULLIF(?,'') AS INTEGER),?,?,?,?,?,CAST(NULLIF(?,'') AS INTEGER))",template,owner,values[0],values[2],b.variable_amount?'1':'0',values[3],values[4],values[7],JSON.stringify({startMonth:month,day,startNumber:start,secondDay:second,step,annual,secondAmountCents:secondAmount,useEstimate:b.use_estimate===true,category:b.category??null,balanceCents:b.balance_cents??null,minimumCents:b.minimum_cents??null}),total===null?'':String(total)),
   q("INSERT INTO bills(name,due_date,amount_cents,person,autopay,paid,cleared,notes,owner_subject,id,template_id,occurrence_key,installment_number,installment_total) VALUES(?,?,CAST(NULLIF(?,'') AS INTEGER),?,?,?,?,?,?,?,?,?,CAST(NULLIF(?,'') AS REAL),CAST(NULLIF(?,'') AS INTEGER))",...values,owner,newId,template,second===null?month:month+':1',start===null?'':String(start),total===null?'':String(total))
  ]);
  return json({id:newId},201);
 }
 await q("INSERT INTO bills(name,due_date,amount_cents,person,autopay,paid,cleared,notes,owner_subject,id) VALUES(?,?,CAST(NULLIF(?,'') AS INTEGER),?,?,?,?,?,?,?)",...values,owner,newId).all();
 return json({id:newId},201);
}
