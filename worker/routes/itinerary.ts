import {itineraryWrites} from './itineraryWrites';
import type {Database} from '../db/types';
import {listItinerary} from '../db/itinerary';
import {json} from '../http';
export async function itineraryRoutes(request:Request,db:Database|undefined,subject:string):Promise<Response|null>{
 const write=await itineraryWrites(request,db,subject);if(write)return write;
 const match=/^\/api\/destinations\/([a-zA-Z0-9_-]{1,128})\/itinerary$/.exec(new URL(request.url).pathname);
 if(!match)return null;
 if(request.method!=='GET')return json({error:'Method not allowed'},405);
 if(!db)return json({error:'Database not configured'},503);
 const itinerary=await listItinerary(db,subject,match[1]);
 return itinerary===null?json({error:'Not found'},404):json(itinerary);
}
