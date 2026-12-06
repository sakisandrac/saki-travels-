import {closetWear} from './closetWear';
import {closetOutfits} from './closetOutfits';
import type {Database} from '../db/types';
import {json} from '../http';
export interface ClosetBucket {put(key:string,value:ArrayBuffer,httpMetadata?:{httpMetadata:{contentType:string}}):Promise<unknown>;get(key:string):Promise<{body:ReadableStream;httpMetadata?:{contentType?:string}}|null>;delete(key:string):Promise<void>}
const fields=['name','category','subcategory','brand','size','primary_color','notes','material','pattern','storage_location','colors','seasons','occasions','aesthetics','person'] as const;
export async function closetRoutes(request:Request,db:Database,owner:string,bucket?:ClosetBucket):Promise<Response>{
 const url=new URL(request.url);
 if(url.pathname.startsWith('/api/closet/wear'))return closetWear(request,db,owner);
 if(url.pathname.startsWith('/api/closet/outfits'))return closetOutfits(request,db,owner,undefined,bucket);
 const photo=/^\/api\/closet\/items\/([a-zA-Z0-9-]+)\/photo$/.exec(url.pathname);
 if(photo){
 if(!bucket)return json({error:'Image storage unavailable'},503);
 const id=photo[1],found=await db.prepare('SELECT id FROM closet_items WHERE owner_email=? AND id=?').bind(owner,id).all();
 if(!found.results.length)return json({error:'Not found'},404);
 const key='closet/'+id;
 if(request.method==='GET'){const obj=await bucket.get(key);return obj?new Response(obj.body,{headers:{'Content-Type':obj.httpMetadata?.contentType||'application/octet-stream','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}}):json({error:'Not found'},404);}
 if(request.headers.get('Origin')!==url.origin)return json({error:'Forbidden'},403);
 if(request.method==='DELETE'){await bucket.delete(key);return json({ok:true});}
 if(request.method!=='PUT')return json({error:'Method not allowed'},405);
 const type=request.headers.get('Content-Type')||'';
 if(!['image/png','image/jpeg','image/webp'].includes(type))return json({error:'Unsupported image'},415);
 const reader=request.body?.getReader();if(!reader)return json({error:'Missing image'},400);
 const chunks:Uint8Array[]=[];let length=0;while(true){const {done,value}=await reader.read();if(done)break;length+=value.length;if(length>8*1024*1024){await reader.cancel();return json({error:'Image too large'},413);}chunks.push(value);}
 const bytes=new Uint8Array(length);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
 if(!length)return json({error:'Missing image'},400);
 await bucket.put(key,bytes.buffer,{httpMetadata:{contentType:type}});return json({ok:true});
 }
 const match=/^\/api\/closet\/items(?:\/([a-zA-Z0-9-]+))?$/.exec(url.pathname);
 if(!match)return json({error:'Not found'},404);
 const id=match[1],q=(sql:string,...v:string[])=>db.prepare(sql).bind(...v);
 if(!id&&request.method==='GET'){
 const p=url.searchParams,where=['owner_email=?'],args=[owner];
 if(['Saki','Noah'].includes(p.get('person')||'')){where.push('person=?');args.push(p.get('person')!);}
 if(p.get('category')&&p.get('category')!=='all'){where.push('category=?');args.push(p.get('category')!);}
 if(p.get('favorites')==='1')where.push('favorite=1');
 for(const [key,cols] of [['query',['name','brand','primary_color','subcategory']],['filter',['primary_color','colors','seasons','occasions','aesthetics']]] as const){const value=p.get(key)?.trim();if(value){where.push("instr(lower("+cols.map(c=>"coalesce("+c+",'')").join("||' '||")+"),lower(?))>0");args.push(value);}}
 const facetKeys=['colors','seasons','occasions','aesthetics'] as const;
 if(p.get('facets')==='1'){
 const rows=await q("SELECT primary_color,colors,seasons,occasions,aesthetics FROM closet_items WHERE owner_email=?",owner).all<Record<string,string>>();
 const facets:Record<string,string[]>={};for(const k of facetKeys){const values=new Map<string,string>();for(const row of rows.results){let list:string[]=[];try{list=JSON.parse(row[k]||'[]');}catch{}if(!Array.isArray(list))list=[];if(k==='colors'&&row.primary_color)list.push(row.primary_color);for(const v of list){if(typeof v==='string'&&v.trim())values.set(v.trim().toLowerCase(),v.trim());}}facets[k]=[...values.values()].sort();}return json({facets});
 }
 for(const k of facetKeys){let selected:unknown;try{selected=JSON.parse(p.get(k)||'[]');}catch{continue;}if(!Array.isArray(selected))continue;const values=selected.filter((v):v is string=>typeof v==='string'&&!!v.trim()).slice(0,30);if(!values.length)continue;const terms=values.map(v=>{if(k==='colors'){args.push(v,v);return "(lower(trim(coalesce(primary_color,'')))=lower(?) OR EXISTS (SELECT 1 FROM json_each(CASE WHEN json_valid(colors) THEN colors ELSE '[]' END) WHERE lower(trim(value))=lower(?)))";}args.push(v);return "EXISTS (SELECT 1 FROM json_each(CASE WHEN json_valid("+k+") THEN "+k+" ELSE '[]' END) WHERE lower(trim(value))=lower(?))";});where.push('('+terms.join(' OR ')+')');}
 const clause=where.join(' AND '),order=p.get('sort')==='name'?'name COLLATE NOCASE,id':'updated_at DESC,id';
 const sql='SELECT id,favorite,'+fields.join(',')+' FROM closet_items WHERE '+clause+' ORDER BY '+order;
 if(!p.has('limit'))return json({items:(await q(sql,...args).all()).results});
 const limit=Math.min(100,Math.max(1,Math.floor(Number(p.get('limit'))||30))),offset=Math.max(0,Math.floor(Number(p.get('offset'))||0));
 const count=await q('SELECT COUNT(*) AS total FROM closet_items WHERE '+clause,...args).all<{total:number}>();
 const rows=await q(sql+' LIMIT ? OFFSET ?',...args,String(limit),String(offset)).all();
 return json({items:rows.results,total:count.results[0]?.total||0});
 }
 if(request.headers.get('Origin')!==url.origin)return json({error:'Forbidden'},403);
 if(id&&request.method==='DELETE'){const existing=await q('SELECT id FROM closet_items WHERE owner_email=? AND id=?',owner,id).all();if(existing.results.length&&bucket)await bucket.delete('closet/'+id);const r=await q('DELETE FROM closet_items WHERE owner_email=? AND id=? RETURNING id',owner,id).all();return r.results.length?json({ok:true}):json({error:'Not found'},404);}
 if(!(!id&&request.method==='POST')&&!(id&&request.method==='PUT'))return json({error:'Method not allowed'},405);
 let raw:unknown;try{raw=await request.json();}catch{return json({error:'Invalid JSON'},400);}
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return json({error:'Invalid item'},400);
 const obj=raw as Record<string,unknown>,lists=['colors','seasons','occasions','aesthetics'],values=fields.map(k=>k==='person'?(obj.person==='Noah'?'Noah':'Saki'):lists.includes(k)?JSON.stringify(typeof obj[k]==='string'?(obj[k] as string).split(',').map(v=>v.trim()).filter(Boolean):[]):typeof obj[k]==='string'?(obj[k] as string).trim():'');const favorite=obj.favorite===1?'1':'0';
 if(!values[0]||!values[1]||values.some((v,i)=>v.length>(i===6||i>=10?4000:200)))return json({error:'Invalid item details'},400);
 if(id){const r=await q('UPDATE closet_items SET '+fields.map(k=>k+'=?').join(',')+',favorite=?,updated_at=CURRENT_TIMESTAMP WHERE owner_email=? AND id=? RETURNING id',...values,favorite,owner,id).all();return r.results.length?json({ok:true}):json({error:'Not found'},404);}
 const newId=crypto.randomUUID();await q('INSERT INTO closet_items(id,owner_email,favorite,'+fields.join(',')+') VALUES(?,?,?,'+fields.map(()=>'?').join(',')+')',newId,owner,favorite,...values).all();return json({id:newId},201);
}
