import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {ArrowLeft,BookOpen,Bookmark,BookCheck,BookX} from 'lucide-react';
const shelves=[['reading','Currently reading',BookOpen],['tbr','Want to read',Bookmark],['finished','Finished',BookCheck],['dnf','DNF',BookX]] as const;
export function LibraryHome(){
 const [counts,setCounts]=useState<Record<string,number>>({});
 const [status,setStatus]=useState<'loading'|'ready'|'error'>('loading');
 const [retry,setRetry]=useState(0);
 useEffect(()=>{let active=true;setStatus('loading');void fetch('/api/library/overview',{cache:'no-store'}).then(async r=>{if(!r.ok)throw Error('Library unavailable');return r.json() as Promise<{counts:{status:string;count:number}[]}>;}).then(v=>{if(active){setCounts(Object.fromEntries(v.counts.map(x=>[x.status,x.count])));setStatus('ready');}}).catch(()=>{if(active)setStatus('error');});return()=>{active=false;};},[retry]);
 return <main className="shell planner-shell"><Link to="/planner" className="planner-text-back"><ArrowLeft size={18}/> My journals</Link><section className="card planner-intro"><small>YOUR READING JOURNAL</small><h1>My Library ♡</h1><p>A little space for every story.</p></section>{status==='error'?<section className="card" role="alert"><p>Unable to load your library. Check database setup or retry.</p><button onClick={()=>setRetry(v=>v+1)}>Retry</button></section>:<div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(135px,1fr))',gap:12}}>{shelves.map(([key,label,Icon])=><section key={key} className="card" style={{background:'#f3e3ed',color:'#79415d',padding:16}}><Icon size={24}/><h2>{label}</h2><strong>{status==='loading'?'…':counts[key]??0}</strong></section>)}</div>}<p>Book entry and AI import are coming in the next development phases.</p></main>;
}
