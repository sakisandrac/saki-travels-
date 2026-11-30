import type {Database} from '../db/types';
import {json} from '../http';
import type {PlaceResult} from '../../shared/types/placeSearch';
export async function placeSearch(request:Request,db:Database|undefined,subject:string,key:string|undefined,fetcher:typeof fetch=(input,init)=>globalThis.fetch(input,init)):Promise<Response|null>{
 const url=new URL(request.url),match=/^\/api\/destinations\/([a-zA-Z0-9_-]{1,128})\/place-search$/.exec(url.pathname);
 if(!match)return null;
 if(request.method!=='GET')return json({error:'Method not allowed'},405);
 if(!db)return json({error:'Database unavailable'},503);
 const query=(url.searchParams.get('q')??'').trim();
 if(query.length<3||query.length>150)return json({error:'Enter 3–150 characters'},400);
 const {results}=await db.prepare("SELECT d.city,d.country FROM destinations d JOIN trips t ON t.id=d.trip_id JOIN trip_members m ON m.trip_id=t.id JOIN users u ON u.id=m.user_id WHERE d.id=? AND u.access_subject=? AND d.deleted_at IS NULL AND t.deleted_at IS NULL AND m.role IN ('admin','editor')").bind(match[1],subject).all<{city:string;country:string}>();
 if(!results.length)return json({error:'Not found'},404);
 key=key?.trim();
 if(!key)return json({error:'Place search not configured'},503);
 const endpoint=new URL('https://api.geoapify.com/v1/geocode/search');
 endpoint.search=new URLSearchParams({text:[query,results[0].city,results[0].country].join(', '),limit:'5',format:'json',lang:'en',apiKey:key}).toString();
 let stage='network';
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),15000);
 try{
 let current=endpoint;
 let response:Response;
 for(let hop=0;;hop++){
  response=await fetcher(current.toString(),{signal:controller.signal,redirect:'manual',headers:{Accept:'application/json'}});
  if(![301,302,303,307,308].includes(response.status))break;
  const location=response.headers.get('Location');
  if(!location||hop>=3){console.warn('Place search provider redirect missing or limit reached');return json({error:'Location provider redirect could not be completed.'},502);}
  const next=new URL(location,current);
  if(next.origin!==endpoint.origin||next.username||next.password){console.warn('Place search provider redirect blocked: unexpected origin');return json({error:'Location provider redirected to an unexpected host.'},502);}
  current=next;
 }
 stage='response';
 if(!response.ok){
 console.warn('Place search provider HTTP status',response.status);
 if(response.status===401||response.status===403)return json({error:'Location provider rejected the server API key. Check its permissions and restrictions.'},502);
 if(response.status===429)return json({error:'Location provider rate limit reached. Try again later.'},502);
 return json({error:'Location provider unavailable'},502);
 }
 stage='parse';
 const data=await response.json() as {results?:unknown[]};
 if(!Array.isArray(data?.results))return json({error:'Location provider returned an unexpected response.'},502);
 const places:PlaceResult[]=[];
 for(const raw of Array.isArray(data.results)?data.results.slice(0,5):[]){
 if(!raw||typeof raw!=='object')continue;
 const p=raw as {name?:unknown;formatted?:unknown;lat?:unknown;lon?:unknown;datasource?:{attribution?:unknown;raw?:Record<string,unknown>};categories?:unknown;result_type?:unknown;district?:unknown;suburb?:unknown;neighbourhood?:unknown;city?:unknown;place_id?:unknown;rank?:{confidence?:number}};
 if(typeof p.formatted!=='string'||!p.formatted.trim()||p.formatted.length>500||typeof p.lat!=='number'||!Number.isFinite(p.lat)||Math.abs(p.lat)>90||typeof p.lon!=='number'||!Number.isFinite(p.lon)||Math.abs(p.lon)>180)continue;
 const rawTags=p.datasource?.raw??{};
 const str=(v:unknown,max:number)=>typeof v==='string'?v.trim().slice(0,max):'';
 const tags=[...(Array.isArray(p.categories)?p.categories:[]),rawTags.tourism,rawTags.amenity,rawTags.shop,rawTags.leisure].filter(x=>typeof x==='string').join(' ').toLowerCase();
 const category= /cafe|coffee/.test(tags)?'cafe':/restaurant|fast_food|catering/.test(tags)?'restaurant':/shop|commercial/.test(tags)?'shopping':/cinema|arcade|amusement|entertainment/.test(tags)?'entertainment':/tourism|attraction|museum|viewpoint|tower/.test(tags)?'sightseeing':'other';
 const website=str(rawTags.website??rawTags['contact:website'],2000);
 places.push({category,neighborhood:str(p.neighbourhood??p.suburb??p.district??p.city,150),mapsUrl:'https://www.google.com/maps/search/?api=1&query='+p.lat+','+p.lon,websiteUrl:website.startsWith('https://')?website:'',openingHours:str(rawTags.opening_hours,1000),description:str(rawTags['description:en']??rawTags.description,1500),placeId:str(p.place_id,500),resultType:str(p.result_type,50),name:(typeof p.name==='string'&&p.name.trim()?p.name:query).slice(0,150),address:p.formatted,latitude:p.lat,longitude:p.lon,attribution:typeof p.datasource?.attribution==='string'?p.datasource.attribution.slice(0,500):'OpenStreetMap contributors'});
 }
 places.sort((a,b)=>Number(b.name.toLowerCase()===query.toLowerCase())-Number(a.name.toLowerCase()===query.toLowerCase()));
 return json({places});
 }catch(e){const message=e instanceof Error?e.message:'Unknown error';
 const diagnostic=/illegal invocation/i.test(message)?'Illegal invocation':/redirect/i.test(message)?'Redirect rejected':/network|connection|dns|tls|ssl/i.test(message)?'Network connection error':/abort/i.test(message)?'Request aborted':'Unclassified exception';
 console.warn('Place search provider request failed',stage,e instanceof Error?e.name:'UnknownError',diagnostic);return json({error:controller.signal.aborted?'Location provider timed out after 15 seconds.':stage==='parse'?'Location provider returned invalid JSON.':'Location provider connection failed. Check Worker logs for the request stage.'},502);}finally{clearTimeout(timer);}
}
