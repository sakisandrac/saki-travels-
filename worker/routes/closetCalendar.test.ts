import {describe,it,expect} from 'vitest';
import {calendarEntries,chooseTrip,lookPerson,planId,readLook,sameLook,scheduledDetails,validDay,wearStats,wornId,type CalendarTrip,type NamedPiece,type TripLook,type WearRow} from './closetCalendar';
const day='2026-12-29';
const trip:CalendarTrip={id:'tokyo',name:'Japan',startDate:'2026-12-29',endDate:'2027-01-03',role:'admin'};
const people=new Map<string,NamedPiece>([['shirt',{id:'shirt',name:'Pink shirt',person:'Noah'}],['skirt',{id:'skirt',name:'Blue skirt',person:'Saki'}]]);
const look:TripLook={id:'look-a',trip_id:'tokyo',name:'Tokyo outfit',details:JSON.stringify({date:day,person:'Noah',pieces:[{id:'shirt'}]})};
const worn:WearRow={id:wornId(look.id,day),day,status:'worn',name:'Tokyo outfit',pieces:JSON.stringify([{id:'shirt',name:'Original shirt name'}]),outfit_id:look.id};
describe('shared outfit calendar',()=>{
 it('matches inclusive trip dates and refuses ambiguous or unauthorized destinations',()=>{
  expect(chooseTrip([trip],day).trip).toEqual(trip);
  expect(chooseTrip([trip],'2027-01-03').trip).toEqual(trip);
  expect(chooseTrip([trip],'2027-01-04').trip).toBeUndefined();
  expect(chooseTrip([{...trip,role:'viewer'}],day).trip).toBeUndefined();
  const other={...trip,id:'other'};
  expect(chooseTrip([trip,other],day).error).toBeTruthy();
  expect(chooseTrip([trip,other],day,'other').trip).toEqual(other);
  expect(chooseTrip([trip],day,'private').error).toBeTruthy();
 });
 it('projects an existing travel outfit into the closet calendar without creating another row',()=>{
  const entries=calendarEntries([], [look],[trip],people);
  expect(entries).toEqual([{id:planId(look.id),day,status:'planned',name:'Tokyo outfit',pieces:[{id:'shirt',name:'Pink shirt'}],outfit_id:look.id,tripId:'tokyo',tripName:'Japan',person:'Noah',readOnly:false}]);
  expect(wearStats(entries)).toEqual({});
 });
 it('respects trip membership and viewer permissions',()=>{
  expect(calendarEntries([], [look],[],people)).toEqual([]);
  expect(calendarEntries([], [look],[{...trip,role:'viewer'}],people)[0].readOnly).toBe(true);
 });
 it('merges a worn snapshot and counts a piece only once per day',()=>{
  const standalone={...worn,id:'regular-wear',outfit_id:null};
  const entries=calendarEntries([worn,standalone],[look],[trip],people);
  expect(entries).toHaveLength(2);
  expect(entries.find(e=>e.id===planId(look.id))?.pieces[0].name).toBe('Original shirt name');
  expect(wearStats(entries)).toEqual({shirt:{count:1,last:day}});
 });
 it('preserves historical wear when a travel outfit is rescheduled or removed',()=>{
  const moved={...look,details:JSON.stringify({...readLook(look.details),date:'2026-12-30'})};
  const entries=calendarEntries([worn],[moved],[trip],people);
  expect(entries.map(e=>[e.day,e.status])).toEqual([['2026-12-30','planned'],[day,'worn']]);
  expect(wearStats(calendarEntries([worn],[],[trip],people))).toEqual({shirt:{count:1,last:day}});
 });
 it('creates independent trip schedules from templates, preserving person and original pieces',()=>{
  const details=scheduledDetails({...readLook(look.details),photos:['photo'],coverPhoto:'photo'},'template',day);
  expect(details).toMatchObject({date:day,sourceOutfitId:'template',destinationId:'',photos:[],coverPhoto:''});
  expect(lookPerson(details)).toBe('Noah');
  expect(sameLook({...look,details:JSON.stringify(details)},'template',day,'Another name',details)).toBe(true);
  expect(sameLook(look,'other-template','2026-12-30',look.name,details)).toBe(false);
 });
 it('rejects impossible calendar dates',()=>{
  expect(validDay(day)).toBe(true);expect(validDay('2026-02-30')).toBe(false);expect(validDay('')).toBe(false);
 });
});
