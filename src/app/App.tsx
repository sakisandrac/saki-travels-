import { Route, Routes } from 'react-router-dom';
import { AppLayout } from './layouts/AppLayout';
import { EmptyState } from '../components/ui/EmptyState';
import { HomePage } from '../features/trips/pages/HomePage';
import { ExplorePage, DestinationPage } from '../features/trips/pages/ExplorePage';
import { demoTrip } from '../features/trips/demoTrip';
export function App() {
  return <Routes><Route element={<AppLayout/>}>
    <Route index element={<HomePage trip={demoTrip}/>}/>
    <Route path="explore" element={<ExplorePage trip={demoTrip}/>}/>
    <Route path="explore/:destinationId" element={<DestinationPage trip={demoTrip}/>}/>
    <Route path="bookings" element={<EmptyState title="Bookings" description="Flights, hotels and reservations will live here."/>}/>
    <Route path="lists" element={<EmptyState title="Checklists" description="Packing and pre-trip tasks will live here."/>}/>
    <Route path="documents" element={<EmptyState title="Documents" description="Private document storage is coming later."/>}/>
    <Route path="*" element={<EmptyState title="Page not found" description="Choose a tab to continue."/>}/>
  </Route></Routes>;
}
