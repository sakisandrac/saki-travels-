import type {Database,BoundStatement} from '../db/types';
import type {MemberTrip} from '../db/trips';

export type CalendarTrip=Pick<MemberTrip,'id'|'name'|'startDate'|'endDate'|'role'>;
export type NamedPiece={id:string;name:string;person?:string};
export type WearRow={id:string;day:string;status:string;name:string;pieces:string;outfit_id:string|null};
export type TripLook={id:string;trip_id:string;name:string;details:string};
type PieceRef={id:string;x?:number;y?:number;scale?:number;rotation?:number};
export type LookDetails=Record<string,unknown>&{pieces:PieceRef[];date?:string;person?:string;sourceOutfitId?:string};
export type CalendarEntry=Omit<WearRow,'pieces'>&{pieces:NamedPiece[];sourceOutfitId?:string;tripId?:string;tripName?:string;person?:string;readOnly?:boolean};

export function validDay(value:unknown):value is string {
 return typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value;
}
export function includesDay(trip:CalendarTrip,day:string){return trip.startDate<=day&&day<=trip.endDate;}
export function chooseTrip(trips:CalendarTrip[],day:string,requested:unknown=undefined){
 const candidates=trips.filter(t=>t.role!=='viewer'&&includesDay(t,day));
 if(typeof requested==='string'&&requested&&requested!=='auto'){
  const trip=candidates.find(t=>t.id===requested);
  return trip?{trip}:{error:'Choose an adventure you can edit on this date.'};
 }
 if(candidates.length>1)return {error:'More than one adventure matches this date. Choose an adventure.'};
 return {trip:candidates[0]};
}
export const planId=(id:string)=>'trip-plan-'+id;
export const wornId=(id:string,day:string)=>'tripwear-'+id+'-'+day;
export function readLook(raw:string):LookDetails {
 const d=JSON.parse(raw) as LookDetails;
 return {...d,pieces:Array.isArray(d.pieces)?d.pieces.filter(p=>p&&typeof p.id==='string'):[]};
}
export const readPieces=(raw:string):NamedPiece[]=>JSON.parse(raw) as NamedPiece[];
export function namedPieces(details:LookDetails,byId:Map<string,NamedPiece>):NamedPiece[]{
 return details.pieces.map(p=>({id:p.id,name:byId.get(p.id)?.name||'Removed clothing'}));
}
export function lookName(name:string,pieces:NamedPiece[]){return name.trim()||pieces.map(p=>p.name).join(' + ')||'Outfit';}
export function lookPerson(details:LookDetails){return details.person==='Noah'?'Noah':'Saki';}
export function wearStats(entries:CalendarEntry[]){
 const days=new Map<string,Set<string>>();
 for(const e of entries)if(e.status==='worn')for(const p of e.pieces){if(!days.has(p.id))days.set(p.id,new Set());days.get(p.id)!.add(e.day);}
 return Object.fromEntries([...days].map(([id,dates])=>[id,{count:dates.size,last:[...dates].sort().pop()}]));
}
export function calendarEntries(wear:WearRow[],looks:TripLook[],trips:CalendarTrip[],byId:Map<string,NamedPiece>):CalendarEntry[]{
 const tripMap=new Map(trips.map(t=>[t.id,t])),wearMap=new Map(wear.map(w=>[w.id,w])),merged=new Set<string>();
 const entries:CalendarEntry[]=[];
 for(const row of looks){
  const trip=tripMap.get(row.trip_id);if(!trip)continue;
  const d=readLook(row.details);if(!validDay(d.date))continue;
  const id=wornId(row.id,d.date),snapshot=wearMap.get(id);
  const worn=snapshot?.status==='worn'&&snapshot.day===d.date?snapshot:undefined;
  if(worn)merged.add(id);
  const pieces=worn?readPieces(worn.pieces):namedPieces(d,byId);
  entries.push({id:planId(row.id),day:d.date,status:worn?'worn':'planned',name:worn?.name||lookName(row.name,pieces),pieces,outfit_id:row.id,sourceOutfitId:d.sourceOutfitId,tripId:trip.id,tripName:trip.name,person:lookPerson(d),readOnly:trip.role==='viewer'});
 }
 for(const row of wear){
  if(merged.has(row.id))continue;
  const pieces=readPieces(row.pieces),people=new Set(pieces.map(p=>byId.get(p.id)?.person).filter(Boolean));
  entries.push({...row,pieces,person:people.size===1?[...people][0]:undefined});
 }
 return entries.sort((a,b)=>b.day.localeCompare(a.day)||a.name.localeCompare(b.name)||a.id.localeCompare(b.id));
}
export function sameLook(row:TripLook,sourceId:string,day:string,name:string,details:LookDetails){
 const d=readLook(row.details);
 if(d.date!==day||lookPerson(d)!==lookPerson(details))return false;
 if(d.sourceOutfitId===sourceId)return true;
 const ids=(v:LookDetails)=>v.pieces.map(p=>p.id).sort().join('|');
 return ids(d)===ids(details)&&row.name.trim()===name.trim();
}
// A scheduled look owns its date; saved templates remain independent and photos are not copied.
export function scheduledDetails(details:LookDetails,sourceId:string,day:string,pieces?:NamedPiece[]):LookDetails{
 const refs=pieces?pieces.map((p,i)=>details.pieces.find(v=>v.id===p.id)||{id:p.id,x:25+i%3*25,y:25+Math.floor(i/3)%3*25,scale:1,rotation:0}):details.pieces;
 return {...details,sourceOutfitId:sourceId,photos:[],coverPhoto:'',destinationId:'',date:day,pieces:refs};
}
export async function applyCalendarWrites(db:Database,statements:BoundStatement[]){
 if(statements.length===1){await statements[0].all();return;}
 if(!db.batch)throw Error('Atomic calendar writes unavailable');
 await db.batch(statements);
}
export function wearSnapshot(db:Database,owner:string,row:TripLook,day:string,pieces:NamedPiece[],name=lookName(row.name,pieces)){
 return db.prepare("INSERT INTO closet_wear(id,owner_email,day,status,name,pieces,outfit_id) VALUES(?,?,?,'worn',?,?,?) ON CONFLICT(id) DO UPDATE SET day=excluded.day,status=excluded.status,name=excluded.name,pieces=excluded.pieces,outfit_id=excluded.outfit_id WHERE closet_wear.owner_email=excluded.owner_email")
 .bind(wornId(row.id,day),owner,day,name,JSON.stringify(pieces),row.id);
}
