import {MapPin,Camera,ShoppingBag,Utensils,Coffee,Gamepad2,ChevronRight} from 'lucide-react';
import {useOnline} from '../../offline/connectivity';
import {useState,useRef,useEffect,type FormEvent} from 'react';
import type {PlaceResult} from '../../../shared/types/placeSearch';
export function PlaceSearch({destinationId,demo,onSelect}:{destinationId:string;demo:boolean;onSelect:(p:PlaceResult)=>void}){
 const online=useOnline();
 const [query,setQuery]=useState(''),[results,setResults]=useState<PlaceResult[]>([]),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const controller=useRef<AbortController|null>(null);
 useEffect(()=>()=>controller.current?.abort(),[]);
 async function search(e:FormEvent){e.preventDefault();if((!demo&&!online)||busy||query.trim().length<3)return;setBusy(true);setResults([]);setMessage('');const c=new AbortController();controller.current=c;
 try{if(demo){setResults([{name:query.trim(),address:'Fictional demo address',latitude:35.01,longitude:135.77,attribution:'Demo data'}]);return;}
 const response=await fetch('/api/destinations/'+encodeURIComponent(destinationId)+'/place-search?q='+encodeURIComponent(query.trim()),{signal:c.signal,credentials:'same-origin',cache:'no-store',redirect:'error'});
 if(!response.ok){const detail=await response.json().catch(()=>null) as {error?:unknown}|null;throw new Error((typeof detail?.error==='string'?detail.error:'Search unavailable (HTTP '+response.status+').')+' You can enter a place manually.');}
 const data=await response.json() as {places:PlaceResult[]};if(!Array.isArray(data.places))throw new Error('Invalid response');setResults(data.places);if(!data.places.length)setMessage('No matches. Try another name or enter manually.');
 }catch(err){if(!c.signal.aborted)setMessage(err instanceof Error?err.message:'Search unavailable');}finally{if(!c.signal.aborted)setBusy(false);}
 }
 async function select(p:PlaceResult){
 if(busy)return;
 setBusy(true);setMessage('');const c=new AbortController();controller.current=c;
 let selected=p;
 try{if(!demo&&p.placeId&&online){const response=await fetch('/api/destinations/'+encodeURIComponent(destinationId)+'/place-search?id='+encodeURIComponent(p.placeId)+'&name='+encodeURIComponent(p.name)+'&lat='+encodeURIComponent(String(p.latitude))+'&lon='+encodeURIComponent(String(p.longitude)),{signal:c.signal,credentials:'same-origin',cache:'no-store',redirect:'error'});if(response.ok){const data=await response.json() as {details?:Partial<PlaceResult>};if(data.details)selected={...p,...Object.fromEntries(Object.entries(data.details).filter(([,v])=>v!==undefined&&v!==''))};}}}catch{/* Basic search data remains usable. */}finally{if(!c.signal.aborted){setBusy(false);setResults([]);onSelect(selected);}}
 }
 return <section><form className="editor-form" onSubmit={search}><label>Find a place<input value={query} onChange={e=>setQuery(e.target.value)} maxLength={150} placeholder="Place name or address"/></label><button disabled={(!demo&&!online)||busy||query.trim().length<3}>{busy?(results.length?'Loading place details…':'Searching…'):'Search'}</button></form>{!demo&&!online&&<p role="status">Place search requires internet. Enter the address manually.</p>}{message&&<p role="status">{message}</p>}{results.length>0&&<div style={{display:'grid',gap:6,margin:'8px 0'}}><small>{results.length} results</small>{results.map((p,i)=>{const Icon=({shopping:ShoppingBag,restaurant:Utensils,cafe:Coffee,entertainment:Gamepad2,sightseeing:Camera,other:MapPin})[p.category??'other'];return <button key={i} type="button" disabled={busy} onClick={()=>void select(p)} style={{display:'flex',alignItems:'center',gap:10,textAlign:'left',background:'white',padding:12,borderRadius:12,color:'inherit'}}><Icon size={22} style={{flexShrink:0,color:'#a3446c'}}/><span style={{flex:1,minWidth:0,overflowWrap:'anywhere'}}><strong>{p.name}</strong><small style={{display:'block'}}>{[p.category==='other'?p.resultType:p.category,p.neighborhood].filter(Boolean).join(' · ')}</small><small style={{display:'block',fontWeight:400}}>{p.address}</small></span><ChevronRight size={18}/></button>})}<small>{Array.from(new Set(results.map(p=>p.attribution))).join(' · ')}</small></div>}{!demo&&<small>Powered by <a href="https://www.geoapify.com/">Geoapify</a> · <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>. Search text is sent to Geoapify.</small>}</section>;
}
