import type {Database} from '../db/types';
import {json} from '../http';
type Piece={id:string;name:string};
type Entry={id:string;day:string;status:string;name:string;pieces:string;outfit_id:string|null};
export async function closetWear(request:Request,db:Database,owner:string){
 const url=new URL(request.url),match=/^\/api\/closet\/wear(?:\/([a-zA-Z0-9-]+))?$/.exec(url.pathname);
 if(!match)return json({error:'Not found'},404);
 const id=match[1],q=(sql:string,...v:string[])=>db.prepare(sql).bind(...v);
 if(!id&&request.method==='GET'){const r=await q('SELECT id,day,status,name,pieces,outfit_id FROM closet_wear WHERE owner_email=? ORDER BY day DESC',owner).all<Entry>();const entries=r.results.map(e=>({...e,pieces:JSON.parse(e.pieces) as Piece[]}));const days=new Map<string,Set<string>>();for(const e of entries)if(e.status==='worn')for(const p of e.pieces){if(!days.has(p.id))days.set(p.id,new Set());days.get(p.id)!.add(e.day);}return json({entries,stats:Object.fromEntries([...days].map(([key,d])=>[key,{count:d.size,last:[...d].sort().pop()}]))});}
 if(request.headers.get('Origin')!==url.origin)return json({error:'Forbidden'},403);
 if(id&&request.method==='DELETE'){await q('DELETE FROM closet_wear WHERE owner_email=? AND id=?',owner,id).all();return json({ok:true});}
 if(!(id&&request.method==='PUT')&&!(!id&&request.method==='POST'))return json({error:'Method not allowed'},405);
 let raw:Record<string,unknown>;try{raw=await request.json();}catch{return json({error:'Invalid JSON'},400);}
 if(!raw||typeof raw.day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(raw.day)||!Number.isFinite(Date.parse(raw.day))||new Date(raw.day).toISOString().slice(0,10)!==raw.day||!['planned','worn'].includes(String(raw.status)))return json({error:'Invalid date or status'},400);
 const day=raw.day,status=String(raw.status);
 if(id){const r=await q('UPDATE closet_wear SET day=?,status=? WHERE owner_email=? AND id=? RETURNING id',day,status,owner,id).all();return r.results.length?json({ok:true}):json({error:'Not found'},404);}
 const owned=await q('SELECT id,name FROM closet_items WHERE owner_email=?',owner).all<Piece>();const byId=new Map(owned.results.map(p=>[p.id,p]));let name='',outfit='',pieces:Piece[]=[];
 if(typeof raw.outfitId==='string'&&raw.outfitId){const r=await q('SELECT id,name,details FROM closet_outfits WHERE owner_email=? AND id=?',owner,raw.outfitId).all<{id:string;name:string;details:string}>();const o=r.results[0];if(!o)return json({error:'Outfit not found'},404);name=o.name;outfit=o.id;pieces=(JSON.parse(o.details).pieces as Piece[]).map(p=>byId.get(p.id)).filter((p):p is Piece=>!!p);}
 else if(typeof raw.itemId==='string'){const p=byId.get(raw.itemId);if(p){name=p.name;pieces=[p];}}
 if(outfit&&!name.trim())name=pieces.map(p=>p.name).join(' + ');
 if(!pieces.length)return json({error:'Choose clothing'},400);
 const newId=crypto.randomUUID();await q('INSERT INTO closet_wear(id,owner_email,day,status,name,pieces,outfit_id) VALUES(?,?,?,?,?,?,NULLIF(?,\'\'))',newId,owner,day,status,name,JSON.stringify(pieces),outfit).all();return json({id:newId},201);
}
