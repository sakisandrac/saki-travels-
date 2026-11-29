import {useOnline} from '../../offline/connectivity';
import { Heart, Settings } from 'lucide-react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { navigation } from '../navigation';
export function AppLayout({demo=true}:{demo?:boolean}) {
  const online=useOnline();
  return <div className="shell">
    <a className="skip-link" href="#main">Skip to content</a>
    <header><Link className="brand" to="/">saki travels <Heart size={20} aria-hidden="true"/></Link><div className="header-actions"><Link className="demo" to="/trips">My trips{demo?' · Demo':''}</Link>{!demo&&<Link className="settings-link" to="/settings" aria-label="Settings"><Settings size={22}/></Link>}</div></header>
    <main id="main" tabIndex={-1}>{!online&&<p role="status">You’re offline. Some features require a connection.</p>}<Outlet/></main>
    <nav aria-label="Main navigation">{navigation.map(({path,label,icon:Icon})=><NavLink key={path} to={path} end={path==='/'}><Icon size={22} aria-hidden="true"/><span>{label}</span></NavLink>)}</nav>
  </div>;
}
