import { NavLink, Route, Routes, Link } from 'react-router-dom';
import { Luggage, Heart, ChevronRight } from 'lucide-react';
import { navigation } from './navigation';
import { Card } from '../components/Card';
function Home() {
  return <><Card className="hero"><div><p className="eyebrow">LITTLE ADVENTURES</p><h1>Our next adventure awaits!</h1><p>A little space for all our travel plans.</p></div><Luggage size={64} strokeWidth={1.3} aria-hidden="true"/></Card><h2>Plan something lovely</h2><div className="tiles">{navigation.slice(1).map(({path,label,icon:Icon})=><Link className="tile" key={path} to={path}><Icon aria-hidden="true"/><span>{label}</span><ChevronRight size={16} aria-hidden="true"/></Link>)}</div></>;
}
function Placeholder({ title }: { title: string }) { return <Card><h1>{title}</h1><p>This space is ready for future travel features.</p><Link to="/">Back home</Link></Card>; }
export function App() {
  return <div className="shell"><header><Link className="brand" to="/">saki travels <Heart size={20} aria-hidden="true"/></Link><span className="demo">Preview</span></header><main id="main"><Routes><Route path="/" element={<Home/>}/>{navigation.slice(1).map(({path,label})=><Route key={path} path={path} element={<Placeholder title={label}/>}/>)}<Route path="*" element={<Placeholder title="Page not found"/>}/></Routes></main><nav aria-label="Main navigation">{navigation.map(({path,label,icon:Icon})=><NavLink key={path} to={path} end={path==='/'}><Icon size={22} aria-hidden="true"/><span>{label}</span></NavLink>)}</nav></div>;
}
