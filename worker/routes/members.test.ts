import {describe,it,expect} from 'vitest';
import {memberRoutes} from './members';
import type {Database} from '../db/types';
const url='https://example.test/api/trips/t/members';
const db=(allowed:boolean):Database=>({prepare:()=>({bind:()=>({all:async<T>()=>({results:(allowed?[{}]:[]) as T[]})})})});
describe('members',()=>{it('hides membership from nonadmins',async()=>expect((await memberRoutes(new Request(url),db(false),'s'))?.status).toBe(404));it('rejects admin grants',async()=>expect((await memberRoutes(new Request(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:'a@example.com',role:'admin'})}),db(true),'s'))?.status).toBe(400));it('requires database',async()=>expect((await memberRoutes(new Request(url),undefined,'s'))?.status).toBe(503));});
