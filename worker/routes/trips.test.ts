import { describe, it, expect, vi } from 'vitest';
import { tripRoutes } from './trips';
import { createHandler } from '../index';
import type { Database } from '../db/types';
const req = (path='/api/trips', method='GET') => new Request('https://example.test'+path,{method});
function fakeDb(rows: unknown[][]) {
  const bind = vi.fn((..._values: string[]) => ({all: async <T>()=>({results:(rows.shift() ?? []) as T[]})}));
  const prepare = vi.fn((_sql: string)=>({bind}));
  return {db:{prepare} satisfies Database,prepare,bind};
}
describe('trip routes',()=>{
  it('returns 503 without binding',async()=>expect((await tripRoutes(req(),undefined,'s1'))?.status).toBe(503));
  it('rejects writes',async()=>expect((await tripRoutes(req('/api/trips','POST'),undefined,'s1'))?.status).toBe(405));
  it('lists trips using verified subject',async()=>{
    const {db,bind}=fakeDb([[{id:'t1',role:'viewer'}]]);
    expect(await (await tripRoutes(req(),db,'s1'))?.json()).toEqual({trips:[{id:'t1',role:'viewer'}]});
    expect(bind).toHaveBeenCalledWith('s1');
  });
  it('hides nonmember trips',async()=>{
    const {db,prepare}=fakeDb([[]]);
    expect((await tripRoutes(req('/api/trips/t2/destinations'),db,'s1'))?.status).toBe(404);
    expect(prepare).toHaveBeenCalledTimes(1);
  });
  it('scopes destination query to subject and trip',async()=>{
    const {db,bind}=fakeDb([[{role:'viewer'}],[{id:'d1'}]]);
    expect(await (await tripRoutes(req('/api/trips/t1/destinations'),db,'s1'))?.json()).toEqual({destinations:[{id:'d1'}]});
    expect(bind).toHaveBeenNthCalledWith(1,'s1','t1');
    expect(bind).toHaveBeenNthCalledWith(2,'s1','t1');
  });
  it('ignores unrelated routes',async()=>expect(await tripRoutes(req('/api/other'),undefined,'s1')).toBeNull());
  it('does not query database before authentication',async()=>{
    const {db,prepare}=fakeDb([]);
    const response=await createHandler(async()=>null)(req(),{DB:db,ACCESS_TEAM_DOMAIN:'example.cloudflareaccess.com',ACCESS_AUD:'aud',ASSETS:{fetch:async()=>new Response()}});
    expect(response.status).toBe(401);
    expect(prepare).not.toHaveBeenCalled();
  });
  it('returns generic errors on database failure',async()=>{
    const response=await createHandler(async()=>({subject:'s1',email:'demo@example.test'}))(req(),{DB:{prepare(){throw new Error('private details');}},ACCESS_TEAM_DOMAIN:'example.cloudflareaccess.com',ACCESS_AUD:'aud',ASSETS:{fetch:async()=>new Response()}});
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({error:'Internal server error'});
  });
});
