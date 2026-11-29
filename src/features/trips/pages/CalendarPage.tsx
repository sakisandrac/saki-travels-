import {PageHeading} from '../../../components/ui/PageHeading';
import {dayNotes} from '../../itinerary/dayNotes';
import {useState} from 'react';
import {Link} from 'react-router-dom';
import {ChevronLeft,ChevronRight,CalendarDays} from 'lucide-react';
import type {MemberTrip} from '../accountApi';
import {calendarEvents,shiftDate,useCalendarSnapshots} from '../calendarModel';
import {zonedDateTime} from '../dashboard';
const colors=['#a3446c','#78619a','#53785d','#97643e','#426e8a'];
const localToday=()=>zonedDateTime(new Date(),Intl.DateTimeFormat().resolvedOptions().timeZone).date;
const format=(date:string,options:Intl.DateTimeFormatOptions)=>new Intl.DateTimeFormat(undefined,{...options,timeZone:'UTC'}).format(new Date(date+'T00:00:00Z'));
export function CalendarPage({trips,scoped=false}:{trips:MemberTrip[];scoped?:boolean}){
 const [date,setDate]=useState(()=>scoped&&trips[0]&&localToday()<trips[0].startDate?trips[0].startDate:localToday()),[view,setView]=useState<'month'|'week'|'day'>('month'),[tripFilter,setTripFilter]=useState('all'),[kind,setKind]=useState('all');
 const {snapshots,failed,loading,retry}=useCalendarSnapshots(trips);
 const selected=trips.filter(t=>tripFilter==='all'||t.id===tripFilter);
 const events=snapshots.filter(s=>selected.some(t=>t.id===s.trip.id)).flatMap(calendarEvents).filter(e=>kind==='all'||e.kind===kind).sort((a,b)=>a.date.localeCompare(b.date)||(a.time||'99:99').localeCompare(b.time||'99:99'));
 const notes=snapshots.filter(s=>selected.some(t=>t.id===s.trip.id)).flatMap(s=>s.plans.flatMap(({destination,itinerary})=>itinerary.days.flatMap(day=>dayNotes(day).map((note,i)=>({id:s.trip.id+'/'+destination.id+'/'+day.id+'/'+i,date:day.date,city:destination.city,trip:s.trip.name,title:note.title,notes:note.notes,path:'/trips/'+encodeURIComponent(s.trip.id)+'/explore/'+encodeURIComponent(destination.id)+'?'+new URLSearchParams({date:day.date})})))));
 const color=(id:string)=>colors[Math.max(0,trips.findIndex(t=>t.id===id))%colors.length];
 const first=date.slice(0,7)+'-01',start=view==='month'?shiftDate(first,-new Date(first+'T00:00:00Z').getUTCDay()):shiftDate(date,-new Date(date+'T00:00:00Z').getUTCDay());
 const days=Array.from({length:view==='month'?42:7},(_,i)=>shiftDate(start,i));
 function move(n:number){if(view==='month'){const d=new Date(first+'T00:00:00Z');d.setUTCMonth(d.getUTCMonth()+n);setDate(d.toISOString().slice(0,10));}else setDate(shiftDate(date,n*(view==='week'?7:1)));}
 const agendaDays=view==='week'?days:[date];
 return <section className="travel-calendar"><PageHeading title="Travel calendar" icon={CalendarDays}/>
 <div className="calendar-controls">{!scoped&&<label>Adventure<select value={tripFilter} onChange={e=>setTripFilter(e.target.value)}><option value="all">All adventures</option>{trips.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label>}<label>Event type<select value={kind} onChange={e=>setKind(e.target.value)}>{['all','flight','hotel','transport','reservation','activity'].map(k=><option key={k} value={k}>{k==='all'?'All events':k}</option>)}</select></label></div>
 <div className="calendar-tabs">{(['month','week','day'] as const).map(v=><button key={v} aria-pressed={view===v} onClick={()=>setView(v)}>{v}</button>)}</div>
 <div className={"calendar-layout calendar-layout-"+view}><div className="calendar-paper"><div className="calendar-heading"><button aria-label="Previous period" onClick={()=>move(-1)}><ChevronLeft/></button><h2>{format(date,{month:'long',year:'numeric',...(view==='day'?{day:'numeric'}:{})})}</h2><button aria-label="Next period" onClick={()=>move(1)}><ChevronRight/></button></div><button className="calendar-today" onClick={()=>setDate(localToday())}>Today</button>
 {view!=='day'&&<div className="calendar-grid">{['S','M','T','W','T','F','S'].map((d,i)=><span className="calendar-weekday" key={i}>{d}</span>)}{days.map(d=><button key={d} className="calendar-cell" aria-label={format(d,{dateStyle:'full'})} aria-pressed={date===d} data-outside={view==='month'&&d.slice(0,7)!==date.slice(0,7)} onClick={()=>setDate(d)}><span>{Number(d.slice(-2))}</span><span className="calendar-bars">{selected.filter(t=>t.startDate<=d&&t.endDate>=d).slice(0,3).map(t=><span key={t.id} style={{background:color(t.id)}}/>)}</span><span className="calendar-dots">{events.filter(e=>e.date===d).slice(0,4).map(e=><span key={e.id} style={{background:color(e.tripId)}}/>)}</span></button>)}</div>}
 <div className="calendar-legend">{selected.map(t=><span key={t.id}><i style={{background:color(t.id)}}/>{t.name}</span>)}</div></div>
 <div className="calendar-agenda-column">{loading&&<p role="status">Loading travel plans…</p>}{failed&&<p role="status">Some plans could not be loaded. <button onClick={retry}>Retry</button></p>}
 {agendaDays.map(d=><section className="calendar-agenda" key={d}><h2>{format(d,{weekday:'long',month:'long',day:'numeric'})}</h2>{selected.filter(t=>t.startDate<=d&&t.endDate>=d).map(t=><Link className="calendar-trip" key={t.id} to={'/trips/'+encodeURIComponent(t.id)} style={{borderLeftColor:color(t.id)}}>{t.name}</Link>)}{events.filter(e=>e.date===d).map(e=><Link className="agenda-row" key={e.id} to={e.path}><span className="agenda-time">{e.time||'Anytime'}</span><CalendarDays size={16}/><span><strong>{e.title}</strong><small>{e.tripName} · {e.label} · {e.zone}</small></span><ChevronRight size={16}/></Link>)}{Array.from(new Set(notes.filter(n=>n.date===d).map(n=>n.path))).map(path=><Link className="calendar-day-note" key={path} to={path} style={{display:'block',background:'#fff0d8',borderRadius:10,padding:'8px 10px',marginTop:8,overflowWrap:'anywhere',textDecoration:'none',color:'inherit',fontSize:'.875rem'}}><span style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8}}><strong>Little notes ♡</strong><ChevronRight size={16}/></span>{notes.filter(n=>n.date===d&&n.path===path).map(n=><div key={n.id} style={{marginTop:4,whiteSpace:'pre-wrap',lineHeight:1.35}}>• {n.title&&<strong>{n.title}</strong>}{n.title&&n.notes&&<br/>}{n.notes}</div>)}</Link>)}{!loading&&!failed&&!notes.some(n=>n.date===d)&&!events.some(e=>e.date===d)&&<p className="calendar-empty">A little room for spontaneity ♡</p>}</section>)}
 </div></div></section>;
}
