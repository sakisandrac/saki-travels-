import {ArrowLeft,Plane,Wallet,LockKeyhole} from 'lucide-react';
import {Link} from 'react-router-dom';
export function PlannerHome(){
 return <main className="shell planner-shell">
  <header className="bills-heading planner-page-heading"><Link to="/trips" className="finance-back" aria-label="Back to travel"><ArrowLeft size={18}/></Link><h1>My little life ♡</h1></header>
  <section className="card planner-intro">
   <small>YOUR PERSONAL SPACE</small><p>A little space for everything.</p>
  </section>
  <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(135px,1fr))',gap:12}}>
   <Link to="/trips" className="card" style={{background:'#f7e2ec',color:'#79415d',padding:20,textDecoration:'none'}}><Plane size={28}/><h2>Travel</h2><p>Trips &amp; adventures</p></Link>
   <Link to="/planner/finances" className="card" style={{background:'#e4eee0',color:'#46654b',padding:20,textDecoration:'none'}}><Wallet size={28}/><h2>Finances</h2><p><LockKeyhole size={14}/> Private</p></Link>
  </div>
 </main>;
}
