import {describe,it,expect,vi} from 'vitest';
import {bookingRoutes} from './bookings';
import type {Database} from '../db/types';
function fixture(role:string){const rows:unknown[][]=[role?[{id:'u',role}]:[],[]];const bind=vi.fn((..._v:string[])=>({all:async<T>()=>({results:(rows.shift()??[]) as T[]})}));const db:Database={prepare:()=>({bind})};return {db,bind};}
const url='https://example.test/api/trips/t/bookings';
describe('booking routes',()=>{it('hides nonmember trip',async()=>expect((await bookingRoutes(new Request(url),fixture('').db,'s'))?.status).toBe(404));it('allows viewer read',async()=>expect((await bookingRoutes(new Request(url),fixture('viewer').db,'s'))?.status).toBe(200));it('blocks viewer writes',async()=>expect((await bookingRoutes(new Request(url+'/b',{method:'PUT'}),fixture('viewer').db,'s'))?.status).toBe(403));it('rejects invalid write',async()=>expect((await bookingRoutes(new Request(url+'/b',{method:'PUT',headers:{'content-type':'application/json'},body:'{}'}),fixture('editor').db,'s'))?.status).toBe(400));});
