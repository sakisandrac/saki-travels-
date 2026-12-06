import type {Database} from '../db/types';
import type {ClosetBucket} from './closet';
import {json} from '../http';
import {readLook,wornId,validDay,type WearRow} from './closetCalendar';
export async function closetOutfits(request:Request,db:Database,owner:string,trip?:string,bucket?:ClosetBucket){
 const url=new URL(request.url);
 const photo=/^\/api\/closet\/outfits\/([a-zA-Z0-9-]+)\/photos\/([a-zA-Z0-9-]+)$/.exec(url.pathname);
 if(photo){
 if(!bucket)return json({error:'Image storage unavailable'},503);
 const table=trip?'closet_trip_outfits':'closet_outfits',scope=trip?'owner_email=? AND trip_id=?':'owner_email=?',args=trip?[owner,trip]:[owner];
 const rows=await db.prepare('SELECT id FROM '+table+' WHERE '+scope+' AND id=?').bind(...args,photo[1]).all();
 if(!rows.results.length)return json({error:'Not found'},404);
 const key='outfit-photos/'+photo[1]+'/'+photo[2];
 if(request.method==='GET'){const obj=await bucket.get(key);return obj?new Response(obj.body,{headers:{'Content-Type':obj.httpMetadata?.contentType||'image/jpeg','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}}):json({error:'Not found'},404);}
 if(request.headers.get('Origin')!==url.origin)return json({error:'Forbidden'},403);
 if(request.method==='DELETE'){await bucket.delete(key);return json({ok:true});}
 if(request.method!=='PUT')return json({error:'Method not allowed'},405);
 const type=request.headers.get('Content-Type')||'';if(!['image/jpeg','image/png','image/webp'].includes(type))return json({error:'Unsupported image'},415);
 const reader=request.body?.getReader();if(!reader)return json({error:'Missing image'},400);
 const chunks:Uint8Array[]=[];let length=0;while(true){const {done,value}=await reader.read();if(done)break;length+=value.length;if(length>8*1024*1024){await reader.cancel();return json({error:'Image too large'},413);}chunks.push(value);}
 if(!length)return json({error:'Missing image'},400);const bytes=new Uint8Array(length);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
 await bucket.put(key,bytes.buffer,{httpMetadata:{contentType:type}});return json({ok:true});
 }
 const match=/^\/api\/closet\/outfits(?:\/([a-zA-Z0-9-]+))?$/.exec(url.pathname);
 if(!match)return json({error:'Not found'},404);
 const table=trip?'closet_trip_outfits':'closet_outfits',scope=trip?'owner_email=? AND trip_id=?':'owner_email=?',args=trip?[owner,trip]:[owner];
 const id=match[1],q=(sql:string,...v:string[])=>db.prepare(sql).bind(...v);
 if(!id&&request.method==='GET'){const rows=await q('SELECT id,name,details FROM '+table+' WHERE '+scope+' ORDER BY updated_at DESC',...args).all<{id:string;name:string;details:string}>();const worn=trip?new Set((await q("SELECT id,day,status FROM closet_wear WHERE owner_email=? AND status='worn' AND id LIKE 'tripwear-%'",owner).all<Pick<WearRow,'id'|'day'|'status'>>()).results.filter(w=>validDay(w.day)).map(w=>w.id)):new Set<string>();return json({outfits:rows.results.map(r=>{const d=readLook(r.details);return {...d,id:r.id,name:r.name,person:d.person==='Noah'?'Noah':'Saki',...(trip?{calendarStatus:validDay(d.date)&&worn.has(wornId(r.id,d.date))?'worn':'planned'}:{})};})});}
 if(request.headers.get('Origin')!==url.origin)return json({error:'Forbidden'},403);
 if(id&&request.method==='DELETE'){await q('DELETE FROM '+table+' WHERE '+scope+' AND id=?',...args,id).all();return json({ok:true});}
 if(!(id&&request.method==='PUT')&&!(!id&&request.method==='POST'))return json({error:'Method not allowed'},405);
 let raw:Record<string,unknown>;try{raw=await request.json();}catch{return json({error:'Invalid JSON'},400);}
 if(!raw||(raw.name!=null&&(typeof raw.name!=='string'||raw.name.length>200))||!Array.isArray(raw.pieces)||!raw.pieces.length||raw.pieces.length>40)return json({error:'Invalid outfit'},400);
 const owned=await q('SELECT id FROM closet_items WHERE owner_email=?',owner).all<{id:string}>(),ids=new Set(owned.results.map(r=>r.id)),seen=new Set<string>();
 const pieces=[];for(const p of raw.pieces){if(!p||typeof p.id!=='string'||!ids.has(p.id)||seen.has(p.id))return json({error:'Invalid clothing piece'},400);seen.add(p.id);const clamp=(v:unknown,min:number,max:number,fallback:number)=>typeof v==='number'&&Number.isFinite(v)?Math.max(min,Math.min(max,v)):fallback;pieces.push({id:p.id,x:clamp(p.x,0,100,50),y:clamp(p.y,0,100,50),scale:clamp(p.scale,0.3,2,1),rotation:clamp(p.rotation,-180,180,0)});}
 if(trip&&raw.date&& (typeof raw.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(raw.date)||!Number.isFinite(Date.parse(raw.date))||new Date(raw.date).toISOString().slice(0,10)!==raw.date))return json({error:'Invalid outfit date'},400);
 const photos=Array.isArray(raw.photos)?[...new Set(raw.photos.filter((v):v is string=>typeof v==='string'&&/^[a-zA-Z0-9-]{1,80}$/.test(v)))].slice(0,12):[];
 const previous=trip&&id?(await q('SELECT details FROM closet_trip_outfits WHERE '+scope+' AND id=?',...args,id).all<{details:string}>()).results[0]:undefined;
 const sourceOutfitId=previous?readLook(previous.details).sourceOutfitId:undefined;
 const details=JSON.stringify({sourceOutfitId,photos,coverPhoto:typeof raw.coverPhoto==='string'&&photos.includes(raw.coverPhoto)?raw.coverPhoto:'',person:raw.person==='Noah'?'Noah':'Saki',destinationId:trip&&typeof raw.destinationId==='string'?raw.destinationId.slice(0,200):'',date:trip&&typeof raw.date==='string'?raw.date:'',pieces,visual:raw.visual===true,favorite:raw.favorite===true,kind:raw.kind==='set'?'set':'outfit',...Object.fromEntries(['seasons','occasions','aesthetics','notes'].map(k=>[k,typeof raw[k]==='string'?(raw[k] as string).slice(0,4000):'']))});
 if(id){const result=await q('UPDATE '+table+' SET name=?,details=?,updated_at=CURRENT_TIMESTAMP WHERE '+scope+' AND id=? RETURNING id',(typeof raw.name==='string'?raw.name.trim():''),details,...args,id).all();return result.results.length?json({ok:true}):json({error:'Not found'},404);}
 const newId=crypto.randomUUID();await q('INSERT INTO '+table+'(id,owner_email,'+(trip?'trip_id,':'')+'name,details) VALUES('+ (trip?'?,?,?,?,?':'?,?,?,?') +')',newId,...args,(typeof raw.name==='string'?raw.name.trim():''),details).all();return json({id:newId},201);
}
