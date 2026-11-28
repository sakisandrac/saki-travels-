import { useState,type FormEvent } from 'react';
import { FormField } from '../../../components/ui/FormField';
import { validateDates } from '../validation';
import type { Destination,Trip } from '../types';
export function DestinationForm({trip,destination,onSave}:{trip:Trip;destination?:Destination;onSave:(value:Destination)=>void}) {
  const [error,setError]=useState('');
  function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();const data=new FormData(event.currentTarget);
    const get=(key:string)=>String(data.get(key)??'').trim();
    const city=get('city'),country=get('country'),arrivalDate=get('arrival'),departureDate=get('departure');
    const problem=validateDates(arrivalDate,departureDate)||(!city||!country?'Enter city and country.':null)||(arrivalDate<trip.startDate||departureDate>trip.endDate?'Destination dates must be within the trip.':null);
    if(problem){setError(problem);return;}
    setError('');onSave({id:destination?.id??crypto.randomUUID(),city,country,arrivalDate,departureDate,flag:destination?.flag??'📍',notes:get('notes')});
  }
  return <form className="editor-form" onSubmit={submit}>
    <FormField label="City"><input name="city" required maxLength={100} defaultValue={destination?.city}/></FormField>
    <FormField label="Country"><input name="country" required maxLength={100} defaultValue={destination?.country}/></FormField>
    <FormField label="Arrival"><input name="arrival" type="date" required min={trip.startDate} max={trip.endDate} defaultValue={destination?.arrivalDate??trip.startDate}/></FormField>
    <FormField label="Departure"><input name="departure" type="date" required min={trip.startDate} max={trip.endDate} defaultValue={destination?.departureDate??trip.endDate}/></FormField>
    <FormField label="Notes"><textarea name="notes" maxLength={2000} defaultValue={destination?.notes}/></FormField>
    {error&&<p role="alert">{error}</p>}<button type="submit">Save destination</button>
  </form>;
}
