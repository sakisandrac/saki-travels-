import type {Database} from '../db/types';
import {json} from '../http';
import {parseExpense} from '../../shared/expenses';
const membership=" FROM trips t JOIN trip_members m ON m.trip_id=t.id JOIN users u ON u.id=m.user_id WHERE t.id=? AND u.access_subject=? AND t.deleted_at IS NULL";
export async function expenseRoutes(request:Request,db:Database|undefined,subject:string):Promise<Response|null>{
 const match=/^\/api\/trips\/([a-zA-Z0-9_-]{1,128})\/expenses(?:\/([a-zA-Z0-9_-]{1,128}))?$/.exec(new URL(request.url).pathname);if(!match)return null;
 const [,trip,id]=match;if((id&&request.method!=='PUT')||(!id&&request.method!=='GET'))return json({error:'Method not allowed'},405);if(!db)return json({error:'Database unavailable'},503);
 const scope=[trip,subject],member=(await db.prepare('SELECT u.id,m.role'+membership).bind(...scope).all<{id:string;role:string}>()).results[0];if(!member)return json({error:'Not found'},404);
 if(!id){const rows=(await db.prepare('SELECT id,payload,version FROM expenses WHERE trip_id=? AND deleted_at IS NULL AND EXISTS (SELECT 1'+membership+') ORDER BY expense_date DESC,id').bind(trip,...scope).all<{id:string;payload:string;version:number}>()).results;return json({expenses:rows.map(r=>({...JSON.parse(r.payload),id:r.id,version:r.version}))});}
 if(!['admin','editor'].includes(member.role))return json({error:'Forbidden'},403);
 if(request.headers.get('content-type')?.split(';')[0].trim()!=='application/json')return json({error:'Expected JSON'},415);
 const v=parseExpense(await request.json().catch(()=>null));if(!v)return json({error:'Invalid expense'},400);
 const {baseVersion,deleted,...fields}=v,d=v.destinationId??'',now=new Date().toISOString(),guard='EXISTS (SELECT 1'+membership+" AND m.role IN ('admin','editor')) AND (?='' OR EXISTS (SELECT 1 FROM destinations WHERE id=? AND trip_id=? AND deleted_at IS NULL))",args=[...scope,d,d,trip];
 const values=[d,v.date,v.currency,String(v.amountMinor),JSON.stringify(fields)];
 const stmt=baseVersion===0?db.prepare("INSERT INTO expenses(trip_id,id,destination_id,expense_date,currency,amount_minor,payload,created_by,updated_by,updated_at) SELECT ?,?,NULLIF(?,''),?,?,CAST(? AS INTEGER),?,?,?,? WHERE "+guard+" ON CONFLICT DO NOTHING RETURNING version").bind(trip,id,...values,member.id,member.id,now,...args):db.prepare("UPDATE expenses SET destination_id=NULLIF(?,''),expense_date=?,currency=?,amount_minor=CAST(? AS INTEGER),payload=?,updated_by=?,updated_at=?,deleted_at=CASE WHEN ?='1' THEN ? ELSE NULL END,version=version+1 WHERE trip_id=? AND id=? AND version=CAST(? AS INTEGER) AND deleted_at IS NULL AND "+guard+" RETURNING version").bind(...values,member.id,now,deleted?'1':'0',now,trip,id,String(baseVersion),...args);
 const row=(await stmt.all<{version:number}>()).results[0];return row?json({id,version:row.version},baseVersion===0?201:200):json({error:'Expense changed or destination unavailable. Refresh.'},409);
}
