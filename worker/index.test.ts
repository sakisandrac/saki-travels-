import { describe, it, expect, vi } from 'vitest';
import { createHandler } from './index';
import { authenticate } from './auth/access';
const env = { ACCESS_TEAM_DOMAIN: 'example.cloudflareaccess.com', ACCESS_AUD: 'example', ASSETS: { fetch: async () => new Response('demo') } };
const request = (path = '/api/me', init?: RequestInit) => new Request('https://example.test'+path, init);
describe('API authentication', () => {
  it('fails closed when unconfigured', async () => expect((await createHandler()(request(), {...env, ACCESS_AUD: ''})).status).toBe(503));
  it('rejects missing tokens', async () => expect((await createHandler()(request(),env)).status).toBe(401));
  it('rejects spoofed email headers', async () => expect((await createHandler()(request('/api/me',{headers:{'Cf-Access-Authenticated-User-Email':'fake@example.test'}}),env)).status).toBe(401));
  it('rejects malformed JWT', async () => expect(await authenticate(request('/api/me',{headers:{'Cf-Access-Jwt-Assertion':'not-a-jwt'}}),env)).toBeNull());
  it('returns verified identity without caching', async () => {
    const handler = createHandler(vi.fn(async()=>({subject:'id',email:'family@example.test'})));
    const response = await handler(request(),env);
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(await response.json()).toEqual({subject:'id',email:'family@example.test'});
  });
  it('allows planner and finance for the configured verified owner', async () => {
    const handler=createHandler(async()=>({subject:'id',email:'owner@example.test'}));
    expect((await handler(request('/api/planner/access'),env)).status).toBe(404);
    expect((await handler(request('/api/planner/access'),{...env,PLANNER_OWNER_EMAIL:'other@example.test'})).status).toBe(404);
    const response=await handler(request('/api/planner/access'),{...env,PLANNER_OWNER_EMAIL:'owner@example.test'});
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(await response.json()).toEqual({allowed:true,financeAllowed:true});
  });
  it('allows explicitly authorized household accounts into the shared closet but not finance or library',async()=>{
    const handler=createHandler(async()=>({subject:'household-id',email:'family@example.test'}));
    const config={...env,PLANNER_OWNER_EMAIL:'owner@example.test',HOUSEHOLD_CLOSET_EMAILS:' other@example.test, FAMILY@example.test '};
    const response=await handler(request('/api/planner/access'),config);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({allowed:true,financeAllowed:false});
    expect((await handler(request('/api/closet/items'),config)).status).toBe(503);
    expect((await handler(request('/api/finance/bills'),config)).status).toBe(404);
    expect((await handler(request('/api/library/overview'),config)).status).toBe(404);
    const guest=createHandler(async()=>({subject:'guest-id',email:'guest@example.test'}));
    expect((await guest(request('/api/planner/access'),config)).status).toBe(404);
    expect((await guest(request('/api/closet/items'),config)).status).toBe(404);
    expect((await handler(request('/api/planner/access'),{...config,PLANNER_OWNER_EMAIL:''})).status).toBe(404);
  });
  it('denies finance routes to nonowners before database access',async()=>{
    const handler=createHandler(async()=>({subject:'id',email:'other@example.test'}));
    expect((await handler(request('/api/finance/bills?month=2026-12'),{...env,PLANNER_OWNER_EMAIL:'owner@example.test'})).status).toBe(404);
    expect((await handler(request('/api/finance/bills?month=2026-12'),env)).status).toBe(404);
  });
  it('protects library routes and scopes counts to verified subject',async()=>{
    const bind=vi.fn((..._values:string[])=>({all:async<T>()=>({results:[{status:'reading',count:1}] as unknown as T[]})}));
    const db={prepare:vi.fn(()=>({bind}))};
    const handler=createHandler(async()=>({subject:'owner-id',email:'owner@example.test'}));
    const path='/api/library/overview';
    expect((await handler(request(path),{...env,LIBRARY_DB:db})).status).toBe(404);
    expect((await handler(request(path),{...env,PLANNER_OWNER_EMAIL:'other@example.test',LIBRARY_DB:db})).status).toBe(404);
    expect(bind).not.toHaveBeenCalled();
    expect((await handler(request(path),{...env,PLANNER_OWNER_EMAIL:'owner@example.test'})).status).toBe(503);
    const response=await handler(request(path),{...env,PLANNER_OWNER_EMAIL:'owner@example.test',LIBRARY_DB:db});
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(bind).toHaveBeenCalledWith('owner-id');
  });
  it('rejects unknown authenticated API routes', async () => expect((await createHandler(async()=>({subject:'id',email:'family@example.test'}))(request('/api/unknown'),env)).status).toBe(404));
  it('serves only demo static assets without API authentication', async () => expect(await (await createHandler()(request('/'),env)).text()).toBe('demo'));
});
