import {describe,it,expect,vi} from 'vitest';
import {checklistRoutes} from './checklists';
import type {Database} from '../db/types';
const request=(method='GET')=>new Request('https://example.com/api/trips/t/checklists',{method});
function fixture(member:boolean){
 const all=vi.fn().mockResolvedValueOnce({results:member?[{role:'viewer'}]:[]}).mockResolvedValueOnce({results:[{id:'x',done:1,version:1,deletedAt:null}]});
 const bind=vi.fn(()=>({all}));const db:Database={prepare:vi.fn(()=>({bind}))};return {db,bind,all};
}
describe('checklist read route',()=>{
 it('rejects nonmembers',async()=>{const {db,all}=fixture(false);expect((await checklistRoutes(request(),db,'s'))?.status).toBe(404);expect(all).toHaveBeenCalledTimes(1);});
 it('scopes both queries and converts done',async()=>{const {db,bind}=fixture(true);const response=await checklistRoutes(request(),db,'s');expect(bind.mock.calls).toEqual([['s','t'],['s','t']]);expect(await response?.json()).toMatchObject({items:[{done:true}]});});
 it('fails closed without DB',async()=>expect((await checklistRoutes(request(),undefined,'s'))?.status).toBe(503));
 it('rejects writes until sync contract exists',async()=>expect((await checklistRoutes(request('POST'),undefined,'s'))?.status).toBe(405));
});
