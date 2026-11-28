import { useState } from 'react';
import { Card } from '../../../components/Card';
import { FormField } from '../../../components/ui/FormField';
import { TripForm } from '../components/TripForm';
import { DestinationForm } from '../components/DestinationForm';
import type { Trip } from '../types';
export function ManageTripsPage({trips,trip,onSelect,onSave}:{trips:Trip[];trip:Trip;onSelect:(id:string)=>void;onSave:(trip:Trip)=>void}) {
  const [editing,setEditing]=useState<string|null>(null);
  return <><h1>My trips ♡</h1><p>Demo only. Changes reset on refresh. Do not enter private travel information.</p>
    <Card><FormField label="Current trip"><select value={trip.id} onChange={e=>{onSelect(e.target.value);setEditing(null);}}>{trips.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></FormField>
    <div className="editor-actions"><button onClick={()=>setEditing('new')}>New trip</button><button onClick={()=>setEditing('trip')}>Edit trip</button></div>
    {(editing==='new'||editing==='trip')&&<TripForm key={editing+trip.id} trip={editing==='trip'?trip:undefined} onSave={value=>{onSave(value);setEditing(null);}}/>}</Card>
    <h2>Destinations</h2><div className="editor-stack">{trip.destinations.map(d=><Card key={d.id}><strong>{d.city}, {d.country}</strong><div className="editor-actions"><button onClick={()=>setEditing(d.id)}>Edit destination</button></div>{editing===d.id&&<DestinationForm trip={trip} destination={d} onSave={value=>{onSave({...trip,destinations:trip.destinations.map(item=>item.id===value.id?value:item)});setEditing(null);}}/>}</Card>)}
    <button onClick={()=>setEditing('destination')}>Add destination</button>{editing==='destination'&&<Card><DestinationForm trip={trip} onSave={value=>{onSave({...trip,destinations:[...trip.destinations,value]});setEditing(null);}}/></Card>}
    {editing&&<button onClick={()=>setEditing(null)}>Cancel editing</button>}</div></>;
}
