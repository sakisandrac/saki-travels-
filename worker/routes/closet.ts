import type {Database} from '../db/types';
import {json} from '../http';
const fields=['name','category','subcategory','brand','size','primary_color','notes'] as const;
export async function closetRoutes(request:Request,db:Database,owner:string):Promise<Response>{
 const url=new URL(request.url),match=/^\/api\/closet\/items(?:\/([a-zA-Z0-9-]+))?$/.exec(url.pathname);
 if(!match)return json({error:'Not found'},404);
 const id=match[1],q=(sql:string,...v:string[])=>db.prepare(sql).bind(...v);
 if(!id&&request.method==='GET')return json({items:(await q('SELECT id,'+fields.join(',')+' FROM closet_items WHERE owner_email=? ORDER BY updated_at DESC',owner).all()).results});
 if(request.headers.get('Origin')!==url.origin)return json({error:'Forbidden'},403);
 if(id&&request.method==='DELETE'){const r=await q('DELETE FROM closet_items WHERE owner_email=? AND id=? RETURNING id',owner,id).all();return r.results.length?json({ok:true}):json({error:'Not found'},404);}
 if(!(!id&&request.method==='POST')&&!(id&&request.method==='PUT'))return json({error:'Method not allowed'},405);
 let raw:unknown;try{raw=await request.json();}catch{return json({error:'Invalid JSON'},400);}
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return json({error:'Invalid item'},400);
 const obj=raw as Record<string,unknown>,values=fields.map(k=>typeof obj[k]==='string'?(obj[k] as string).trim():'');
 if(!values[0]||!values[1]||values.some((v,i)=>v.length>(i===6?4000:200)))return json({error:'Invalid item details'},400);
 if(id){const r=await q('UPDATE closet_items SET '+fields.map(k=>k+'=?').join(',')+',updated_at=CURRENT_TIMESTAMP WHERE owner_email=? AND id=? RETURNING id',...values,owner,id).all();return r.results.length?json({ok:true}):json({error:'Not found'},404);}
 const newId=crypto.randomUUID();await q('INSERT INTO closet_items(id,owner_email,'+fields.join(',')+') VALUES(?,?,'+fields.map(()=>'?').join(',')+')',newId,owner,...values).all();return json({id:newId},201);
}
