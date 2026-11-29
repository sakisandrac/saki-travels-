import { useState,type FormEvent } from 'react';
import { FormField } from '../../../components/ui/FormField';
import { validateDates } from '../validation';
import type { Trip } from '../types';
export function TripForm({trip,onSave,onCancel}:{trip?:Trip;onSave:(trip:Trip)=>void;onCancel?:()=>void}) {
  const [error,setError]=useState('');
  function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data=new FormData(event.currentTarget);
    const name=String(data.get('name')??'').trim(),startDate=String(data.get('start')??''),endDate=String(data.get('end')??'');
    const problem=validateDates(startDate,endDate) || (!name?'Enter a trip name.':null) || (trip?.destinations.some(d=>d.arrivalDate<startDate||d.departureDate>endDate)?'Trip dates must include all destinations.':null);
    if(problem){setError(problem);return;}
    setError('');onSave({id:trip?.id??crypto.randomUUID(),name,startDate,endDate,destinations:trip?.destinations??[]});
  }
  return <form className="editor-form" onSubmit={submit}>
    <FormField label="Trip name"><input name="name" required maxLength={100} defaultValue={trip?.name}/></FormField>
    <FormField label="Start date"><input name="start" type="date" required defaultValue={trip?.startDate}/></FormField>
    <FormField label="End date"><input name="end" type="date" required defaultValue={trip?.endDate}/></FormField>
    {error&&<p role="alert">{error}</p>}<button type="submit" data-action="save">Save trip</button>{onCancel&&<button type="button" data-action="cancel" onClick={onCancel}>Cancel</button>}
  </form>;
}
