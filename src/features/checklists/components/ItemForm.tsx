import {useState,type FormEvent} from 'react';
import {FormField} from '../../../components/ui/FormField';
import {ownerLabel,owners,locations as defaultLocations,type Item,type Kind,type Owner} from '../types';
export function ItemForm({item,kind,owner,onSave,onCancel,categories=[],initialName='',initialCategory='Other',locations=defaultLocations,initialLocation=locations[0]}:{locations?:string[];initialName?:string;initialCategory?:string;initialLocation?:string;categories?:string[];item?:Item;kind:Kind;owner:Owner;onSave:(item:Item)=>void;onCancel:()=>void}){
  const [error,setError]=useState(''),[custom,setCustom]=useState(false);
  function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();const data=new FormData(e.currentTarget);const get=(k:string)=>String(data.get(k)??'').trim();
    const name=get('name'),category=custom?get('customCategory'):get('category'),quantity=kind==='packing'?Number(get('quantity')):1;
    if(!name||!category||!Number.isSafeInteger(quantity)||quantity<1){setError('Enter a name, category and valid quantity.');return;}
    onSave({id:item?.id??crypto.randomUUID(),kind,name,category,quantity,owner:get('owner') as Owner,location:kind==='packing'?get('location'):'Not assigned',notes:get('notes'),done:item?.done??false});
  }
  return <form className="editor-form" onSubmit={submit}>
    <FormField label="Item name"><input name="name" required maxLength={150} defaultValue={item?.name??initialName}/></FormField>
    <FormField label="Category"><select name="category" defaultValue={item?.category??initialCategory} onChange={e=>setCustom(e.target.value==='__custom')}>{Array.from(new Set([...categories,item?.category??initialCategory,'Other'])).sort().map(c=><option key={c}>{c}</option>)}<option value="__custom">New category…</option></select></FormField>
    {custom&&<FormField label="New category"><input name="customCategory" required maxLength={80}/></FormField>}<FormField label="Assigned to"><select name="owner" defaultValue={item?.owner??owner}>{owners.map(o=><option key={o} value={o}>{ownerLabel(o)}</option>)}</select></FormField>
    {kind==='packing'&&<><FormField label="Quantity"><input name="quantity" type="number" min="1" max="999" required defaultValue={item?.quantity??1}/></FormField><FormField label="Pack in"><select name="location" defaultValue={item?.location??initialLocation}>{locations.map(l=><option key={l}>{l}</option>)}</select></FormField></>}
    <FormField label="Notes"><textarea name="notes" maxLength={2000} defaultValue={item?.notes}/></FormField>
    {error&&<p role="alert">{error}</p>}<button data-action="save" type="submit">Save item</button><button data-action="cancel" type="button" onClick={onCancel}>Cancel</button>
  </form>;
}
