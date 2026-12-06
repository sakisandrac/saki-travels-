import {useEffect,useState,useRef} from 'react';
import {Link} from 'react-router-dom';
import {ChevronLeft,ChevronRight,Shirt,Plus,X,Check} from 'lucide-react';
export const localDay=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
type Choice={id:string;name:string;person?:string;pieces?:{id:string}[]};
type Entry={id:string;day:string;status:'planned'|'worn';name:string;pieces:Choice[];tripId?:string;tripName?:string;person?:string;readOnly?:boolean};
type Trip={id:string;name:string;startDate:string;endDate:string;role:string};
function CalendarPiece({piece}:{piece:Choice}){
 const [missing,setMissing]=useState(false);
 return <div className="wear-piece" title={piece.name}>{missing?<span className="wear-piece-fallback"><Shirt size={22}/><small>{piece.name}</small></span>:<img src={'/api/closet/items/'+encodeURIComponent(piece.id)+'/photo'} alt={piece.name} loading="lazy" onError={()=>setMissing(true)}/>}</div>;
}
export type WearStats=Record<string,{count:number;last:string}>;
async function requireOk(r:Response,fallback:string){if(!r.ok){const body=await r.json().catch(()=>null);throw Error(body?.error||fallback);}return r;}
export async function syncOutfitCalendar(){
 await requireOk(await fetch('/api/closet/wear/sync',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}),'Unable to link existing outfit plans.');
}
export async function logWear(id:string,kind:'item'|'outfit',day=localDay(),status='worn',tripId?:string){
 await requireOk(await fetch('/api/closet/wear',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({day,status,[kind+'Id']:id,tripId})}),'Unable to log wear');
}
export function ClosetWear({items,onChange}:{items:Choice[];onChange:()=>Promise<void>}){
 const [day,setDay]=useState(localDay()),[month,setMonth]=useState(()=>new Date(new Date().getFullYear(),new Date().getMonth(),1)),[entries,setEntries]=useState<Entry[]>([]),[outfits,setOutfits]=useState<Choice[]>([]),[trips,setTrips]=useState<Trip[]>([]),[choice,setChoice]=useState(''),[tripChoice,setTripChoice]=useState('auto'),[status,setStatus]=useState('planned'),[error,setError]=useState(''),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true);
 const dialog=useRef<HTMLDialogElement>(null);
 const [pickerKind,setPickerKind]=useState<'outfit'|'item'>('outfit'),[person,setPerson]=useState('all'),[search,setSearch]=useState(''),[pickerError,setPickerError]=useState('');
 const itemMap=new Map(items.map(i=>[i.id,i]));
 const visibleChoices=(pickerKind==='outfit'?outfits:items).filter(o=>(person==='all'||(o.person||'Saki')===person)&&[o.name,...(o.pieces||[]).map(p=>itemMap.get(p.id)?.name||'')].join(' ').toLowerCase().includes(search.trim().toLowerCase()));
 function openPicker(){setChoice('');setTripChoice('auto');setStatus('planned');setSearch('');setPickerError('');dialog.current?.showModal();}
 async function savePicker(){setBusy(true);setPickerError('');try{const [kind,id]=choice.split(':');await logWear(id,kind==='outfit'?'outfit':'item',day,status,kind==='outfit'?selectedTrip:undefined);dialog.current?.close();await load();await onChange();}catch(e){setPickerError(e instanceof Error?e.message:'Unable to save');}finally{setBusy(false);}}
 async function load(){
  setLoading(true);
  try{
   // Explicit reconciliation request: reads never modify schedules.
   let syncError='';try{await syncOutfitCalendar();}catch{syncError='Some older outfit plans could not be linked to trips.';}
   const [a,b]=await Promise.all([fetch('/api/closet/wear',{cache:'no-store'}),fetch('/api/closet/outfits',{cache:'no-store'})]);
   if(!a.ok||!b.ok)throw Error('Unable to load calendar.');
   const data=await a.json();setEntries(data.entries);setTrips(data.trips||[]);setOutfits((await b.json()).outfits);
   if(syncError)setError(syncError);
  }catch(e){setError(e instanceof Error?e.message:'Unable to load calendar.');}finally{setLoading(false);}
 }
 useEffect(()=>{void load();},[]);
 async function action(fn:()=>Promise<void>){setBusy(true);setError('');try{await fn();await load();await onChange();}catch(e){setError(e instanceof Error?e.message:'Unable to save');}finally{setBusy(false);}}
 async function update(e:Entry,patch:Partial<Entry>,remove=false){
  await requireOk(await fetch('/api/closet/wear/'+encodeURIComponent(e.id),{method:remove?'DELETE':'PUT',headers:{'Content-Type':'application/json'},body:remove?undefined:JSON.stringify({...e,...patch})}),'Unable to update entry');
 }
 const matching=trips.filter(t=>t.role!=='viewer'&&t.startDate<=day&&day<=t.endDate);
 const outfitSelected=choice.startsWith('outfit:');
 const selectedTrip=matching.some(t=>t.id===tripChoice)?tripChoice:'auto';
 const start=month.getDay(),count=new Date(month.getFullYear(),month.getMonth()+1,0).getDate();
 return <section className="closet-wear"><div className="closet-month-nav"><button aria-label="Previous month" onClick={()=>setMonth(new Date(month.getFullYear(),month.getMonth()-1,1))}><ChevronLeft/></button><h2>{month.toLocaleDateString(undefined,{month:'long',year:'numeric'})}</h2><button aria-label="Next month" onClick={()=>setMonth(new Date(month.getFullYear(),month.getMonth()+1,1))}><ChevronRight/></button></div>{error&&<p role="alert">{error} <button type="button" disabled={busy||loading} onClick={()=>{setError('');void load();}}>Retry</button></p>}{loading&&<p role="status">Loading calendar…</p>}
 <div className="closet-calendar card">{['S','M','T','W','T','F','S'].map((d,i)=><small key={i}>{d}</small>)}{Array.from({length:start},(_,i)=><span key={'blank'+i}/>)}{Array.from({length:count},(_,i)=>{const date=localDay(new Date(month.getFullYear(),month.getMonth(),i+1)),matches=entries.filter(e=>e.day===date);return <button key={date} aria-pressed={date===day} onClick={()=>{setDay(date);setTripChoice('auto');}}>{i+1}<span>{matches.some(e=>e.status==='worn')&&<Shirt size={13} color="#5489c7"/>}{matches.some(e=>e.status==='planned')&&<Shirt size={13} color="#888"/>}</span></button>;})}</div><p><small>Blue: worn · Gray: planned</small></p>
 <h3>{day}</h3>{entries.filter(e=>e.day===day).map(e=><article className="card wear-entry" key={e.id}><div className="wear-piece-grid">{e.pieces.map(p=><CalendarPiece key={p.id} piece={p}/>)}</div><div className="wear-entry-meta"><strong>{e.person||'Outfit'} · {e.status==='worn'?'Worn':'Planned'}</strong><small>{e.pieces.length} {e.pieces.length===1?'piece':'pieces'}</small></div>{e.tripName&&<small><Link to={'/trips/'+encodeURIComponent(e.tripId!)+'/lists?closetTab=outfits&outfitId='+encodeURIComponent(e.id.replace(/^trip-plan-/,''))}>{e.tripName} · Travel outfit</Link>{e.readOnly?' · View only':''}</small>}<label className="wear-entry-date">Date<input type="date" value={e.day} disabled={busy||loading||e.readOnly} onChange={v=>{if(v.target.value)void action(async()=>{await update(e,{day:v.target.value});setDay(v.target.value);setMonth(new Date(v.target.value.slice(0,7)+'-01T12:00:00'));});}}/></label><div className="library-actions"><button disabled={busy||loading||e.readOnly} onClick={()=>void action(()=>update(e,{status:e.status==='planned'?'worn':'planned'}))}>{e.status==='planned'?'Mark worn':'Mark planned'}</button><button disabled={busy||loading||e.readOnly} onClick={()=>{if(window.confirm(e.tripId?'Remove this date from both calendars? The outfit stays in the travel closet.':'Remove this calendar entry?'))void action(()=>update(e,{},true));}}>Remove</button></div></article>)}
 <button type="button" className="wear-add-button" disabled={busy||loading} onClick={openPicker}><Plus size={18}/> Add to calendar</button>
 <dialog ref={dialog} className="wear-picker" aria-labelledby="wear-picker-title" onCancel={e=>{if(busy)e.preventDefault();}}>
 <form onSubmit={e=>{e.preventDefault();void savePicker();}} className="wear-picker-form">
 <header><div><h2 id="wear-picker-title">Add to calendar</h2><small>{new Date(day+'T12:00:00').toLocaleDateString(undefined,{dateStyle:'long'})}</small></div><button type="button" aria-label="Close" disabled={busy} onClick={()=>dialog.current?.close()}><X size={20}/></button></header>
 <div className="wear-picker-filters"><div className="wear-picker-tabs" aria-label="Person">{['all','Saki','Noah'].map(p=><button type="button" key={p} aria-pressed={person===p} onClick={()=>{setPerson(p);setChoice('');}}>{p==='all'?'All':p}</button>)}</div><div className="wear-picker-tabs" aria-label="Clothing type">{(['outfit','item'] as const).map(k=><button type="button" key={k} aria-pressed={pickerKind===k} onClick={()=>{setPickerKind(k);setChoice('');}}>{k==='outfit'?'Outfits':'Pieces'}</button>)}</div></div>
 <input type="search" aria-label="Search clothing or outfits" placeholder="Search…" value={search} onChange={e=>setSearch(e.target.value)}/>
 <div className="wear-picker-results">{visibleChoices.map(o=>{const value=pickerKind+':'+o.id,selected=choice===value,parts=pickerKind==='outfit'?(o.pieces||[]).map(p=>itemMap.get(p.id)||{id:p.id,name:'Removed clothing'}):[o];return <button type="button" key={value} className="wear-picker-card" aria-pressed={selected} onClick={()=>{setChoice(value);setTripChoice('auto');}}><div className="wear-piece-grid">{parts.map(p=><CalendarPiece key={p.id} piece={p}/>)}</div><span className="wear-picker-caption"><small>{pickerKind==='outfit'?(o.person||'Saki')+' · '+parts.length+' pieces':o.name}</small>{selected&&<Check size={16}/>}</span></button>;})}{!visibleChoices.length&&<p>No matching {pickerKind==='outfit'?'outfits':'pieces'}.</p>}</div>
 <footer><div className="wear-picker-tabs" aria-label="Status">{['planned','worn'].map(v=><button type="button" key={v} aria-pressed={status===v} onClick={()=>setStatus(v)}>{v==='planned'?'Planned':'Worn'}</button>)}</div>
 {outfitSelected&&matching.length===1&&<small>Also appears in {matching[0].name}'s travel calendar.</small>}
 {outfitSelected&&matching.length>1&&<label>Adventure<select required value={selectedTrip} onChange={e=>setTripChoice(e.target.value)}><option value="auto">Choose an adventure</option>{matching.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label>}
 {pickerError&&<p role="alert">{pickerError}</p>}<div className="wear-picker-actions"><button type="button" disabled={busy} onClick={()=>dialog.current?.close()}>Cancel</button><button className="library-save" disabled={busy||loading||!choice||(outfitSelected&&matching.length>1&&selectedTrip==='auto')}>{busy?'Saving…':'Add to calendar'}</button></div></footer></form></dialog></section>;
}
