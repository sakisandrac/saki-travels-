import {describe,it,expect,vi} from 'vitest';
import {placeSearch} from './placeSearch';
import type {Database} from '../db/types';
const db=(allowed=true):Database=>({prepare:()=>({bind:()=>({all:async<T>()=>({results:(allowed?[{city:'Tokyo',country:'Japan'}]:[]) as T[]})})})});
const req=(q='Pokemon')=>new Request('https://example.test/api/destinations/d/place-search?q='+q);
describe('place search',()=>{
 it('rejects short queries',async()=>expect((await placeSearch(req('a'),db(),'s','key'))?.status).toBe(400));
 it('does not call provider for nonmembers',async()=>{const fetcher=vi.fn<typeof fetch>();expect((await placeSearch(req(),db(false),'s','key',fetcher))?.status).toBe(404);expect(fetcher).not.toHaveBeenCalled();});
 it('requires configured key',async()=>expect((await placeSearch(req(),db(),'s',undefined))?.status).toBe(503));
 it('normalizes valid results',async()=>{const fetcher=vi.fn<typeof fetch>().mockResolvedValue(Response.json({results:[{name:'Shop',formatted:'Tokyo',lat:35,lon:139},{formatted:'Bad',lat:100,lon:0}]}));const response=await placeSearch(req(),db(),'s','key',fetcher);expect((await response?.json() as {places:unknown[]}).places).toHaveLength(1);expect(String(fetcher.mock.calls[0][0])).toContain('Tokyo');});
 it('identifies rejected provider credentials',async()=>{const r=await placeSearch(req(),db(),'s','key',vi.fn<typeof fetch>().mockResolvedValue(new Response(null,{status:403})));expect(r?.status).toBe(502);expect((await r?.json() as {error:string}).error).toContain('API key');});
 it('trims configured key',async()=>{const fetcher=vi.fn<typeof fetch>().mockResolvedValue(Response.json({results:[]}));await placeSearch(req(),db(),'s',' key ',fetcher);expect(new URL(String(fetcher.mock.calls[0][0])).searchParams.get('apiKey')).toBe('key');});
 it('handles provider errors',async()=>expect((await placeSearch(req(),db(),'s','key',vi.fn<typeof fetch>().mockResolvedValue(new Response(null,{status:429}))))?.status).toBe(502));
});
