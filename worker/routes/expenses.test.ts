import {describe,it,expect} from 'vitest';
import {expenseRoutes} from './expenses';
import type {Database} from '../db/types';
const url='https://example.test/api/trips/t/expenses';
const db=(role:string):Database=>({prepare:()=>({bind:()=>({all:async<T>()=>({results:(role?[{id:'u',role}]:[]) as T[]})})})});
describe('expense access',()=>{it('blocks nonmembers',async()=>expect((await expenseRoutes(new Request(url),db(''),'s'))?.status).toBe(404));it('blocks viewer writes',async()=>expect((await expenseRoutes(new Request(url+'/e',{method:'PUT'}),db('viewer'),'s'))?.status).toBe(403));it('rejects invalid writes',async()=>expect((await expenseRoutes(new Request(url+'/e',{method:'PUT',headers:{'content-type':'application/json'},body:'{}'}),db('editor'),'s'))?.status).toBe(400));});
