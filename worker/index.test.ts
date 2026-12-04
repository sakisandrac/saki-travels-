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
  it('allows planner only for the configured verified owner', async () => {
    const handler=createHandler(async()=>({subject:'id',email:'owner@example.test'}));
    expect((await handler(request('/api/planner/access'),env)).status).toBe(404);
    expect((await handler(request('/api/planner/access'),{...env,PLANNER_OWNER_EMAIL:'other@example.test'})).status).toBe(404);
    const response=await handler(request('/api/planner/access'),{...env,PLANNER_OWNER_EMAIL:'owner@example.test'});
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(await response.json()).toEqual({allowed:true});
  });
  it('denies finance routes to nonowners before database access',async()=>{
    const handler=createHandler(async()=>({subject:'id',email:'other@example.test'}));
    expect((await handler(request('/api/finance/bills?month=2026-12'),{...env,PLANNER_OWNER_EMAIL:'owner@example.test'})).status).toBe(404);
    expect((await handler(request('/api/finance/bills?month=2026-12'),env)).status).toBe(404);
  });
  it('rejects unknown authenticated API routes', async () => expect((await createHandler(async()=>({subject:'id',email:'family@example.test'}))(request('/api/unknown'),env)).status).toBe(404));
  it('serves only demo static assets without API authentication', async () => expect(await (await createHandler()(request('/'),env)).text()).toBe('demo'));
});
