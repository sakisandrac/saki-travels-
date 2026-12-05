import type {BookMetadata} from '../../src/features/library/metadata';
import {json} from '../http';
const str=(v:unknown,max=300)=>typeof v==='string'?v.slice(0,max):'';
const plain=(v:unknown)=>str(v,20000).replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim().slice(0,10000);
const cover=(v:unknown)=>{try{const u=new URL(str(v,2000));if(u.protocol==='http:')u.protocol='https:';return u.protocol==='https:'?u.href:'';}catch{return '';}};
const base=(source:string,key:string,title:string):BookMetadata=>({source,key,title,author:'',description:'',cover_url:'',isbn:'',format:'',series:'',volume:''});
async function read(url:string,init?:RequestInit){const r=await fetch(url,{...init,signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error('Provider unavailable');return r.json();}
export async function searchMetadata(request:Request){
 const u=new URL(request.url),q=(u.searchParams.get('q')||'').trim(),source=u.searchParams.get('source')||'all';
 if(request.method!=='GET')return json({error:'Method not allowed'},405);
 if(q.length<2||q.length>200||!['all','google','openlibrary','anilist'].includes(source))return json({error:'Invalid search'},400);
 const providers:Record<string,()=>Promise<BookMetadata[]>>={
 google:async()=>{const d=await read('https://www.googleapis.com/books/v1/volumes?maxResults=12&q='+encodeURIComponent(q));return (d.items||[]).map((x:any)=>{const v=x.volumeInfo||{};return {...base('Google Books',str(x.id),str(v.title)),author:str(v.authors?.join(', ')),description:plain(v.description),cover_url:cover(v.imageLinks?.thumbnail),isbn:str(v.industryIdentifiers?.find((i:any)=>i.type==='ISBN_13')?.identifier||v.industryIdentifiers?.[0]?.identifier,40)};});},
 openlibrary:async()=>{const d=await read('https://openlibrary.org/search.json?limit=12&fields=key,title,author_name,cover_i,isbn,first_sentence&q='+encodeURIComponent(q));return (d.docs||[]).map((v:any)=>({...base('Open Library',str(v.key),str(v.title)),author:str(v.author_name?.join(', ')),description:plain(v.first_sentence?.[0]),cover_url:Number.isInteger(v.cover_i)?'https://covers.openlibrary.org/b/id/'+v.cover_i+'-M.jpg':'',isbn:str(v.isbn?.[0],40)}));},
 anilist:async()=>{const d=await read('https://graphql.anilist.co',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({query:'query($q:String){Page(page:1,perPage:12){media(search:$q,type:MANGA,isAdult:false){id title{english romaji native} description(asHtml:false) coverImage{large} countryOfOrigin format staff(perPage:5){edges{role node{name{full}}}}}}}',variables:{q}})});if(d.errors)throw Error('Provider unavailable');return (d.data?.Page?.media||[]).map((v:any)=>({...base('AniList',String(v.id),str(v.title?.english||v.title?.romaji||v.title?.native)),author:str(v.staff?.edges?.filter((e:any)=>/story|author/i.test(e.role)).map((e:any)=>e.node?.name?.full).filter(Boolean).join(', ')),description:plain(v.description),cover_url:cover(v.coverImage?.large),format:v.format==='NOVEL'?'novel':v.countryOfOrigin==='KR'?'manhwa':'manga'}));}
 };
 const keys=source==='all'?Object.keys(providers):[source];const settled=await Promise.allSettled(keys.map(k=>providers[k]()));const results:BookMetadata[]=[],unavailable:string[]=[];settled.forEach((v,i)=>{if(v.status==='fulfilled')results.push(...v.value.filter(b=>b.title));else unavailable.push(keys[i]);});return json({results,unavailable},unavailable.length===keys.length?502:200);
}
