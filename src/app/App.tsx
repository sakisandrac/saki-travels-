import {DashboardPage} from '../features/trips/pages/DashboardPage';
import {CurrencyConverter} from '../features/expenses/CurrencyConverter';
import {ExpensesPage} from '../features/expenses/ExpensesPage';
import {DocumentsPage} from '../features/documents/DocumentsPage';
import {BookingsPage} from '../features/bookings/BookingsPage';
import {LiveApp} from './LiveApp';
import { ListsPage } from '../features/checklists/pages/ListsPage';
import { defaultItems } from '../features/checklists/templates';
import type { Item } from '../features/checklists/types';
import { useState } from 'react';
import type { Trip } from '../features/trips/types';
import { ManageTripsPage } from '../features/trips/pages/ManageTripsPage';
import { Route, Routes } from 'react-router-dom';
import { AppLayout } from './layouts/AppLayout';
import { EmptyState } from '../components/ui/EmptyState';
import { ExplorePage, DestinationPage } from '../features/trips/pages/ExplorePage';
import { demoTrip } from '../features/trips/demoTrip';
export function App(){return import.meta.env.VITE_LIVE_TRIPS==='true'?<LiveApp/>:<DemoApp/>;}
function DemoApp() {
  const [trips,setTrips]=useState<Trip[]>([demoTrip]);
  const [lists,setLists]=useState<Record<string,Item[]>>(()=>({[demoTrip.id]:defaultItems()}));
  const [selected,setSelected]=useState(demoTrip.id);
  const trip=trips.find(t=>t.id===selected)??trips[0];
  function save(value:Trip){if(!lists[value.id])setLists(old=>({...old,[value.id]:defaultItems()}));setTrips(old=>old.some(t=>t.id===value.id)?old.map(t=>t.id===value.id?value:t):[...old,value]);setSelected(value.id);}
  return <Routes><Route element={<AppLayout/>}>
    <Route index element={<DashboardPage key={trip.id} trip={trip} demoItems={lists[trip.id]??[]}/>}/>
    <Route path="explore" element={<ExplorePage trip={trip}/>}/>
    <Route path="explore/:destinationId" element={<DestinationPage trip={trip}/>}/>
    <Route path="trips" element={<ManageTripsPage trips={trips} trip={trip} onSelect={setSelected} onSave={save}/>}/>
    <Route path="currency" element={<CurrencyConverter/>}/>
    <Route path="expenses" element={<ExpensesPage key={trip.id} trip={trip} demo/>}/>
    <Route path="bookings" element={<BookingsPage key={trip.id} tripId={trip.id} demo/>}/>
    <Route path="lists" element={<ListsPage key={trip.id} items={lists[trip.id]??[]} onChange={items=>setLists(old=>({...old,[trip.id]:items}))}/>}/>
    <Route path="documents" element={<DocumentsPage key={trip.id} tripId={trip.id} demo/>}/>
    <Route path="*" element={<EmptyState title="Page not found" description="Choose a tab to continue."/>}/>
  </Route></Routes>;
}
