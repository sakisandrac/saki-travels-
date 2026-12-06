import type {Database} from '../db/types';
import {json} from '../http';
import {applyCalendarWrites,calendarEntries,chooseTrip,includesDay,lookName,lookPerson,namedPieces,planId,readLook,readPieces,sameLook,scheduledDetails,validDay,wearSnapshot,wearStats,wornId,type CalendarTrip,type NamedPiece,type TripLook,type WearRow} from './closetCalendar';

export async function closetWear(request:Request,db:Database,owner:string,trips:CalendarTrip[]=[]){
 const url=new URL(request.url),match=/^\/api\/closet\/wear(?:\/([a-zA-Z0-9-]+))?$/.exec(url.pathname);
 if(!match)return json({error:'Not found'},404);
 const id=match[1],q=(sql:string,...v:string[])=>db.prepare(sql).bind(...v);
 const wearRows=async()=>(await q('SELECT id,day,status,name,pieces,outfit_id FROM closet_wear WHERE owner_email=? ORDER BY day DESC',owner).all<WearRow>()).results;
 const tripRows=async()=>(await q('SELECT id,trip_id,name,details FROM closet_trip_outfits WHERE owner_email=?',owner).all<TripLook>()).results;
 const clothing=async()=>new Map((await q('SELECT id,name,person FROM closet_items WHERE owner_email=?',owner).all<NamedPiece>()).results.map(p=>[p.id,p]));
 const template=async(outfitId:string)=>(await q('SELECT id,name,details FROM closet_outfits WHERE owner_email=? AND id=?',owner,outfitId).all<{id:string;name:string;details:string}>()).results[0];
 const removeWear=(entryId:string)=>q('DELETE FROM closet_wear WHERE owner_email=? AND id=?',owner,entryId);
 const insertWear=(entryId:string,day:string,status:string,name:string,pieces:NamedPiece[],outfitId:string)=>q("INSERT INTO closet_wear(id,owner_email,day,status,name,pieces,outfit_id) VALUES(?,?,?,?,?,?,NULLIF(?,''))",entryId,owner,day,status,name,JSON.stringify(pieces),outfitId);
 const updateLook=(row:TripLook,tripId:string,details:string)=>q('UPDATE closet_trip_outfits SET trip_id=?,details=?,updated_at=CURRENT_TIMESTAMP WHERE owner_email=? AND trip_id=? AND id=?',tripId,details,owner,row.trip_id,row.id);
 if(!id&&request.method==='GET'){
  const [wear,looks,byId]=await Promise.all([wearRows(),tripRows(),clothing()]);
  const entries=calendarEntries(wear,looks,trips,byId);
  return json({entries,stats:wearStats(entries),trips:trips.map(({id,name,startDate,endDate,role})=>({id,name,startDate,endDate,role}))});
 }
 if(request.headers.get('Origin')!==url.origin)return json({error:'Forbidden'},403);

 // Reconcile older closet plans only when exactly one editable adventure matches.
 // Each move is atomic and uses a stable ID, so opening either calendar repeatedly
 // cannot generate duplicate trip outfits.
 if(id==='sync'&&request.method==='POST'){
  const [wear,looks]=await Promise.all([wearRows(),tripRows()]);
  let linked=0;
  for(const entry of wear){
   if(entry.status!=='planned'||!entry.outfit_id||entry.id.startsWith('tripwear-'))continue;
   const {trip}=chooseTrip(trips,entry.day);if(!trip)continue;
   const saved=await template(entry.outfit_id);if(!saved)continue;
   const pieces=readPieces(entry.pieces);if(!pieces.length)continue;
   const details=scheduledDetails(readLook(saved.details),saved.id,entry.day,pieces);
   const existing=looks.find(r=>r.trip_id===trip.id&&sameLook(r,saved.id,entry.day,entry.name,details));
   const targetId=existing?.id||'wear-'+entry.id;
   const statements=[];
   if(!existing)statements.push(q("INSERT INTO closet_trip_outfits(id,owner_email,trip_id,name,details) SELECT ?,?,?,?,? WHERE EXISTS(SELECT 1 FROM closet_wear WHERE owner_email=? AND id=? AND day=? AND status='planned') ON CONFLICT(id) DO NOTHING",targetId,owner,trip.id,entry.name,JSON.stringify(details),owner,entry.id,entry.day));
   statements.push(q("DELETE FROM closet_wear WHERE owner_email=? AND id=? AND day=? AND status='planned' AND EXISTS(SELECT 1 FROM closet_trip_outfits WHERE owner_email=? AND trip_id=? AND id=? AND json_extract(details,'$.date')=?)",owner,entry.id,entry.day,owner,trip.id,targetId,entry.day));
   await applyCalendarWrites(db,statements);
   if(!existing)looks.push({id:targetId,trip_id:trip.id,name:entry.name,details:JSON.stringify(details)});
   linked++;
  }
  return json({linked});
 }

 // The projected calendar entry points to the original trip outfit, not a copy.
 if(id?.startsWith('trip-plan-')){
  if(!['PUT','DELETE'].includes(request.method))return json({error:'Method not allowed'},405);
  const row=(await q('SELECT id,trip_id,name,details FROM closet_trip_outfits WHERE owner_email=? AND id=?',owner,id.slice('trip-plan-'.length)).all<TripLook>()).results[0];
  const trip=row&&trips.find(t=>t.id===row.trip_id);if(!row||!trip)return json({error:'Not found'},404);
  if(trip.role==='viewer')return json({error:'Forbidden'},403);
  const details=readLook(row.details),oldDay=details.date;if(!validDay(oldDay))return json({error:'Outfit is not scheduled'},404);
  const oldId=wornId(row.id,oldDay);
  const snapshot=(await q('SELECT id,day,status,name,pieces,outfit_id FROM closet_wear WHERE owner_email=? AND id=?',owner,oldId).all<WearRow>()).results[0];
  if(request.method==='DELETE'){
   await applyCalendarWrites(db,[updateLook(row,row.trip_id,JSON.stringify({...details,date:''})),removeWear(oldId)]);
   return json({ok:true});
  }
  const raw=await request.json().catch(()=>null);
  if(!raw||!validDay(raw.day)||!['planned','worn'].includes(raw.status))return json({error:'Invalid date or status'},400);
  const day:string=raw.day,status:string=raw.status;
  const result=includesDay(trip,day)?{trip}:chooseTrip(trips,day);
  if('error' in result&&result.error)return json({error:result.error},409);
  const nextTrip=result.trip;
  const pieces=snapshot&&snapshot.status==='worn'?readPieces(snapshot.pieces):namedPieces(details,await clothing());
  const name=snapshot?.name||lookName(row.name,pieces);
  if(!nextTrip){
   // Moving outside all trips unschedules the trip copy but keeps the calendar entry.
   await applyCalendarWrites(db,[updateLook(row,row.trip_id,JSON.stringify({...details,date:''})),removeWear(oldId),insertWear(crypto.randomUUID(),day,status,name,pieces,details.sourceOutfitId||'')]);
   return json({ok:true});
  }
  const nextDetails={...details,date:day,destinationId:day===oldDay&&nextTrip.id===trip.id?details.destinationId||'':''};
  const statements=[updateLook(row,nextTrip.id,JSON.stringify(nextDetails))];
  if(status==='worn'){
   if(day!==oldDay)statements.push(removeWear(oldId));
   if(!snapshot||day!==oldDay||snapshot.status!=='worn')statements.push(wearSnapshot(db,owner,row,day,pieces,name));
  }else statements.push(removeWear(oldId),...(day!==oldDay?[removeWear(wornId(row.id,day))]:[]));
  await applyCalendarWrites(db,statements);
  return json({ok:true});
 }

 // Worn snapshots still linked to a scheduled trip must be edited through its
 // projected entry, preserving the trip's membership checks.
 if(id?.startsWith('tripwear-')){
  const snapshotMatch=/^tripwear-(.+)-(\d{4}-\d{2}-\d{2})$/.exec(id);
  if(snapshotMatch){
   const linked=(await q('SELECT id,trip_id,name,details FROM closet_trip_outfits WHERE owner_email=? AND id=?',owner,snapshotMatch[1]).all<TripLook>()).results[0];
   if(linked&&readLook(linked.details).date===snapshotMatch[2])return json({error:'Edit the scheduled trip outfit instead'},409);
  }
 }
 if(id&&request.method==='DELETE'){await removeWear(id).all();return json({ok:true});}
 if(!(id&&request.method==='PUT')&&!(!id&&request.method==='POST'))return json({error:'Method not allowed'},405);
 const raw=await request.json().catch(()=>null);
 if(!raw||!validDay(raw.day)||!['planned','worn'].includes(raw.status))return json({error:'Invalid date or status'},400);
 const day:string=raw.day,status:string=raw.status;
 if(id){
  const entry=(await q('SELECT id,day,status,name,pieces,outfit_id FROM closet_wear WHERE owner_email=? AND id=?',owner,id).all<WearRow>()).results[0];
  if(!entry)return json({error:'Not found'},404);
  const saved=entry.outfit_id&&!id.startsWith('tripwear-')?await template(entry.outfit_id):undefined;
  if(saved&&status==='planned'){
   const result=chooseTrip(trips,day,raw.tripId);if(result.error)return json({error:result.error},409);
   if(result.trip){
    const details=scheduledDetails(readLook(saved.details),saved.id,day,readPieces(entry.pieces));
    const existing=(await tripRows()).find(r=>r.trip_id===result.trip!.id&&sameLook(r,saved.id,day,entry.name,details));
    const statements=existing?[]:[q('INSERT INTO closet_trip_outfits(id,owner_email,trip_id,name,details) VALUES(?,?,?,?,?)','wear-'+id,owner,result.trip.id,entry.name,JSON.stringify(details))];
    statements.push(removeWear(id));await applyCalendarWrites(db,statements);return json({ok:true});
   }
  }
  const r=await q('UPDATE closet_wear SET day=?,status=? WHERE owner_email=? AND id=? RETURNING id',day,status,owner,id).all();
  return r.results.length?json({ok:true}):json({error:'Not found'},404);
 }
 const byId=await clothing();let name='',outfit='',pieces:NamedPiece[]=[];
 if(typeof raw.outfitId==='string'&&raw.outfitId){
  const saved=await template(raw.outfitId);if(!saved)return json({error:'Outfit not found'},404);
  const details=readLook(saved.details);
  pieces=details.pieces.map(p=>byId.get(p.id)).filter((p):p is NamedPiece=>!!p).map(({id,name})=>({id,name}));
  if(!pieces.length)return json({error:'Choose clothing'},400);
  name=lookName(saved.name,pieces);outfit=saved.id;
  const result=chooseTrip(trips,day,raw.tripId);if(result.error)return json({error:result.error},409);
  if(result.trip){
   const trip=result.trip;
   const existing=(await tripRows()).find(r=>r.trip_id===trip.id&&sameLook(r,saved.id,day,saved.name,details));
   const row=existing||{id:crypto.randomUUID(),trip_id:trip.id,name:saved.name,details:JSON.stringify(scheduledDetails(details,saved.id,day,pieces))};
   const statements=existing?[]:[q('INSERT INTO closet_trip_outfits(id,owner_email,trip_id,name,details) VALUES(?,?,?,?,?)',row.id,owner,row.trip_id,row.name,row.details)];
   if(status==='worn'){
    const current=(await q('SELECT id,day,status,name,pieces,outfit_id FROM closet_wear WHERE owner_email=? AND id=?',owner,wornId(row.id,day)).all<WearRow>()).results[0];
    if(!current)statements.push(wearSnapshot(db,owner,row,day,namedPieces(readLook(row.details),byId)));
   }
   if(statements.length)await applyCalendarWrites(db,statements);
   return json({id:planId(row.id)},existing?200:201);
  }
 }else if(typeof raw.itemId==='string'){const p=byId.get(raw.itemId);if(p){name=p.name;pieces=[{id:p.id,name:p.name}];}}
 if(!pieces.length)return json({error:'Choose clothing'},400);
 const newId=crypto.randomUUID();await insertWear(newId,day,status,name,pieces,outfit).all();return json({id:newId},201);
}
