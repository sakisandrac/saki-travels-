import type {Database} from '../db/types';
import {listPlaces,savePlace} from '../db/places';
import {parsePlace} from '../../shared/placeValidation';
import {json} from '../http';
export async function placeRoutes(request:Request,db:Database|undefined,subject:string):Promise<Response|null>{
 const match=/^\/api\/destinations\/([a-zA-Z0-9_-]{1,128})\/places(?:\/([a-zA-Z0-9_-]{1,128}))?$/.exec(new URL(request.url).pathname);
 if(!match)return null;
 const [,destinationId,id]=match;
 if(request.method!==(id?'PUT':'GET'))return json({error:'Method not allowed'},405);
 if(!db)return json({error:'Database not configured'},503);
 if(!id){const places=await listPlaces(db,destinationId,subject);return places===null?json({error:'Not found'},404):json({places});}
 if(request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json')return json({error:'Expected JSON'},415);
 const v=parsePlace(await request.json().catch(()=>null));if(!v)return json({error:'Invalid place'},400);
 const status=await savePlace(db,destinationId,subject,id,v);
 return status===200||status===201?json({id,version:v.baseVersion+1},status):json({error:status===403?'Forbidden':status===404?'Not found':'Conflict'},status);
}
