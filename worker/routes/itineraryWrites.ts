import type {Database} from '../db/types';
import {parseDay,parseActivity} from '../../shared/itineraryValidation';
import {writeItinerary} from '../db/itineraryWrites';
import {json} from '../http';
export async function itineraryWrites(request:Request,db:Database|undefined,subject:string):Promise<Response|null>{
 const match=/^\/api\/destinations\/([a-zA-Z0-9_-]{1,128})\/(days|activities)\/([a-zA-Z0-9_-]{1,128})$/.exec(new URL(request.url).pathname);
 if(!match)return null;
 if(request.method!=='PUT')return json({error:'Method not allowed'},405);
 if(!db)return json({error:'Database not configured'},503);
 if(request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json')return json({error:'Expected JSON'},415);
 const body=await request.json().catch(()=>null);
 const v=match[2]==='days'?parseDay(body):parseActivity(body);
 if(!v)return json({error:'Invalid itinerary record'},400);
 const target=body?.targetDestinationId;
 if(target!==undefined&&(match[2]!=='activities'||typeof target!=='string'||!/^[a-zA-Z0-9_-]{1,128}$/.test(target)))return json({error:'Invalid destination'},400);
 const status=await writeItinerary(db,subject,match[1],match[3],v,target);
 return status===200||status===201?json({id:match[3],version:v.baseVersion+1},status):json({error:status===400?'Date outside destination':status===403?'Forbidden':status===404?'Not found':'Conflict'},status);
}
