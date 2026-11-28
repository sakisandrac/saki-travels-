import type {Database} from '../db/types';
import {listChecklist} from '../db/checklists';
import {json} from '../http';
export async function checklistRoutes(request:Request,db:Database|undefined,subject:string):Promise<Response|null>{
  const match=/^\/api\/trips\/([a-zA-Z0-9_-]{1,128})\/checklists$/.exec(new URL(request.url).pathname);
  if(!match)return null;
  if(request.method!=='GET')return json({error:'Method not allowed'},405);
  if(!db)return json({error:'Database not configured'},503);
  const items=await listChecklist(db,subject,match[1]);
  return items===null?json({error:'Not found'},404):json({items});
}
