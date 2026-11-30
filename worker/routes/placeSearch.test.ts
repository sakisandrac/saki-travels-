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

describe('Wikimedia enrichment',()=>{
 const details=()=>new Request('https://example.test/api/destinations/d/place-search?id=abcdef1234&name=Tokyo+Tower&lat=35.6584491&lon=139.745536');
 const geo=()=>Response.json({features:[{properties:{feature_type:'details',wiki_and_media:{wikipedia:'en:Tokyo Tower'}}}]});
 const article=()=>Response.json({query:{pages:[{title:'Tokyo Tower',extract:'A tower in Tokyo.',pageimage:'Tower.jpg'}]}});
 const photo=()=>Response.json({query:{pages:[{imageinfo:[{thumburl:'https://upload.wikimedia.org/tower.jpg',descriptionurl:'https://commons.wikimedia.org/wiki/File:Tower.jpg',extmetadata:{Artist:{value:'Photographer'},LicenseShortName:{value:'CC BY-SA 4.0'},LicenseUrl:{value:'https://creativecommons.org/licenses/by-sa/4.0/'}}}]}]}});
 it('follows approved redirects and returns sourced description and image',async()=>{
 const fetcher=vi.fn<typeof fetch>().mockResolvedValueOnce(geo()).mockResolvedValueOnce(new Response(null,{status:302,headers:{Location:'/w/api.php?redirected=1'}})).mockResolvedValueOnce(article()).mockResolvedValueOnce(photo());
 const r=await placeSearch(details(),db(),'s','key',fetcher);
 const data=await r?.json() as {details:{description:string;imageUrl:string;imageAttribution:string}};
 expect(data.details.description).toBe('A tower in Tokyo.');
 expect(data.details).toHaveProperty('descriptionAttribution',expect.stringContaining('Wikipedia contributors'));
 expect(data.details.imageUrl).toBe('https://upload.wikimedia.org/tower.jpg');
 expect(data.details.imageAttribution).toContain('CC BY-SA');
 expect(fetcher.mock.calls[1][1]?.redirect).toBe('manual');
 });
 it('blocks redirects outside approved hosts',async()=>{
 const fetcher=vi.fn<typeof fetch>().mockResolvedValueOnce(geo()).mockResolvedValueOnce(new Response(null,{status:302,headers:{Location:'https://example.org/api'}}));
 const r=await placeSearch(details(),db(),'s','key',fetcher);
 expect(r?.status).toBe(200);expect(fetcher).toHaveBeenCalledTimes(2);
 });
 it('preserves place details when Wikimedia times out',async()=>{
 vi.useFakeTimers();
 try{
 const fetcher=vi.fn<typeof fetch>().mockResolvedValueOnce(geo()).mockImplementationOnce((_input,init)=>new Promise((_resolve,reject)=>init?.signal?.addEventListener('abort',()=>reject(new Error('aborted')),{once:true})));
 const pending=placeSearch(details(),db(),'s','key',fetcher);
 await vi.advanceTimersByTimeAsync(12001);
 expect((await pending)?.status).toBe(200);
 }finally{vi.useRealTimers();}
 });
});
