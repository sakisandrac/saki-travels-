import {describe,it,expect,vi} from 'vitest';
import {documentRoutes,type DocumentBucket} from './documents';
import type {Database} from '../db/types';
const url='https://example.test/api/trips/t/documents';
const db=(role:string):Database=>({prepare:()=>({bind:()=>({all:async<T>()=>({results:(role?[{id:'u',role}]:[]) as T[]})})})});
const bucket=():DocumentBucket=>({put:vi.fn(async()=>{}),get:vi.fn(async()=>null),delete:vi.fn(async()=>{})});
describe('document routes',()=>{it('fails closed without storage',async()=>expect((await documentRoutes(new Request(url),db('admin'),undefined,'s'))?.status).toBe(503));it('blocks nonmembers',async()=>{const b=bucket();expect((await documentRoutes(new Request(url+'/d'),db(''),b,'s'))?.status).toBe(404);expect(b.get).not.toHaveBeenCalled();});it('blocks viewer upload',async()=>{const b=bucket();expect((await documentRoutes(new Request(url,{method:'POST'}),db('viewer'),b,'s'))?.status).toBe(403);expect(b.put).not.toHaveBeenCalled();});it('rejects unsupported content',async()=>expect((await documentRoutes(new Request(url+'?name=x.svg',{method:'POST',headers:{'content-type':'image/svg+xml'},body:'<svg/>'}),db('editor'),bucket(),'s'))?.status).toBe(400));});
