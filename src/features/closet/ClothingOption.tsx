import {useState} from 'react';
import {ChevronDown} from 'lucide-react';
export function ClothingOption({label,value,options,onChange,disabled=false,required=false}:{label:string;value:string;options:string[];onChange:(v:string)=>void;searchable?:boolean;disabled?:boolean;required?:boolean}){
 const [open,setOpen]=useState(false),[query,setQuery]=useState('');
 const choices=[...new Map([...options,value].map(v=>v.trim()).filter(Boolean).map(v=>[v.toLowerCase(),v])).values()].sort((a,b)=>a.localeCompare(b));
 const filtered=choices.filter(v=>v.toLowerCase().includes(query.trim().toLowerCase()));
 function choose(v:string){onChange(v);setOpen(false);setQuery('');}
 return <div className="closet-option-field"><label>{label}<button type="button" disabled={disabled} className="closet-filter-toggle" style={{width:'100%',justifyContent:'space-between'}} aria-expanded={open} onClick={()=>{setOpen(v=>!v);setQuery('');}}>{value||'Select '+label.toLowerCase()}<ChevronDown size={16}/></button></label>{open&&!disabled&&<div className="card" style={{display:'grid',gap:8}}><input aria-label={'Search '+label.toLowerCase()} placeholder={'Search or add '+label.toLowerCase()+'…'} maxLength={200} value={query} onChange={e=>setQuery(e.target.value)}/><div style={{display:'grid',gap:4,maxHeight:200,overflowY:'auto'}}>{filtered.map(v=><button type="button" key={v} aria-pressed={value===v} onClick={()=>choose(v)}>{v}</button>)}</div>{query.trim()&&!choices.some(v=>v.toLowerCase()===query.trim().toLowerCase())&&<button type="button" onClick={()=>choose(query.trim())}>+ Add “{query.trim()}”</button>}{!required&&<button type="button" onClick={()=>choose('')}>Clear selection</button>}<button type="button" onClick={()=>setOpen(false)}>Cancel</button></div>}</div>;
}
