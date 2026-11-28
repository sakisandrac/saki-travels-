import {describe,it,expect,vi} from 'vitest';
import {accountRoutes} from './account';
import type {Database} from '../db/types';
const identity={subject:'s',email:'demo@example.test'};
const request=()=>new Request('https://example.test/api/account',{method:'POST',headers:{'content-type':'application/json'}});
function fixture(first:unknown[],second:unknown[]=[]){
 const all=vi.fn().mockResolvedValueOnce({results:first}).mockResolvedValueOnce({results:second});
 const bind=vi.fn((..._values:string[])=>({all}));const db:Database={prepare:vi.fn(()=>({bind}))};return {db,bind};
}
describe('account initialization',()=>{
 it('registers verified identity',async()=>{const {db,bind}=fixture([{id:'u'}]);expect(await (await accountRoutes(request(),db,identity))?.json()).toEqual({id:'u',subject:'s'});expect(bind.mock.calls[0].slice(1)).toEqual(['s','demo@example.test']);});
 it('returns existing subject account',async()=>{const {db,bind}=fixture([],[{id:'u'}]);expect((await accountRoutes(request(),db,identity))?.status).toBe(200);expect(bind.mock.calls[1]).toEqual(['s']);});
 it('does not link email collisions',async()=>{const {db}=fixture([]);expect((await accountRoutes(request(),db,identity))?.status).toBe(409);});
 it('requires configured database',async()=>expect((await accountRoutes(request(),undefined,identity))?.status).toBe(503));
});
