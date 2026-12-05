import {useEffect,useRef,useState} from 'react';
import {Link} from 'react-router-dom';
import {ArrowLeft,Shirt,Plus,Search,Pencil,X} from 'lucide-react';
import './closet.css';
const categories=['Tops','Bottoms','Dresses & One-pieces','Outerwear','Shoes','Bags','Accessories','Other'];
type Item={id:string;name:string;category:string;subcategory:string;brand:string;size:string;primary_color:string;notes:string};
const blank=():Item=>({id:'',name:'',category:'Tops',subcategory:'',brand:'',size:'',primary_color:'',notes:''});
export function ClosetHome(){
 const [items,setItems]=useState<Item[]>([]),[edit,setEdit]=useState<Item|null>(null),[query,setQuery]=useState(''),[category,setCategory]=useState('all'),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const dialog=useRef<HTMLDialogElement>(null);
 async function load(){setLoading(true);setError('');try{const r=await fetch('/api/closet/items',{cache:'no-store'});if(!r.ok)throw Error();setItems((await r.json()).items);}catch{setError('Unable to load closet. Please retry.');}finally{setLoading(false);}}
 useEffect(()=>{void load();},[]);
 async function save(remove=false){if(!edit||busy)return;setBusy(true);setError('');try{const r=await fetch('/api/closet/items'+(edit.id?'/'+edit.id:''),{method:remove?'DELETE':edit.id?'PUT':'POST',headers:{'Content-Type':'application/json'},body:remove?undefined:JSON.stringify(edit)});if(!r.ok)throw Error('Unable to save item. Please retry.');dialog.current?.close();setEdit(null);await load();}catch(e){setError(e instanceof Error?e.message:'Unable to save');}finally{setBusy(false);}}
 const visible=items.filter(i=>(category==='all'||i.category===category)&&[i.name,i.brand,i.primary_color,i.subcategory].join(' ').toLowerCase().includes(query.toLowerCase()));
 return <main className="shell planner-shell library-shell closet-shell">
 <section className={edit?"library-hero journal-compact":"library-hero"}><div className="library-hero-paper">{!edit&&<small>MY LITTLE</small>}<h1>{edit?(edit.id?'Edit item':'Add item'):'closet diaries'}</h1>{!edit&&<p>little looks, lovely days ♡</p>}</div><Shirt className="library-hero-book" size={36}/></section>
 <div className="library-toolbar">{edit?<button className="library-inline-back" aria-label="Back to closet" disabled={busy} onClick={()=>{setEdit(null);setError('');}}><ArrowLeft size={20}/></button>:<Link className="library-inline-back" to="/planner" aria-label="My little life"><ArrowLeft size={20}/></Link>}<h2>{edit?'Item details':'My closet'}</h2>{!edit&&<button aria-label="Add clothing" onClick={()=>setEdit(blank())}><Plus size={20}/></button>}</div>
 {error&&<section className="card" role="alert">{error}{!edit&&<button onClick={()=>void load()}>Retry</button>}</section>}
 {edit?<form className="card library-form" onSubmit={e=>{e.preventDefault();void save();}}>
 <label>Name<input required maxLength={200} value={edit.name} onChange={e=>setEdit({...edit,name:e.target.value})}/></label>
 <label>Category<select value={edit.category} onChange={e=>setEdit({...edit,category:e.target.value})}>{categories.map(c=><option key={c}>{c}</option>)}</select></label>
 {(['subcategory','brand','size','primary_color'] as const).map(k=><label key={k}>{({subcategory:'Type',brand:'Brand',size:'Size',primary_color:'Color'})[k]}<input maxLength={200} value={edit[k]??''} onChange={e=>setEdit({...edit,[k]:e.target.value})}/></label>)}
 <label>Notes<textarea maxLength={4000} value={edit.notes??''} onChange={e=>setEdit({...edit,notes:e.target.value})}/></label>
 <div className="library-actions library-form-actions"><button className="library-save" disabled={busy}>Save</button><button className="library-cancel" type="button" disabled={busy} onClick={()=>{setEdit(null);setError('');}}>Cancel</button>{edit.id&&<button className="library-delete" type="button" disabled={busy} onClick={()=>dialog.current?.showModal()}>Delete</button>}</div>
 <dialog ref={dialog} className="library-delete-dialog" onCancel={e=>{if(busy)e.preventDefault();}}><h3>Delete this item?</h3><p>Remove {edit.name} permanently?</p>{error&&<p role="alert">{error}</p>}<div className="library-actions library-form-actions"><button type="button" className="library-cancel" disabled={busy} onClick={()=>dialog.current?.close()}>Cancel</button><button type="button" className="library-delete" disabled={busy} onClick={()=>void save(true)}>Delete item</button></div></dialog>
 </form>:<><div className="library-search-field"><Search size={18}/><input type="search" aria-label="Search closet" placeholder="Search clothes…" value={query} onChange={e=>setQuery(e.target.value)}/>{query&&<button aria-label="Clear search" onClick={()=>setQuery('')}><X size={16}/></button>}</div>
 <div className="library-filters"><label>Category<select value={category} onChange={e=>setCategory(e.target.value)}><option value="all">All categories</option>{categories.map(c=><option key={c}>{c}</option>)}</select></label></div>
 {loading?<p role="status">Loading closet…</p>:error?null:!visible.length?<section className="card library-empty"><Shirt size={32}/><p>{items.length?'No matching clothes.':'Your closet is waiting for its first piece.'}</p><button onClick={()=>setEdit(blank())}>Add clothing</button></section>:<div className="library-grid closet-grid">{visible.map(i=><article className="card closet-item" key={i.id}><button className="library-book-open" onClick={()=>setEdit(i)}><div className="library-cover"><Shirt size={32}/></div><strong>{i.name}</strong><small>{i.category} · {i.primary_color||'Color not set'}</small><span><Pencil size={14}/> Edit</span></button></article>)}</div>}
 <nav className="library-nav" aria-label="Closet navigation"><button aria-current="page" onClick={()=>{setQuery('');setCategory('all');}}><Shirt size={20}/>Closet</button></nav></>}
 </main>;
}
