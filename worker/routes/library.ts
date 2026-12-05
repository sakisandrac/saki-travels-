import {searchMetadata} from './libraryMetadata';
import type {Database} from '../db/types';
import {json} from '../http';
import {validateBook} from '../../src/features/library/bookModel';
const fields=['title','author','format','status','description','cover_url','isbn','series','volume','favorite','rating','review','progress_json','personal_json'] as const;
export async function libraryRoutes(request:Request,db:Database,owner:string):Promise<Response>{
 const url=new URL(request.url),path=url.pathname,q=(sql:string,...v:string[])=>db.prepare(sql).bind(...v);
 if(path==='/api/library/search')return searchMetadata(request);
 const collection=path==='/api/library/books',id=/^\/api\/library\/books\/([a-zA-Z0-9-]+)$/.exec(path)?.[1];
 if(!collection&&!id)return json({error:'Not found'},404);
 if(collection&&request.method==='GET')return json({books:(await q('SELECT id,'+fields.join(',')+' FROM library_books WHERE owner_subject=? ORDER BY updated_at DESC',owner).all()).results});
 if(request.headers.get('Origin')!==url.origin)return json({error:'Forbidden'},403);
 if(id&&request.method==='DELETE'){const result=await q('DELETE FROM library_books WHERE owner_subject=? AND id=? RETURNING id',owner,id).all();return result.results.length?json({ok:true}):json({error:'Not found'},404);}
 if(!(collection&&request.method==='POST')&&!(id&&request.method==='PUT'))return json({error:'Method not allowed'},405);
 let raw:unknown;try{raw=await request.json();}catch{return json({error:'Invalid JSON'},400);}
 const b=validateBook(raw);if(!b)return json({error:'Invalid book details'},400);
 const values=fields.map(k=>(b as Record<string,string>)[k]);
 const placeholders=fields.map(k=>['title','status','favorite'].includes(k)?'?':"NULLIF(?, '')");
 if(id){const result=await q('UPDATE library_books SET '+fields.map((k,i)=>k+'='+placeholders[i]).join(',')+',updated_at=CURRENT_TIMESTAMP WHERE owner_subject=? AND id=? RETURNING id',...values,owner,id).all();return result.results.length?json({ok:true}):json({error:'Not found'},404);}
 const newId=crypto.randomUUID();await q('INSERT INTO library_books(id,owner_subject,'+fields.join(',')+') VALUES(?,?,'+placeholders.join(',')+')',newId,owner,...values).all();return json({id:newId},201);
}
