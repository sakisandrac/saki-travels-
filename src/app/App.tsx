import { useState } from 'react';
import type { Trip } from '../features/trips/types';
import { ManageTripsPage } from '../features/trips/pages/ManageTripsPage';
import { Route, Routes } from 'react-router-dom';
import { AppLayout } from './layouts/AppLayout';
import { EmptyState } from '../components/ui/EmptyState';
import { HomePage } from '../features/trips/pages/HomePage';
import { ExplorePage, DestinationPage } from '../features/trips/pages/ExplorePage';
import { demoTrip } from '../features/trips/demoTrip';
export function App() {
  const [trips,setTrips]=useState<Trip[]>([demoTrip]);
  const [selected,setSelected]=useState(demoTrip.id);
  const trip=trips.find(t=>t.id===selected)??trips[0];
  function save(value:Trip){setTrips(old=>old.some(t=>t.id===value.id)?old.map(t=>t.id===value.id?value:t):[...old,value]);setSelected(value.id);}
  return <Routes><Route element={<AppLayout/>}>
    <Route index element={<HomePage trip={trip}/>}/>
    <Route path="explore" element={<ExplorePage trip={trip}/>}/>
    <Route path="explore/:destinationId" element={<DestinationPage trip={trip}/>}/>
    <Route path="trips" element={<ManageTripsPage trips={trips} trip={trip} onSelect={setSelected} onSave={save}/>}/>
    <Route path="bookings" element={<EmptyState title="Bookings" description="Flights, hotels and reservations will live here."/>}/>
    <Route path="lists" element={<EmptyState title="Checklists" description="Packing and pre-trip tasks will live here."/>}/>
    <Route path="documents" element={<EmptyState title="Documents" description="Private document storage is coming later."/>}/>
    <Route path="*" element={<EmptyState title="Page not found" description="Choose a tab to continue."/>}/>
  </Route></Routes>;
}
