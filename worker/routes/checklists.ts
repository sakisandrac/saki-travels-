import {parseChecklistWrite} from '../../shared/checklistValidation';
import {writeChecklist} from '../db/checklistWrites';
import type {Database} from '../db/types';
import {listChecklist} from '../db/checklists';
import {json} from '../http';
export async function checklistRoutes(request:Request,db:Database|undefined,subject:string):Promise<Response|null>{
  const match=/^\/api\/trips\/([a-zA-Z0-9_-]{1,128})\/checklists$/.exec(new URL(request.url).pathname);
  if(!match)return null;
  if(request.method!=='GET'&&request.method!=='POST')return json({error:'Method not allowed'},405);
  if(!db)return json({error:'Database not configured'},503);
  if(request.method==='POST'){
    if(!request.headers.get('content-type')?.toLowerCase().startsWith('application/json'))return json({error:'Expected JSON'},415);
    const value=await request.json().catch(()=>null);
    const write=parseChecklistWrite(value);
    if(!write)return json({error:'Invalid checklist item'},400);
    const mutationId=request.headers.get('Idempotency-Key');
    if(!mutationId||!/^[a-zA-Z0-9_-]{1,128}$/.test(mutationId))return json({error:'Invalid mutation ID'},400);
    const status=await writeChecklist(db,subject,match[1],write,mutationId);
    return status===200||status===201?json({version:write.baseVersion+1},status):json({error:status===409?'Version conflict':status===403?'Forbidden':'Not found'},status);
  }
  const items=await listChecklist(db,subject,match[1]);
  return items===null?json({error:'Not found'},404):json({items});
}
