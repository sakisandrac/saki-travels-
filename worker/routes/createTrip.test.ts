import {describe,it,expect,vi} from 'vitest';
import {tripRoutes} from './trips';
import type {Database} from '../db/types';
const trip={name:'Spring escape',startDate:'2027-04-01',endDate:'2027-04-05'};
const request=(value:unknown=trip)=>new Request('https://example.test/api/trips',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(value)});
function fixture(user=true){
 const all=vi.fn().mockResolvedValue({results:user?[{id:'u'}]:[]});
 const bind=vi.fn((..._values:string[])=>({all}));
 const prepare=vi.fn((_sql:string)=>({bind}));
 const batch=vi.fn(async()=>[]);
 const db:Database={prepare,batch};return {db,bind,prepare,batch};
}
describe('create trip',()=>{
 it('rejects invalid dates before querying',async()=>{const {db,prepare}=fixture();expect((await tripRoutes(request({...trip,endDate:'2027-03-01'}),db,'s'))?.status).toBe(400);expect(prepare).not.toHaveBeenCalled();});
 it('requires registered account',async()=>{const {db,batch}=fixture(false);expect((await tripRoutes(request(),db,'s'))?.status).toBe(403);expect(batch).not.toHaveBeenCalled();});
 it('creates trip, admin membership and default items in one batch',async()=>{const {db,bind,prepare,batch}=fixture();const response=await tripRoutes(request(),db,'s');expect(response?.status).toBe(201);const {id}=await response!.json() as {id:string};expect(bind.mock.calls[0]).toEqual(['s']);expect(bind.mock.calls[1]).toEqual([id,trip.name,trip.startDate,trip.endDate,'u','u']);expect(prepare.mock.calls[2][0]).toContain("'admin'");expect(bind.mock.calls[2]).toEqual([id,'u']);const items=JSON.parse(bind.mock.calls[3][1]);expect(items.some((i:{name:string})=>i.name==='Diapers')).toBe(true);expect(items.every((i:{done:boolean})=>!i.done)).toBe(true);expect(batch).toHaveBeenCalledTimes(1);});
 it('propagates batch failure',async()=>{const {db,batch}=fixture();batch.mockRejectedValueOnce(new Error('failed'));await expect(tripRoutes(request(),db,'s')).rejects.toThrow('failed');});
});
