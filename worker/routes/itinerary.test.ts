import {describe,it,expect,vi} from 'vitest';
import {itineraryRoutes} from './itinerary';
import type {Database} from '../db/types';
const req=(method='GET')=>new Request('https://example.test/api/destinations/d/itinerary',{method});
function fixture(rows:unknown[][]){const all=async<T>():Promise<{results:T[]}>=>({results:(rows.shift()??[]) as T[]});const bind=vi.fn((..._values:string[])=>({all}));const prepare=vi.fn((_sql:string)=>({bind}));const db:Database={prepare};return {db,bind,prepare};}
describe('itinerary reads',()=>{
 it('hides nonmember destinations',async()=>{const {db,prepare}=fixture([[]]);expect((await itineraryRoutes(req(),db,'s'))?.status).toBe(404);expect(prepare).toHaveBeenCalledTimes(1);});
 it('scopes both reads to destination and subject',async()=>{const {db,bind}=fixture([[{}],[{id:'day'}],[{id:'activity'}]]);expect(await (await itineraryRoutes(req(),db,'s'))?.json()).toEqual({days:[{id:'day'}],activities:[{id:'activity'}]});expect(bind.mock.calls).toEqual([['d','s'],['d','s'],['d','s']]);});
 it('supports empty itineraries',async()=>expect(await (await itineraryRoutes(req(),fixture([[{}],[],[]]).db,'s'))?.json()).toEqual({days:[],activities:[]}));
 it('rejects writes for now',async()=>expect((await itineraryRoutes(req('POST'),undefined,'s'))?.status).toBe(405));
 it('requires database',async()=>expect((await itineraryRoutes(req(),undefined,'s'))?.status).toBe(503));
});
