import {describe,it,expect,vi} from 'vitest';
import {checklistRoutes} from './checklists';
import type {Database} from '../db/types';
const item={id:'a',name:'Passport',category:'Essentials',owner:'Me',kind:'packing',quantity:1,location:'Purse',notes:'',done:false};
function fixture(role:string,success=true){
 const all=vi.fn().mockResolvedValueOnce({results:role?[{role}]:[]}).mockResolvedValueOnce({results:[]}).mockResolvedValueOnce({results:success?[{version:2}]:[]}).mockResolvedValue({results:[]});
 const bind=vi.fn((..._values:string[])=>({all}));const prepare=vi.fn((_sql:string)=>({bind}));const db:Database={prepare};return {db,all,bind,prepare};
}
const request=(baseVersion=1,record:unknown=item,deleted=false)=>new Request('https://example.com/api/trips/t/checklists',{method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':'mutation-a'},body:JSON.stringify({baseVersion,item:record,deleted})});
describe('checklist writes',()=>{
 it('rejects viewers',async()=>{const {db,all}=fixture('viewer');expect((await checklistRoutes(request(),db,'s'))?.status).toBe(403);expect(all).toHaveBeenCalledTimes(1);});
 it('rejects nonmembers',async()=>{const {db}=fixture('');expect((await checklistRoutes(request(),db,'s'))?.status).toBe(404);});
 it('validates before querying',async()=>{const {db,all}=fixture('editor');expect((await checklistRoutes(request(1,{...item,quantity:0}),db,'s'))?.status).toBe(400);expect(all).not.toHaveBeenCalled();});
 it('creates new items',async()=>{const {db}=fixture('admin');expect((await checklistRoutes(request(0),db,'s'))?.status).toBe(201);});
 it('checks version and membership in update',async()=>{const {db,prepare,bind}=fixture('editor');expect((await checklistRoutes(request(),db,'s'))?.status).toBe(200);expect(prepare.mock.calls[2][0]).toContain('version=CAST');expect(bind.mock.calls[2].slice(-8)).toEqual(['t','a','1','t','s','mutation-a','s','t']);});
 it('reports stale writes as conflict',async()=>{const {db}=fixture('editor',false);expect((await checklistRoutes(request(),db,'s'))?.status).toBe(409);});
 it('supports soft deletion',async()=>{const {db,prepare}=fixture('editor');expect((await checklistRoutes(request(1,item,true),db,'s'))?.status).toBe(200);expect(prepare.mock.calls[2][0]).toContain('deleted_at=CASE');});
});
