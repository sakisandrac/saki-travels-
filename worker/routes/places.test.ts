import {describe,it,expect,vi} from 'vitest';
import {placeRoutes} from './places';
import type {Database} from '../db/types';
const place={name:'Cafe',category:'cafe',neighborhood:'',address:'',localAddress:'',latitude:null,longitude:null,mapsUrl:'',websiteUrl:'',openingHours:'',priority:'normal',status:'want',notes:'',baseVersion:0,deleted:false};
function fixture(role='editor',saved=true){const rows:unknown[][]=[role?[{id:'u',role}]:[],saved?[{version:1}]:[]];const all=async<T>():Promise<{results:T[]}>=>({results:(rows.shift()??[]) as T[]});const bind=vi.fn((..._values:string[])=>({all}));const prepare=vi.fn((_sql:string)=>({bind}));const db:Database={prepare};return {db,prepare};}
const request=(v:unknown=place)=>new Request('https://example.test/api/destinations/d/places/p',{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify(v)});
describe('saved places',()=>{
 it('creates a place',async()=>expect((await placeRoutes(request(),fixture().db,'s'))?.status).toBe(201));
 it('rejects invalid coordinates',async()=>expect((await placeRoutes(request({...place,latitude:91,longitude:0}),fixture().db,'s'))?.status).toBe(400));
 it('requires both coordinates',async()=>expect((await placeRoutes(request({...place,latitude:0}),fixture().db,'s'))?.status).toBe(400));
 it('rejects unsafe links',async()=>expect((await placeRoutes(request({...place,mapsUrl:'javascript:alert(1)'}),fixture().db,'s'))?.status).toBe(400));
 it('rejects viewer writes',async()=>expect((await placeRoutes(request(),fixture('viewer').db,'s'))?.status).toBe(403));
 it('hides nonmember destinations',async()=>expect((await placeRoutes(request(),fixture('').db,'s'))?.status).toBe(404));
 it('returns stale version conflict',async()=>expect((await placeRoutes(request({...place,baseVersion:1}),fixture('editor',false).db,'s'))?.status).toBe(409));
 it('soft deletes',async()=>{const {db,prepare}=fixture();expect((await placeRoutes(request({...place,baseVersion:1,deleted:true}),db,'s'))?.status).toBe(200);expect(prepare.mock.calls[1][0]).toContain('SET deleted_at=');});
 it('lists places for viewers',async()=>expect((await placeRoutes(new Request('https://example.test/api/destinations/d/places'),fixture('viewer').db,'s'))?.status).toBe(200));
});
