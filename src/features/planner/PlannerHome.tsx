import {ArrowLeft,Plane,Wallet,LockKeyhole,BookOpen} from 'lucide-react';
import {Link} from 'react-router-dom';
export function PlannerHome(){
 return <main className="shell planner-shell">
  <Link to="/trips" className="planner-text-back"><ArrowLeft size={18}/> Back to travel</Link>
  <section className="card planner-intro">
   <small>YOUR PERSONAL SPACE</small><h1>My little life ♡</h1><p>A little space for everything.</p>
  </section>
  <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(135px,1fr))',gap:12}}>
   <Link to="/trips" className="card" style={{background:'#f7e2ec',color:'#79415d',padding:20,textDecoration:'none'}}><Plane size={28}/><h2>Travel</h2><p>Trips &amp; adventures</p></Link>
   <Link to="/planner/finances" className="card" style={{background:'#e4eee0',color:'#46654b',padding:20,textDecoration:'none'}}><Wallet size={28}/><h2>Finances</h2><p><LockKeyhole size={14}/> Private</p></Link>
   <Link to="/planner/library" className="card" style={{background:'#eee1f5',color:'#75548a',padding:20,textDecoration:'none'}}><BookOpen size={28}/><h2>My Library</h2><p><LockKeyhole size={14}/> Private</p></Link>
  </div>
 </main>;
}
