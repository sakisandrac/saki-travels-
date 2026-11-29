import {useState} from 'react';
import {Card} from '../../../components/Card';
import {Progress} from '../../../components/ui/Progress';
import {FormField} from '../../../components/ui/FormField';
import {ItemForm} from '../components/ItemForm';
import {applyTemplate,familyTemplate,taskTemplate,seasonalTemplate} from '../templates';
import {ownerLabel,owners,locations,type Item,type Kind,type Owner} from '../types';
export function ListsPage({items,onChange,demo=true,readOnly=false}:{items:Item[];onChange:(items:Item[])=>void;demo?:boolean;readOnly?:boolean}){
  const [kind,setKind]=useState<Kind>('packing'),[owner,setOwner]=useState<Owner|'all'>('all'),[location,setLocation]=useState('All bags'),[editing,setEditing]=useState<string|null>(null);
  const [groupBy,setGroupBy]=useState<'location'|'owner'|'category'>('location'),[organizing,setOrganizing]=useState(false),[selected,setSelected]=useState<string[]>([]),[target,setTarget]=useState<string>(locations[0]);
  const defaultOwner=owner==='all'?'Me':owner;
  const visible=items.filter(i=>i.kind===kind&&(owner==='all'||i.owner===owner)&&(kind==='tasks'||location==='All bags'||i.location===location));
  const groupKey=(i:Item)=>kind==='tasks'||groupBy==='category'?i.category:groupBy==='owner'?i.owner:i.location;
  const categories=[...new Set(visible.map(groupKey))];
  const availableCategories=[...new Set(items.filter(i=>i.kind===kind).map(i=>i.category))];
  const selectedVisible=visible.filter(i=>selected.includes(i.id));
  function resetSelection(){setSelected([]);setOrganizing(false);setEditing(null);}
  function moveSelected(){if(readOnly||!selectedVisible.length)return;const ids=new Set(selectedVisible.map(i=>i.id));onChange(items.map(i=>ids.has(i.id)?{...i,location:target}:i));resetSelection();}

  function save(item:Item){onChange(items.some(i=>i.id===item.id)?items.map(i=>i.id===item.id?item:i):[...items,item]);setEditing(null);}
  return <><h1>{kind==='packing'?'Let’s get packing!':'Before we go ♡'}</h1>{demo&&<p className="preview-note">Demo only · changes reset on refresh.</p>}
    <div className="editor-actions"><button aria-pressed={kind==='packing'} onClick={()=>{setKind('packing');setOwner('all');resetSelection();}}>Packing</button><button aria-pressed={kind==='tasks'} onClick={()=>{setKind('tasks');setOwner('all');resetSelection();}}>Pre-trip tasks</button></div>
    <Card><FormField label="Family member"><select value={owner} onChange={e=>{setOwner(e.target.value as Owner|'all');resetSelection();}}><option value="all">Everyone</option>{owners.map(o=><option key={o} value={o}>{ownerLabel(o)}</option>)}</select></FormField>
    {kind==='packing'&&<FormField label="Packing location"><select value={location} onChange={e=>{setLocation(e.target.value);resetSelection();}}>{['All bags',...locations].map(l=><option key={l}>{l}</option>)}</select></FormField>}
    {kind==='packing'&&<FormField label="Group by"><select value={groupBy} onChange={e=>{setGroupBy(e.target.value as typeof groupBy);resetSelection();}}><option value="location">Packing location</option><option value="owner">Person</option><option value="category">Category</option></select></FormField>}<Progress label="Completed" completed={visible.filter(i=>i.done).length} total={visible.length}/></Card>
    {!readOnly&&<div className="checklist-toolbar"><button onClick={()=>setEditing('new')}>+ Add item</button>{kind==='packing'&&<button aria-pressed={organizing} onClick={()=>{setOrganizing(v=>!v);setSelected([]);setEditing(null);}}>Organize</button>}<details><summary>Templates</summary><div className="template-options"><button onClick={()=>onChange(applyTemplate(items,kind==='packing'?familyTemplate.filter(i=>owner==='all'||i.owner===owner):taskTemplate.filter(i=>i.owner===owner)))}>Add missing defaults</button>{kind==='packing'&&<><button onClick={()=>onChange(applyTemplate(items,seasonalTemplate(defaultOwner,'warm')))}>+ Warm weather</button><button onClick={()=>onChange(applyTemplate(items,seasonalTemplate(defaultOwner,'cold')))}>+ Cold weather</button></>}</div></details></div>}
    {!readOnly&&editing==='new'&&<Card><ItemForm categories={availableCategories} kind={kind} owner={defaultOwner} onSave={save} onCancel={()=>setEditing(null)}/></Card>}
    {kind==='packing'&&organizing&&!readOnly&&<Card><p>{selectedVisible.length} selected</p><button onClick={()=>setSelected(visible.map(i=>i.id))}>Select all visible</button><button onClick={()=>setSelected([])}>Clear selection</button><FormField label="Move selected to"><select value={target} onChange={e=>setTarget(e.target.value)}>{locations.map(l=><option key={l}>{l}</option>)}</select></FormField><button disabled={!selectedVisible.length} onClick={moveSelected}>Move selected items</button></Card>}
    {categories.map(category=><section key={category}><h2>{kind==='packing'&&groupBy==='owner'?ownerLabel(category):category} <small>({visible.filter(i=>groupKey(i)===category&&i.done).length}/{visible.filter(i=>groupKey(i)===category).length})</small></h2><Card>{visible.filter(i=>groupKey(i)===category).map(i=><div className="checklist-item" key={i.id}><div className="checklist-row"><label><input type="checkbox" disabled={readOnly} checked={organizing?selected.includes(i.id):i.done} onChange={e=>{if(organizing)setSelected(old=>e.target.checked?[...old,i.id]:old.filter(id=>id!==i.id));else onChange(items.map(x=>x.id===i.id?{...x,done:e.target.checked}:x));}}/><span className={i.done?'checked-item':''}>{i.name}{kind==='packing'&&i.quantity>1?' ×'+i.quantity:''}</span></label><button disabled={readOnly||organizing} aria-label={'Edit '+i.name} onClick={()=>setEditing(i.id)}>Edit</button></div>{kind==='packing'&&<div className="packing-item-meta"><small>{ownerLabel(i.owner)} · {i.category}</small>{!readOnly&&!organizing&&<select aria-label={'Packing location for '+i.name} value={i.location} onChange={e=>onChange(items.map(x=>x.id===i.id?{...x,location:e.target.value}:x))}>{locations.map(l=><option key={l}>{l}</option>)}</select>}</div>}{i.notes&&<p>{i.notes}</p>}{!readOnly&&editing===i.id&&<><ItemForm categories={availableCategories} item={i} kind={kind} owner={defaultOwner} onSave={save} onCancel={()=>setEditing(null)}/><div className="editor-actions"><button onClick={()=>{onChange(items.filter(x=>x.id!==i.id));setEditing(null);}}>Delete item</button></div></>}</div>)}</Card></section>)}

  </>;
}
