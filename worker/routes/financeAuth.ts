import type {Database} from '../db/types';
import {json} from '../http';
const hex=(b:ArrayBuffer|Uint8Array)=>Array.from(new Uint8Array(b instanceof Uint8Array?b.buffer as ArrayBuffer:b),v=>v.toString(16).padStart(2,'0')).join('');
const random=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
const encoder=new TextEncoder();
async function digest(value:string){return hex(await crypto.subtle.digest('SHA-256',encoder.encode(value)));}
async function hashPin(pin:string,salt:string){
 const key=await crypto.subtle.importKey('raw',encoder.encode(pin),'PBKDF2',false,['deriveBits']);
 return hex(await crypto.subtle.deriveBits({name:'PBKDF2',salt:encoder.encode(salt),iterations:100000,hash:'SHA-256'},key,256));
}
function equal(a:string,b:string){let diff=a.length^b.length;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^(b.charCodeAt(i)||0);return diff===0;}
type Auth={salt:string;pin_hash:string;failed_attempts:number;locked_until:number};
export async function financeAuthRoutes(request:Request,db:Database,subject:string):Promise<Response>{
 const path=new URL(request.url).pathname;
 const q=(sql:string,...values:string[])=>db.prepare(sql).bind(...values);
 const now=Date.now();
 const auth=(await q('SELECT salt,pin_hash,failed_attempts,locked_until FROM finance_auth WHERE owner_subject=?',subject).all<Auth>()).results[0];
 if(path==='/api/finance/status'&&request.method==='GET')return json({configured:!!auth});
 if(request.method!=='POST')return json({error:'Not found'},404);
 if(request.headers.get('Origin')!==new URL(request.url).origin)return json({error:'Forbidden'},403);
 if(path==='/api/finance/lock'){
  const token=request.headers.get('X-Finance-Session');
  if(token)await q('DELETE FROM finance_sessions WHERE owner_subject=? AND token_hash=?',subject,await digest(token)).all();
  return json({locked:true});
 }
 if(path!=='/api/finance/setup'&&path!=='/api/finance/unlock')return json({error:'Not found'},404);
 if(!request.headers.get('Content-Type')?.startsWith('application/json'))return json({error:'Expected JSON'},415);
 const body=await request.json() as {pin?:unknown};
 if(typeof body.pin!=='string'||!/^\d{6}$/.test(body.pin))return json({error:'Enter six digits'},400);
 if(path.endsWith('/setup')){
  if(auth)return json({error:'PIN already configured'},409);
  const salt=random(),hash=await hashPin(body.pin,salt);
  const inserted=await q('INSERT INTO finance_auth(owner_subject,salt,pin_hash) VALUES(?,?,?) ON CONFLICT DO NOTHING RETURNING owner_subject',subject,salt,hash).all();
  if(!inserted.results.length)return json({error:'PIN already configured'},409);
 }else{
  if(!auth)return json({error:'Set a PIN first'},409);
  if(auth.locked_until>now)return json({error:'Too many attempts. Try again in 15 minutes.'},429);
  // Reserve an attempt atomically before performing the expensive hash.
  const reserved=await q('UPDATE finance_auth SET failed_attempts=CASE WHEN locked_until>0 THEN 1 ELSE failed_attempts+1 END, locked_until=CASE WHEN locked_until=0 AND failed_attempts>=4 THEN ? ELSE 0 END WHERE owner_subject=? AND locked_until<=? RETURNING failed_attempts',String(now+900000),subject,String(now)).all();
  if(!reserved.results.length)return json({error:'Too many attempts. Try again later.'},429);
  if(!equal(await hashPin(body.pin,auth.salt),auth.pin_hash))return json({error:'Incorrect PIN'},403);
  await q('UPDATE finance_auth SET failed_attempts=0,locked_until=0 WHERE owner_subject=?',subject).all();
 }
 const token=random();
 await q('DELETE FROM finance_sessions WHERE owner_subject=? AND expires_at<=?',subject,String(now)).all();
 await q('INSERT INTO finance_sessions(token_hash,owner_subject,expires_at) VALUES(?,?,?)',await digest(token),subject,String(now+300000)).all();
 return json({token,expiresAt:now+300000});
}
