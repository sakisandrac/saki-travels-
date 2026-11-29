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
  const edit=/^\/api\/trips\/([a-zA-Z0-9_-]{1,128})$/.exec(path);
  if(edit&&request.method==='PUT'){
    if(!db)return json({error:'Database not configured'},503);
    if(!request.headers.get('content-type')?.toLowerCase().startsWith('application/json'))return json({error:'Expected JSON'},415);
    const raw=await request.json().catch(()=>null);
    const value=parseNewTrip(raw);
    if(!value||!Number.isSafeInteger(raw?.baseVersion)||raw.baseVersion<1)return json({error:'Invalid trip'},400);
    const current=(await listTrips(db,subject)).find(t=>t.id===edit[1]);
    if(!current)return json({error:'Not found'},404);
    if(current.role!=='admin')return json({error:'Forbidden'},403);
    const {results}=await db.prepare("UPDATE trips SET name=?,start_date=?,end_date=?,version=version+1,updated_at=?,updated_by=(SELECT id FROM users WHERE access_subject=?) WHERE id=? AND version=? AND deleted_at IS NULL AND EXISTS (SELECT 1 FROM trip_members m JOIN users u ON u.id=m.user_id WHERE m.trip_id=trips.id AND u.access_subject=? AND m.role='admin') AND NOT EXISTS (SELECT 1 FROM destinations d WHERE d.trip_id=trips.id AND d.deleted_at IS NULL AND (d.arrival_date<? OR d.departure_date>?)) RETURNING id,version").bind(value.name,value.startDate,value.endDate,new Date().toISOString(),subject,edit[1],String(raw.baseVersion),subject,value.startDate,value.endDate).all<{id:string;version:number}>();
    return results.length?json(results[0]):json({error:'Trip changed or dates exclude a destination. Reload and check dates.'},409);
  }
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
  if (!match) return json({trips:await listTrips(db,subject,new URL(request.url).searchParams.get('archived')==='true')});
  const destinations = await listDestinations(db,subject,match[1]);
  return destinations === null ? json({error:'Not found'},404) : json({destinations});
}
