import {destinationWrites} from './destinationWrites';
import {createTrip} from '../db/createTrip';
import {parseNewTrip} from '../../shared/tripValidation';
import type { Database } from '../db/types';
import { listTrips, listDestinations } from '../db/trips';
import { json } from '../http';

export async function tripRoutes(request: Request, db: Database | undefined, subject: string): Promise<Response | null> {
  const write=await destinationWrites(request,db,subject);
  if(write)return write;
  const path = new URL(request.url).pathname;
  const match = /^\/api\/trips\/([a-zA-Z0-9_-]{1,128})\/destinations$/.exec(path);
  if (path !== '/api/trips' && !match) return null;
  if(path==='/api/trips'&&request.method==='POST'){
    if(!db)return json({error:'Database not configured'},503);
    if(!request.headers.get('content-type')?.toLowerCase().startsWith('application/json'))return json({error:'Expected JSON'},415);
    const trip=parseNewTrip(await request.json().catch(()=>null));
    if(!trip)return json({error:'Invalid trip'},400);
    const id=await createTrip(db,subject,trip);
    return id?json({id},201):json({error:'Initialize account first'},403);
  }
  if (request.method !== 'GET') return json({error:'Method not allowed'},405);
  if (!db) return json({error:'Database not configured'},503);
  if (!match) return json({trips:await listTrips(db,subject)});
  const destinations = await listDestinations(db,subject,match[1]);
  return destinations === null ? json({error:'Not found'},404) : json({destinations});
}
