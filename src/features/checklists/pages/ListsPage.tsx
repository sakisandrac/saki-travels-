import {useState} from 'react';
import {Card} from '../../../components/Card';
import {Progress} from '../../../components/ui/Progress';
import {FormField} from '../../../components/ui/FormField';
import {ItemForm} from '../components/ItemForm';
import {applyTemplate,familyTemplate,taskTemplate,seasonalTemplate} from '../templates';
import {ownerLabel,owners,locations,type Item,type Kind,type Owner} from '../types';
export function ListsPage({items,onChange,demo=true,readOnly=false}:{items:Item[];onChange:(items:Item[])=>void;demo?:boolean;readOnly?:boolean}){
  const [kind,setKind]=useState<Kind>('packing'),[owner,setOwner]=useState<Owner>('Me'),[location,setLocation]=useState('All bags'),[editing,setEditing]=useState<string|null>(null);
  const visible=items.filter(i=>i.kind===kind&&i.owner===owner&&(kind==='tasks'||location==='All bags'||i.location===location));
  const categories=[...new Set(visible.map(i=>i.category))];
  const availableCategories=Array.from(new Set(items.filter(x=>x.kind===kind).map(x=>x.category)));
  function save(item:Item){onChange(items.some(i=>i.id===item.id)?items.map(i=>i.id===item.id?item:i):[...items,item]);setEditing(null);}
  return <><h1>{kind==='packing'?'Let’s get packing!':'Before we go ♡'}</h1>{demo&&<p className="preview-note">Demo only · changes reset on refresh.</p>}
    <div className="editor-actions"><button aria-pressed={kind==='packing'} onClick={()=>{setKind('packing');setOwner('Me');setEditing(null);}}>Packing</button><button aria-pressed={kind==='tasks'} onClick={()=>{setKind('tasks');setOwner('Shared');setEditing(null);}}>Pre-trip tasks</button></div>
    <Card><FormField label="Family member"><select value={owner} onChange={e=>{setOwner(e.target.value as Owner);setEditing(null);}}>{owners.map(o=><option key={o} value={o}>{ownerLabel(o)}</option>)}</select></FormField>
    {kind==='packing'&&<FormField label="Packing location"><select value={location} onChange={e=>{setLocation(e.target.value);setEditing(null);}}>{['All bags',...locations].map(l=><option key={l}>{l}</option>)}</select></FormField>}
    <Progress label="Completed" completed={visible.filter(i=>i.done).length} total={visible.length}/></Card>
    {!readOnly&&<div className="checklist-toolbar"><button onClick={()=>setEditing('new')}>+ Add item</button><details><summary>Templates</summary><div className="template-options"><button onClick={()=>onChange(applyTemplate(items,kind==='packing'?familyTemplate.filter(i=>i.owner===owner):taskTemplate.filter(i=>i.owner===owner)))}>Add missing defaults</button>{kind==='packing'&&<><button onClick={()=>onChange(applyTemplate(items,seasonalTemplate(owner,'warm')))}>+ Warm weather</button><button onClick={()=>onChange(applyTemplate(items,seasonalTemplate(owner,'cold')))}>+ Cold weather</button></>}</div></details></div>}
    {!readOnly&&editing==='new'&&<Card><ItemForm categories={availableCategories} kind={kind} owner={owner} onSave={save} onCancel={()=>setEditing(null)}/></Card>}
    {categories.map(category=><section key={category}><h2>{category}</h2><Card>{visible.filter(i=>i.category===category).map(i=><div className="checklist-item" key={i.id}><div className="checklist-row"><label><input type="checkbox" disabled={readOnly} checked={i.done} onChange={e=>onChange(items.map(x=>x.id===i.id?{...x,done:e.target.checked}:x))}/><span className={i.done?'checked-item':''}>{i.name}{kind==='packing'&&i.quantity>1?' ×'+i.quantity:''}</span></label><button disabled={readOnly} aria-label={'Edit '+i.name} onClick={()=>setEditing(i.id)}>Edit</button></div>{i.notes&&<p>{i.notes}</p>}{!readOnly&&editing===i.id&&<><ItemForm categories={availableCategories} item={i} kind={kind} owner={owner} onSave={save} onCancel={()=>setEditing(null)}/><div className="editor-actions"><button onClick={()=>{onChange(items.filter(x=>x.id!==i.id));setEditing(null);}}>Delete item</button></div></>}</div>)}</Card></section>)}

  </>;
}
