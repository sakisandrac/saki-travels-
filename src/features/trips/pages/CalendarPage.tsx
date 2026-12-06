import {syncOutfitCalendar} from '../../closet/ClosetWear';
import {ItineraryPanel} from '../../itinerary/ItineraryPanel';
import {placesApi} from '../../places/api';
import type {SavedPlace} from '../../../../shared/types/places';
import type {DestinationRecord} from '../../../../shared/types/core';
import type {Itinerary} from '../../../../shared/types/itinerary';
import {PageHeading} from '../../../components/ui/PageHeading';
import {dayNotes} from '../../itinerary/dayNotes';
import {useState,useEffect,useCallback,useRef} from 'react';
import {Link} from 'react-router-dom';
import {ChevronLeft,ChevronRight,CalendarDays} from 'lucide-react';
import type {MemberTrip} from '../accountApi';
import {calendarEvents,shiftDate,useCalendarSnapshots} from '../calendarModel';
import {zonedDateTime} from '../dashboard';
const colors=['#a3446c','#78619a','#53785d','#97643e','#426e8a'];
const localToday=()=>zonedDateTime(new Date(),Intl.DateTimeFormat().resolvedOptions().timeZone).date;
const format=(date:string,options:Intl.DateTimeFormatOptions)=>new Intl.DateTimeFormat(undefined,{...options,timeZone:'UTC'}).format(new Date(date+'T00:00:00Z'));
export function CalendarPage({trips,scoped=false,closetAllowed=false}:{trips:MemberTrip[];scoped?:boolean;closetAllowed?:boolean}){
 const [date,setDate]=useState(()=>scoped&&trips[0]&&localToday()<trips[0].startDate?trips[0].startDate:localToday()),[view,setView]=useState<'month'|'week'|'day'>('month'),[tripFilter,setTripFilter]=useState('all'),[kind,setKind]=useState('all');
 const [looks,setLooks]=useState<{id:string;tripId:string;name:string;date:string;person?:string;calendarStatus?:'planned'|'worn';pieces:{id:string}[]}[]>([]),[looksError,setLooksError]=useState(false);
 const tripKey=JSON.stringify(trips.map(t=>t.id));
 useEffect(()=>{let active=true;setLooks([]);setLooksError(false);
  async function loadLooks(){
   try{await syncOutfitCalendar();}catch{if(active)setLooksError(true);}
   if(!active)return;
   const rows=await Promise.all((JSON.parse(tripKey) as string[]).map(async tripId=>{
    try{const r=await fetch('/api/closet/outfits?trip='+encodeURIComponent(tripId),{cache:'no-store'});if(!r.ok)throw Error();const d=await r.json();return d.outfits.map((o:{id:string;name:string;date:string;person?:string;calendarStatus?:'planned'|'worn';pieces:{id:string}[]})=>({...o,tripId}));}
    catch{if(active)setLooksError(true);return [];}
   }));
   if(active)setLooks(rows.flat());
  }
  if(closetAllowed)void loadLooks();
  return()=>{active=false;};
 },[tripKey,closetAllowed]);
 const {snapshots,failed,loading,retry}=useCalendarSnapshots(trips);
 const selected=trips.filter(t=>tripFilter==='all'||t.id===tripFilter);
 const visibleLooks=looks.filter(o=>selected.some(t=>t.id===o.tripId)&&(kind==='all'||kind==='outfit'));
 const events=snapshots.filter(s=>selected.some(t=>t.id===s.trip.id)).flatMap(calendarEvents).filter(e=>kind==='all'||e.kind===kind).sort((a,b)=>a.date.localeCompare(b.date)||(a.time||'99:99').localeCompare(b.time||'99:99'));
 const notes=snapshots.filter(s=>selected.some(t=>t.id===s.trip.id)).flatMap(s=>s.plans.flatMap(({destination,itinerary})=>itinerary.days.flatMap(day=>dayNotes(day).map((note,i)=>({id:s.trip.id+'/'+destination.id+'/'+day.id+'/'+i,date:day.date,city:destination.city,trip:s.trip.name,title:note.title,notes:note.notes,path:'/trips/'+encodeURIComponent(s.trip.id)+'/explore/'+encodeURIComponent(destination.id)+'?'+new URLSearchParams({date:day.date})})))));
 const destinationsFor=(tripId:string)=>{const s=snapshots.find(s=>s.trip.id===tripId);return s?.destinations??s?.plans.map(p=>p.destination)??[];};
 const dayDestinations=(tripId:string,d:string)=>destinationsFor(tripId).filter(p=>p.arrivalDate<=d&&p.departureDate>=d).sort((a,b)=>a.sortOrder-b.sortOrder);
 const color=(id:string)=>colors[Math.max(0,trips.findIndex(t=>t.id===id))%colors.length];
 const first=date.slice(0,7)+'-01',start=view==='month'?shiftDate(first,-new Date(first+'T00:00:00Z').getUTCDay()):shiftDate(date,-new Date(date+'T00:00:00Z').getUTCDay());
 const days=Array.from({length:view==='month'?42:7},(_,i)=>shiftDate(start,i));
 function move(n:number){if(view==='month'){const d=new Date(first+'T00:00:00Z');d.setUTCMonth(d.getUTCMonth()+n);setDate(d.toISOString().slice(0,10));}else setDate(shiftDate(date,n*(view==='week'?7:1)));}
 const [adding,setAdding]=useState<string|null>(null);
 const agendaDays=view==='week'?days:[date];
 return <section className="travel-calendar"><PageHeading title="Travel calendar" icon={CalendarDays}/>
 <div style={{display:'flex',flexWrap:'wrap',alignItems:'center',gap:6,margin:'6px 0 10px'}}>
 {!scoped&&<select aria-label="Adventure" style={{width:'auto',minWidth:0,flex:'1 1 120px',minHeight:40,padding:'6px 8px'}} value={tripFilter} onChange={e=>setTripFilter(e.target.value)}><option value="all">All adventures</option>{trips.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select>}
 <select aria-label="Event type" style={{width:'auto',minWidth:0,flex:'1 1 100px',minHeight:40,padding:'6px 8px'}} value={kind} onChange={e=>setKind(e.target.value)}>{['all','flight','hotel','transport','reservation','activity',...(closetAllowed?['outfit']:[])].map(k=><option key={k} value={k}>{k==='all'?'All events':k}</option>)}</select>
 <div className="calendar-tabs" style={{display:'flex',flex:'0 1 auto',gap:4,margin:0,width:'auto'}}>{(['month','week','day'] as const).map(v=><button key={v} style={{width:'auto',minHeight:40,padding:'6px 10px',textTransform:'capitalize'}} aria-pressed={view===v} onClick={()=>setView(v)}>{v}</button>)}</div></div>
 <div className={"calendar-layout calendar-layout-"+view}><div className="calendar-paper"><div className="calendar-heading"><button aria-label="Previous period" onClick={()=>move(-1)}><ChevronLeft/></button><h2>{format(date,{month:'long',year:'numeric',...(view==='day'?{day:'numeric'}:{})})}</h2><button aria-label="Next period" onClick={()=>move(1)}><ChevronRight/></button></div><button className="calendar-today" onClick={()=>setDate(localToday())}>Today</button>
 {view!=='day'&&<div className="calendar-grid">{['S','M','T','W','T','F','S'].map((d,i)=><span className="calendar-weekday" key={i}>{d}</span>)}{days.map(d=><button key={d} className="calendar-cell" aria-label={format(d,{dateStyle:'full'})} aria-pressed={date===d} data-outside={view==='month'&&d.slice(0,7)!==date.slice(0,7)} onClick={()=>setDate(d)}><span>{Number(d.slice(-2))}</span><span className="calendar-bars">{selected.filter(t=>t.startDate<=d&&t.endDate>=d).slice(0,3).map(t=><span key={t.id} style={{background:color(t.id)}}/>)}</span><span className="calendar-dots">{events.filter(e=>e.date===d).slice(0,4).map(e=><span key={e.id} style={{background:color(e.tripId)}}/>)}{visibleLooks.some(o=>o.date===d)&&<span style={{background:'#5489C7'}}/>}</span></button>)}</div>}
 <div className="calendar-legend">{selected.map(t=><span key={t.id}><i style={{background:color(t.id)}}/>{t.name}</span>)}</div></div>
 <div className="calendar-agenda-column">{looksError&&<p role="status">Some planned outfits could not be loaded.</p>}{loading&&<p role="status">Loading travel plans…</p>}{failed&&<p role="status">Some plans could not be loaded. <button onClick={retry}>Retry</button></p>}
 {agendaDays.map(d=><section className="calendar-agenda" key={d}><h2>{format(d,{weekday:'long',month:'long',day:'numeric'})}</h2>{selected.filter(t=>t.startDate<=d&&t.endDate>=d).map(t=><Link className="calendar-trip" key={t.id} to={'/trips/'+encodeURIComponent(t.id)} style={{borderLeftColor:color(t.id)}}>{dayDestinations(t.id,d).length?<span style={{display:'grid',gap:2}}><strong>{dayDestinations(t.id,d).map(p=>p.city).join(' → ')}</strong><small>{t.name}</small></span>:t.name}</Link>)}{events.filter(e=>e.date===d).map(e=><Link className="agenda-row" key={e.id} to={e.path}><span className="agenda-time">{e.time||'TBD'}</span><CalendarDays size={16}/><span><strong>{e.title}</strong><small>{[e.kind==='activity'?e.label:destinationsFor(e.tripId).find(p=>p.id===e.destinationId)?.city||e.tripName,e.kind==='activity'?null:e.label,e.zone].filter(Boolean).join(' · ')}</small></span><ChevronRight size={16}/></Link>)}{visibleLooks.filter(o=>o.date===d).map(o=><Link key={o.id} className="agenda-row" style={{display:'grid',gridTemplateColumns:'minmax(44px,auto) minmax(0,1fr) 16px',alignItems:'center',gap:10}} to={'/trips/'+encodeURIComponent(o.tripId)+'/lists?closetTab=outfits&outfitId='+encodeURIComponent(o.id)}><span className="agenda-time">Outfit</span><span style={{display:'grid',gridTemplateColumns:'minmax(0,1fr)',minWidth:0,gap:6}}><span style={{display:'flex',position:'static',gridColumn:'1',flexWrap:'wrap',gap:4,minWidth:0,width:'100%'}}> {o.pieces.slice(0,3).map(p=><img key={p.id} src={'/api/closet/items/'+p.id+'/photo'} alt="" style={{display:'block',position:'static',width:32,height:40,flex:'0 0 32px',objectFit:'contain'}} onError={e=>{e.currentTarget.style.display='none';}}/>)}</span><span style={{display:'block',position:'static',gridColumn:'1',minWidth:0,overflowWrap:'anywhere'}}><strong>{o.name||'Planned outfit'}</strong><small>{o.person||'Saki'} · {o.calendarStatus==='worn'?'Worn':'Planned'} · {o.pieces.length} pieces · {trips.find(t=>t.id===o.tripId)?.name}</small></span></span><ChevronRight size={16}/></Link>)}{Array.from(new Set(notes.filter(n=>n.date===d).map(n=>n.path))).map(path=><Link className="calendar-day-note" key={path} to={path} style={{display:'block',background:'#fff0d8',borderRadius:10,padding:'8px 10px',marginTop:8,overflowWrap:'anywhere',textDecoration:'none',color:'inherit',fontSize:'.875rem'}}><span style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8}}><strong>Little notes ♡</strong><ChevronRight size={16}/></span>{notes.filter(n=>n.date===d&&n.path===path).map(n=><div key={n.id} style={{marginTop:4,whiteSpace:'pre-wrap',lineHeight:1.35}}>• {n.title&&<strong>{n.title}</strong>}{n.title&&n.notes&&<br/>}{n.notes}</div>)}</Link>)}{selected.filter(t=>t.role!=='viewer').flatMap(t=>dayDestinations(t.id,d).map(destination=>{const key=t.id+'/'+destination.id+'/'+d;return <div key={key}><button type="button" className="quiet-action" style={{display:"flex",alignItems:"center",justifyContent:"center",margin:"8px auto 0",padding:"8px 12px",minHeight:44,background:"transparent",border:0,boxShadow:"none",color:"#a3446c",fontSize:".875rem",fontWeight:600}} aria-label={(adding===key?"Close planner for ":"Add to ")+destination.city+" on "+d} aria-expanded={adding===key} onClick={()=>setAdding(v=>v===key?null:key)}>{adding===key?'Close add form':'+ Add to day'+(dayDestinations(t.id,d).length>1?' · '+destination.city:'')}</button>{adding===key&&<CalendarDayEditor destination={destination} date={d} onRefresh={retry}/>}</div>;}))}{!loading&&!failed&&!notes.some(n=>n.date===d)&&!events.some(e=>e.date===d)&&!visibleLooks.some(o=>o.date===d)&&<p className="calendar-empty">A little room for spontaneity ♡</p>}</section>)}
 </div></div></section>;
}

function CalendarDayEditor({destination,date,onRefresh}:{destination:DestinationRecord;date:string;onRefresh:()=>void}){
 const [places,setPlaces]=useState<SavedPlace[]>([]),[error,setError]=useState(false);
 useEffect(()=>{let active=true;void placesApi(destination.id).load().then(p=>{if(active)setPlaces(p);},()=>{if(active)setError(true);});return()=>{active=false;};},[destination.id]);
 const previous=useRef<Itinerary|null>(null),refresh=useRef(onRefresh);
 refresh.current=onRefresh;
 const onItinerary=useCallback((data:Itinerary)=>{if(previous.current&&previous.current!==data)refresh.current();previous.current=data;},[]);
 return <div>{error&&<p role="alert">Unable to load saved places.</p>}<ItineraryPanel destination={{...destination,flag:'',notes:destination.notes??''}} initialDate={date} demo={false} currency={destination.currency} places={places} onPlaces={setPlaces} onItinerary={onItinerary} hideDateStrip hideBookings addOnly/></div>;
}
