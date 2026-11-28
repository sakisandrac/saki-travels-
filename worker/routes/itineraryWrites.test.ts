import {describe,it,expect,vi} from 'vitest';
import {itineraryWrites} from './itineraryWrites';
import type {Database} from '../db/types';
const day={date:'2027-04-01',title:'Shopping',notes:'',baseVersion:0};
const activity={title:'Shopping',dayId:null,startTime:null,endTime:null,address:'',estimatedCostMinor:null,currency:'JPY',status:'planned',sortOrder:0,notes:'',baseVersion:0,deleted:false};
function request(value:unknown=day,kind='days'){return new Request('https://example.test/api/destinations/d/'+kind+'/x',{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify(value)});}
function fixture(role='editor',saved=true){
 const rows:unknown[][]=[role?[{id:'u',role,arrival:'2027-04-01',departure:'2027-04-05'}]:[],saved?[{version:1}]:[]];
 const all=async<T>():Promise<{results:T[]}>=>({results:(rows.shift()??[]) as T[]});
 const bind=vi.fn((..._values:string[])=>({all}));const prepare=vi.fn((_sql:string)=>({bind}));const db:Database={prepare};return {db,prepare,bind};
}
describe('itinerary writes',()=>{
 it('rejects invalid dates',async()=>expect((await itineraryWrites(request({...day,date:'2027-02-30'}),fixture().db,'s'))?.status).toBe(400));
 it('rejects dates outside destination',async()=>expect((await itineraryWrites(request({...day,date:'2027-04-06'}),fixture().db,'s'))?.status).toBe(400));
 it('rejects viewers',async()=>expect((await itineraryWrites(request(),fixture('viewer').db,'s'))?.status).toBe(403));
 it('hides nonmember destinations',async()=>expect((await itineraryWrites(request(),fixture('').db,'s'))?.status).toBe(404));
 it('creates day',async()=>expect((await itineraryWrites(request(),fixture().db,'s'))?.status).toBe(201));
 it('creates flexible activity',async()=>expect((await itineraryWrites(request(activity,'activities'),fixture().db,'s'))?.status).toBe(201));
 it('rejects malformed place ID',async()=>expect((await itineraryWrites(request({...activity,placeId:'bad/id'},'activities'),fixture().db,'s'))?.status).toBe(400));
 it('guards linked place scope',async()=>{const {db,prepare}=fixture();expect((await itineraryWrites(request({...activity,placeId:'p'},'activities'),db,'s'))?.status).toBe(201);expect(prepare.mock.calls[1][0]).toContain('p.destination_id=?');});
 it('rejects reversed times',async()=>expect((await itineraryWrites(request({...activity,startTime:'12:00',endTime:'10:00'},'activities'),fixture().db,'s'))?.status).toBe(400));
 it('returns conflict on stale edit',async()=>expect((await itineraryWrites(request({...activity,baseVersion:1},'activities'),fixture('editor',false).db,'s'))?.status).toBe(409));
 it('soft deletes activity',async()=>{const {db,prepare}=fixture();expect((await itineraryWrites(request({...activity,baseVersion:1,deleted:true},'activities'),db,'s'))?.status).toBe(200);expect(prepare.mock.calls[1][0]).toContain('SET deleted_at=');});
});
