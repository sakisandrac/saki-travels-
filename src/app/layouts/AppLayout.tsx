import {useOnline} from '../../offline/connectivity';
import { Heart, Settings, BookHeart, Archive, CalendarDays } from 'lucide-react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { navigation } from '../navigation';
export function AppLayout({demo=true,trip}:{demo?:boolean;trip?:{id:string;name:string;startDate:string;endDate:string}}) {
  const location=useLocation();
  const base=trip?'/trips/'+encodeURIComponent(trip.id):'';
  const online=useOnline();
  return <div className="shell">
    <a className="skip-link" href="#main">Skip to content</a>
    <header><Link className="brand" to={demo?"/":"/trips"}>saki travels <Heart size={20} aria-hidden="true"/></Link><div className="header-actions">{(demo||location.pathname!=='/trips')&&<Link className="demo" to="/trips">My trips{demo?' · Demo':''}</Link>}{!demo&&<Link className="settings-link" to="/settings" aria-label="Settings"><Settings size={22}/></Link>}</div></header>
    {trip&&<Link className="workspace-banner" to="/trips"><small>YOUR CURRENT ADVENTURE</small><strong>{trip.name} ♡</strong><span>{trip.startDate} – {trip.endDate} · Switch adventure ↗</span></Link>}{trip&&<Link className="workspace-manage" to={base+'/manage'}>Manage adventure</Link>}
    <main id="main" tabIndex={-1}>{!online&&<p role="status">You’re offline. Some features require a connection.</p>}<Outlet/></main>
    {(demo||trip)&&<nav aria-label="Main navigation">{navigation.map(({path,label,icon:Icon})=><NavLink key={path} to={base+(path==='/'?'':path)||'/'} end={path==='/'}><Icon size={22} aria-hidden="true"/><span>{label}</span></NavLink>)}</nav>}{!demo&&!trip&&<nav aria-label="Travel hub navigation">{[{path:'/trips',label:'Journals',Icon:BookHeart},{path:'/calendar',label:'Calendar',Icon:CalendarDays},{path:'/archive',label:'Archive',Icon:Archive},{path:'/settings',label:'Settings',Icon:Settings}].map(({path,label,Icon})=><NavLink key={path} to={path}><Icon size={22}/><span>{label}</span></NavLink>)}</nav>}
  </div>;
}
