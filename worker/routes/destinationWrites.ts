import type {Database} from '../db/types';
import {parseDestination} from '../../shared/destinationValidation';
import {saveDestination} from '../db/destinationWrites';
import {json} from '../http';
export async function destinationWrites(request:Request,db:Database|undefined,subject:string):Promise<Response|null>{
 const match=/^\/api\/trips\/([a-zA-Z0-9_-]{1,128})\/destinations\/([a-zA-Z0-9_-]{1,128})$/.exec(new URL(request.url).pathname);
 if(!match)return null;
 if(request.method!=='PUT')return json({error:'Method not allowed'},405);
 if(!db)return json({error:'Database not configured'},503);
 if(!request.headers.get('content-type')?.toLowerCase().startsWith('application/json'))return json({error:'Expected JSON'},415);
 const v=parseDestination(await request.json().catch(()=>null));
 if(!v)return json({error:'Invalid destination'},400);
 const status=await saveDestination(db,subject,match[1],match[2],v);
 return status===200||status===201?json({id:match[2],version:v.baseVersion+1},status):json({error:status===400?'Destination outside trip dates':status===403?'Forbidden':status===404?'Not found':'Version conflict'},status);
}
