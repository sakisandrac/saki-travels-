import type {Database} from '../db/types';
import {json} from '../http';
import type {PlaceResult} from '../../shared/types/placeSearch';
export async function placeSearch(request:Request,db:Database|undefined,subject:string,key:string|undefined,fetcher:typeof fetch=(input,init)=>globalThis.fetch(input,init)):Promise<Response|null>{
 const url=new URL(request.url),match=/^\/api\/destinations\/([a-zA-Z0-9_-]{1,128})\/place-search$/.exec(url.pathname);
 if(!match)return null;
 if(request.method!=='GET')return json({error:'Method not allowed'},405);
 if(!db)return json({error:'Database unavailable'},503);
 const id=url.searchParams.get('id');
 const query=(url.searchParams.get('q')??'').trim();
 const selectedName=(url.searchParams.get('name')??'').trim().slice(0,150),lat=Number(url.searchParams.get('lat')),lon=Number(url.searchParams.get('lon'));
 const hasCoordinates=url.searchParams.has('lat')&&url.searchParams.has('lon')&&Number.isFinite(lat)&&Number.isFinite(lon)&&Math.abs(lat)<=90&&Math.abs(lon)<=180;
 if(id!==null?!/^[a-zA-Z0-9_-]{1,500}$/.test(id):query.length<3||query.length>150)return json({error:'Enter 3–150 characters'},400);
 const {results}=await db.prepare("SELECT d.city,d.country FROM destinations d JOIN trips t ON t.id=d.trip_id JOIN trip_members m ON m.trip_id=t.id JOIN users u ON u.id=m.user_id WHERE d.id=? AND u.access_subject=? AND d.deleted_at IS NULL AND t.deleted_at IS NULL AND m.role IN ('admin','editor')").bind(match[1],subject).all<{city:string;country:string}>();
 if(!results.length)return json({error:'Not found'},404);
 key=key?.trim();
 if(!key)return json({error:'Place search not configured'},503);
 const endpoint=new URL(id?'https://api.geoapify.com/v2/place-details':'https://api.geoapify.com/v1/geocode/search');
 endpoint.search=new URLSearchParams(id?{id,features:'details',lang:'en',apiKey:key}:{text:[query,results[0].city,results[0].country].join(', '),limit:'5',format:'json',lang:'en',apiKey:key}).toString();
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
 if(!response.ok&&!id){
 console.warn('Place search provider HTTP status',response.status);
 if(response.status===401||response.status===403)return json({error:'Location provider rejected the server API key. Check its permissions and restrictions.'},502);
 if(response.status===429)return json({error:'Location provider rate limit reached. Try again later.'},502);
 return json({error:'Location provider unavailable'},502);
 }
 stage='parse';
 if(id){
 const data=(response.ok?await response.json().catch(()=>({})): {}) as {features?:{properties?:Record<string,unknown>}[]};
 const p=data.features?.find(f=>f.properties?.feature_type==='details')?.properties??data.features?.[0]?.properties??{};
 console.info('Place details provider',{status:response.status,featureCount:data.features?.length??0});
 const str=(v:unknown,max:number)=>typeof v==='string'?v.trim().slice(0,max):'';
 const obj=(v:unknown):Record<string,unknown>=>v&&typeof v==='object'?v as Record<string,unknown>:{};
 const first=(...v:unknown[])=>v.map(x=>str(x,1200)).find(Boolean)??'';
 const raw=obj(obj(p.datasource).raw),international=obj(p.description_international),wiki=obj(p.wiki_and_media);
 let description=first(international.en,p['description:en'],raw['description:en'],p.description,raw.description,p.description_international,raw['short_description:en'],raw.short_description);
 let descriptionAttribution=description?'Geoapify / OpenStreetMap contributors — https://www.openstreetmap.org/copyright':'';
 let imageUrl='',imageAttribution='';
 const api=async(host:string,params:Record<string,string>)=>{
 const u=new URL('https://'+host+'/w/api.php');u.search=new URLSearchParams({...params,format:'json',formatversion:'2'}).toString();
 const timeout=new AbortController();
 const timer=setTimeout(()=>timeout.abort(),12000);
 try{
 let current=u;
 for(let hop=0;hop<=3;hop++){
 const res=await fetcher(current.toString(),{signal:timeout.signal,redirect:'manual',headers:{Accept:'application/json','User-Agent':'SakiTravels/1.0 (https://github.com/sakisandrac/saki-travels-)'}});
 console.info('Place enrichment provider',host,params.action,res.status);
 if(![301,302,303,307,308].includes(res.status))return res.ok?obj(await res.json()):{};
 const location=res.headers.get('Location');
 if(!location||hop===3)throw new Error('Redirect missing or limit reached');
 const next=new URL(location,current);
 if(next.protocol!=='https:'||next.username||next.password||next.port||!['www.wikidata.org','wikidata.org','en.wikipedia.org','commons.wikimedia.org'].includes(next.hostname))throw new Error('Redirect host blocked');
 current=next;
 }
 return {};
 }catch(e){
 const message=e instanceof Error?e.message:'Unknown error';
 const reason=timeout.signal.aborted?'Timeout':/redirect/i.test(message)?'Redirect error':/illegal invocation/i.test(message)?'Illegal invocation':/network|connection|dns|tls|ssl|fetch/i.test(message)?'Network error':'Other error';
 console.warn('Place enrichment request failed',host,params.action,{reason,type:e instanceof Error?e.name:'Unknown',message:message.replace(/https?:\/\/[^\s]+/gi,'[URL]').slice(0,200)});
 return {};
 }finally{clearTimeout(timer);}

 };
 const article=first(wiki.wikipedia,raw.wikipedia,p.wikipedia);
 let title=/^en:(.+)$/.exec(article)?.[1]??'';
 try{const u=new URL(article);if(u.hostname==='en.wikipedia.org'&&u.pathname.startsWith('/wiki/'))title=decodeURIComponent(u.pathname.slice(6));}catch{}
 const qid=first(wiki.wikidata,raw.wikidata,p.wikidata);
 let file=first(wiki.image,raw.image,p.image),wikiFile='';
 const candidatesFromClaims:string[]=[];
 try{
 if(/^Q[0-9]+$/.test(qid)&&(!title||!description||!file)){
 const d=await api('www.wikidata.org',{action:'wbgetentities',ids:qid,props:'sitelinks|descriptions|claims',languages:'en',sitefilter:'enwiki'});
 const entity=obj(obj(d.entities)[qid]);
 title=title||first(obj(obj(entity.sitelinks).enwiki).title);
 if(!description){const value=first(obj(obj(entity.descriptions).en).value);if(value)description=value;}
 const claims=obj(entity.claims).P18;
 if(Array.isArray(claims))for(const claim of claims.slice(0,3)){const value=first(obj(obj(obj(claim).mainsnak).datavalue).value);if(value)candidatesFromClaims.push(value);}
 }
 if(!title&&selectedName&&hasCoordinates&&(!description||!file)){
 const d=await api('en.wikipedia.org',{action:'query',generator:'geosearch',ggscoord:lat+'|'+lon,ggsradius:'1000',ggslimit:'50',prop:'coordinates|pageprops'});
 const pages=obj(d.query).pages;
 const normalize=(v:unknown)=>first(v).normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
 const candidates=Array.isArray(pages)?pages.map(obj).filter(page=>normalize(page.title)===normalize(selectedName)&&!('disambiguation' in obj(page.pageprops))):[];
 if(candidates.length===1)title=first(candidates[0].title);
 console.info('Place geographic Wikipedia match',{matched:!!title,candidates:candidates.length});
 }
 if(title){
 const d=await api('en.wikipedia.org',{action:'query',prop:'extracts|pageimages',exintro:'1',explaintext:'1',exchars:'650',piprop:'name',pilicense:'free',titles:title,redirects:'1'});
 const pages=obj(d.query).pages,page=obj(Array.isArray(pages)?pages[0]:undefined);
 if(first(page.extract)){description=str(page.extract,650);descriptionAttribution='Wikipedia contributors — https://en.wikipedia.org/wiki/'+encodeURIComponent(first(page.title,title).replace(/ /g,'_'))+' (CC BY-SA 4.0: https://creativecommons.org/licenses/by-sa/4.0/; excerpt)';}
 wikiFile=first(page.pageimage);
 }
 const commons=first(wiki.wikimedia_commons,raw.wikimedia_commons);
 const files=[file,...candidatesFromClaims,wikiFile,/^File:/i.test(commons)?commons:''];
 const normalized=new Set<string>();
 for(let candidate of files){
 if(!candidate)continue;
 try{const u=new URL(candidate);candidate=u.hostname==='commons.wikimedia.org'&&u.pathname.includes('/wiki/File:')?decodeURIComponent(u.pathname.split('/wiki/')[1]):u.hostname==='upload.wikimedia.org'?decodeURIComponent(u.pathname.split('/').pop()??''):'';}catch{}
 candidate=candidate.replace(/^File:/i,'').replace(/_/g,' ').trim();
 if(candidate)normalized.add('File:'+candidate);
 }
 if(normalized.size){
 const d=await api('commons.wikimedia.org',{action:'query',titles:[...normalized].slice(0,5).join('|'),redirects:'1',prop:'imageinfo',iiprop:'url|extmetadata',iiurlwidth:'160'});
 const pages=obj(d.query).pages;
 for(const entry of Array.isArray(pages)?pages:[]){
 const page=obj(entry),infos=page.imageinfo,info=obj(Array.isArray(infos)?infos[0]:undefined),meta=obj(info.extmetadata);
 const clean=(v:unknown)=>first(obj(v).value).replace(/<[^>]*>/g,'').slice(0,500);
 const license=clean(meta.LicenseShortName),artist=clean(meta.Artist)||clean(meta.Credit),url=first(info.thumburl,info.url),source=first(info.descriptionurl),licenseUrl=clean(meta.LicenseUrl);
 const publicDomain=/^(CC0|Public domain)$/i.test(license);
 const allowed=publicDomain||/^CC BY(?:-SA)? [0-9.]+$/i.test(license);
 console.info('Place image candidate',{hasImageInfo:!!infos,hasUrl:!!url,hasArtist:!!artist,license,allowed,missing:!!page.missing});
 if(url.startsWith('https://upload.wikimedia.org/')&&allowed&&(artist||publicDomain)&&source&&(publicDomain||licenseUrl)){
 imageUrl=url;imageAttribution=[artist,license,licenseUrl,source].filter(Boolean).join(' · ');break;
 }
 }
 }

 }catch{console.warn('Place media fallback unavailable');}
 console.info('Place details enrichment', {description:!!description,image:!!imageUrl,wikipedia:!!title,wikidata:!!qid});
 const tags=Array.isArray(p.categories)?p.categories.join(' ').toLowerCase():'';
 const category=/cafe|coffee/.test(tags)?'cafe':/restaurant|fast_food|food_court/.test(tags)?'restaurant':/entertainment|cinema|arcade|amusement/.test(tags)?'entertainment':/commercial|shopping/.test(tags)?'shopping':/tourism|attraction|museum|viewpoint/.test(tags)?'sightseeing':undefined;
 const website=str(p.website,2000);
 return json({details:{descriptionAttribution,imageUrl:imageUrl||undefined,imageAttribution:imageAttribution||undefined,description:description||undefined,category,neighborhood:str(p.neighbourhood??p.suburb??p.district??p.city,150)||undefined,websiteUrl:/^https?:\/\//i.test(website)?website:undefined,openingHours:str(p.opening_hours,1000)||undefined}});
 }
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
