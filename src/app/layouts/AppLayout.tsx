import {useState} from 'react';
import {formatDate} from '../../lib/dates';
import {useOnline} from '../../offline/connectivity';
import { Heart, Settings, LayoutGrid, BookHeart, Archive, CalendarDays, ChevronLeft } from 'lucide-react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { navigation } from '../navigation';
export function AppLayout({demo=true,trip,plannerAllowed=false}:{demo?:boolean;plannerAllowed?:boolean;trip?:{id:string;name:string;startDate:string;endDate:string}}) {
  const {pathname}=useLocation();
  const base=trip?'/trips/'+encodeURIComponent(trip.id):'';
  const online=useOnline();
  const [packingStatus,setPackingStatus]=useState('');
  return <div className="shell">
    <a className="skip-link" href="#main">Skip to content</a>
    {demo?<header><Link className="brand" to="/">saki travels <Heart size={20} aria-hidden="true"/></Link><Link className="demo" to="/trips">My trips · Demo</Link></header>:!trip?<Link to="/trips" aria-label="Travel diaries home" className={"hub-hero journal-hero journal-home-link"+(pathname==="/trips"?"":" journal-home-compact")}><div className="journal-paper"><small>MY LITTLE</small><span className="journal-brand-title">travel diaries</span><p>collect moments, not things ♡</p></div><svg className="journal-bow" viewBox="0 0 80 70" aria-hidden="true"><path d="M39 28C8 0 0 12 9 32Q18 48 39 28C70 0 80 12 71 32Q62 48 39 28M36 33L19 66 35 57 40 65 45 34M43 33L62 66 48 57 43 65" fill="#f3b5ca" stroke="#a3446c" strokeWidth="1.5"/><circle cx="40" cy="29" r="6" fill="#e9a2bd" stroke="#a3446c"/></svg></Link>:null}
    {trip&&<Link className="journal-back-link" to="/trips"><ChevronLeft size={18} aria-hidden="true"/> My journals</Link>}{trip&&<section className="workspace-banner adventure-header" style={{padding:"12px 16px",gap:4}}><small>YOUR CURRENT ADVENTURE</small><strong>{trip.name} ♡</strong><div className="adventure-header-footer" style={{marginTop:4}}> <span>{formatDate(trip.startDate)} – {formatDate(trip.endDate)}</span>{pathname===base+'/lists'&&packingStatus&&<span role="status" style={{fontSize:12,marginLeft:'auto',textAlign:'right',maxWidth:'55%',overflowWrap:'anywhere'}}>{packingStatus}</span>}{pathname!==base+'/lists'&&<Link className="adventure-manage-link" to={base+'/manage'}><Settings size={16} aria-hidden="true"/> Manage trip</Link>}</div></section>}
    {!demo&&!trip&&plannerAllowed&&pathname==='/trips'&&<Link to="/planner" aria-label="Open planner" title="Open planner" style={{position:'absolute',top:'12px',left:'12px',zIndex:2,display:'grid',placeItems:'center',width:36,height:36,color:'inherit',background:'transparent'}}><LayoutGrid size={18}/></Link>}
    <main id="main" tabIndex={-1}>{!online&&<p role="status">You’re offline. Some features require a connection.</p>}<Outlet context={{setPackingStatus}}/></main>
    {(demo||trip)&&<nav className={trip?"trip-navigation":undefined} aria-label="Main navigation">{(trip?[...navigation.slice(0,2),{path:'/calendar',label:'Calendar',icon:CalendarDays},...navigation.slice(2)]:navigation).map(({path,label,icon:Icon})=><NavLink key={path} to={base+(path==='/'?'':path)||'/'} end={path==='/'}><Icon size={22} aria-hidden="true"/><span>{trip&&path==='/'?'Overview':label}</span></NavLink>)}</nav>}{!demo&&!trip&&<nav className="hub-navigation" aria-label="Travel hub navigation">{[{path:'/trips',label:'Journals',Icon:BookHeart},{path:'/calendar',label:'Calendar',Icon:CalendarDays},{path:'/archive',label:'Archive',Icon:Archive},{path:'/settings',label:'Settings',Icon:Settings}].map(({path,label,Icon})=><NavLink key={path} to={path}><Icon size={22}/><span>{label}</span></NavLink>)}</nav>}
  </div>;
}
