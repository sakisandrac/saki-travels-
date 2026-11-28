import {describe,it,expect,vi} from 'vitest';
import {destinationWrites} from './destinationWrites';
import type {Database} from '../db/types';
const value={city:'Kyoto',country:'Japan',timezone:'Asia/Tokyo',currency:'JPY',arrivalDate:'2027-04-01',departureDate:'2027-04-03',notes:'',baseVersion:0};
const req=(v:unknown=value)=>new Request('https://example.test/api/trips/t/destinations/d',{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify(v)});
function fixture(role='editor',success=true){
 const all=vi.fn().mockResolvedValueOnce({results:role?[{id:'u',role,startDate:'2027-04-01',endDate:'2027-04-05'}]:[]}).mockResolvedValueOnce({results:success?[{version:1}]:[]});
 const bind=vi.fn((..._values:string[])=>({all}));const prepare=vi.fn((_sql:string)=>({bind}));const db:Database={prepare};return {db,prepare,bind};
}
describe('destination writes',()=>{
 it('rejects invalid timezone before querying',async()=>{const {db,prepare}=fixture();expect((await destinationWrites(req({...value,timezone:'Invalid/Zone'}),db,'s'))?.status).toBe(400);expect(prepare).not.toHaveBeenCalled();});
 it('rejects viewers',async()=>expect((await destinationWrites(req(),fixture('viewer').db,'s'))?.status).toBe(403));
 it('hides nonmember trips',async()=>expect((await destinationWrites(req(),fixture('').db,'s'))?.status).toBe(404));
 it('rejects dates outside trip',async()=>expect((await destinationWrites(req({...value,departureDate:'2027-04-06'}),fixture().db,'s'))?.status).toBe(400));
 it('creates a destination scoped to verified member',async()=>{const {db,bind}=fixture();expect((await destinationWrites(req(),db,'s'))?.status).toBe(201);expect(bind.mock.calls[1].slice(-4)).toEqual(['t','s',value.arrivalDate,value.departureDate]);});
 it('updates with version guard',async()=>{const {db,prepare}=fixture();expect((await destinationWrites(req({...value,baseVersion:1}),db,'s'))?.status).toBe(200);expect(prepare.mock.calls[1][0]).toContain('version=CAST');});
 it('reports stale versions',async()=>expect((await destinationWrites(req({...value,baseVersion:1}),fixture('editor',false).db,'s'))?.status).toBe(409));
});
