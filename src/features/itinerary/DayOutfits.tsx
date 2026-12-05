import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {ChevronRight} from 'lucide-react';
type Look={id:string;name:string;date:string;destinationId?:string;pieces:{id:string}[]};
export function DayOutfits({tripId,date,destinationId}:{tripId:string;date:string;destinationId:string}){
 const [looks,setLooks]=useState<Look[]>([]);
 useEffect(()=>{let active=true;setLooks([]);fetch('/api/closet/outfits?trip='+encodeURIComponent(tripId),{cache:'no-store'}).then(r=>r.ok?r.json():{outfits:[]}).then(d=>{if(active)setLooks(d.outfits||[]);}).catch(()=>{});return()=>{active=false;};},[tripId]);
 const planned=looks.filter(o=>o.date===date&&(!o.destinationId||o.destinationId===destinationId));
 if(!planned.length)return null;
 return <section className="card" style={{background:'#f0f6fd',borderColor:'#b9d1eb',padding:12,margin:'12px 0'}}><strong style={{color:'#355c80'}}>Planned outfits ♡</strong>{planned.map(o=><Link key={o.id} to={'/trips/'+encodeURIComponent(tripId)+'/lists?closetTab=outfits&outfitId='+encodeURIComponent(o.id)} style={{display:'grid',gridTemplateColumns:'minmax(0,1fr) auto',alignItems:'center',gap:8,padding:'10px 0',textDecoration:'none',color:'inherit'}}><span style={{minWidth:0,display:'grid',gap:6}}><span style={{display:'flex',gap:4,flexWrap:'wrap'}}>{o.pieces.slice(0,6).map(p=><img key={p.id} src={'/api/closet/items/'+encodeURIComponent(p.id)+'/photo'} alt="" loading="lazy" style={{width:48,height:56,objectFit:'contain',borderRadius:6,background:'white'}} onError={e=>{e.currentTarget.style.display='none';}}/>)}</span><strong>{o.name||'Planned outfit'}</strong><small>{o.pieces.length} pieces · View outfit</small></span><ChevronRight size={18}/></Link>)}</section>;
}
