import {useOnline} from '../offline/connectivity';
import {downloadTrip} from '../offline/download';
import {OfflineTravel} from '../offline/OfflineTravel';
import {MembersPage} from '../features/trips/pages/MembersPage';
import {DashboardPage} from '../features/trips/pages/DashboardPage';
import {CurrencyConverter} from '../features/expenses/CurrencyConverter';
import {ExpensesPage} from '../features/expenses/ExpensesPage';
import {DocumentsPage} from '../features/documents/DocumentsPage';
import {BookingsPage} from '../features/bookings/BookingsPage';
import {LiveListsPage} from '../features/checklists/pages/LiveListsPage';
import {useEffect,useState} from 'react';
import {Link,Route,Routes} from 'react-router-dom';
import {accountApi,type MemberTrip} from '../features/trips/accountApi';
import type {DestinationRecord} from '../../shared/types/core';
import {toTrip} from '../features/trips/recordMapping';
import {LiveTripsPage} from '../features/trips/pages/LiveTripsPage';
import {ExplorePage,DestinationPage} from '../features/trips/pages/ExplorePage';
import {AppLayout} from './layouts/AppLayout';
import {EmptyState} from '../components/ui/EmptyState';
const api=accountApi();
export function LiveApp(){
 const online=useOnline(),[downloadMessage,setDownloadMessage]=useState(''),[downloading,setDownloading]=useState(false);
 const [subject,setSubject]=useState('');
 const [trips,setTrips]=useState<MemberTrip[]>([]),[selected,setSelected]=useState(''),[destinations,setDestinations]=useState<DestinationRecord[]>([]),[status,setStatus]=useState<'loading'|'ready'|'error'>('loading'),[revision,setRevision]=useState(0);
 useEffect(()=>{let active=true;setStatus('loading');void (async()=>{try{const account=await api.initialize();const list=await api.trips();if(active){setSubject(account.subject);setTrips(list);setSelected(old=>list.some(t=>t.id===old)?old:list[0]?.id??'');setStatus('ready');}}catch{if(active){setSubject('');setTrips([]);setSelected('');setStatus('error');}}})();return()=>{active=false;};},[revision]);
 const [loaded,setLoaded]=useState('');
 useEffect(()=>{let active=true;setLoaded('');setDestinations([]);if(selected)void api.destinations(selected).then(list=>{if(active){setDestinations(list);setLoaded(selected);}},()=>{if(active)setLoaded('error');});return()=>{active=false;};},[selected,revision]);
 const record=trips.find(t=>t.id===selected),trip=record&&loaded===selected?toTrip(record,destinations):null;
 const reload=()=>setRevision(v=>v+1);
 if(!online&&subject)return <OfflineTravel subject={subject}/>;
 if(status==='loading')return <main role="status">Loading your trips…</main>;
 if(status==='error')return <main><h1>Unable to load your account</h1><p>Check your sign-in and connection.</p><button onClick={reload}>Retry</button></main>;
 const manage=<LiveTripsPage key={selected} trips={trips} selected={selected} destinations={loaded===selected?destinations:[]} onSelect={setSelected} onCreate={async v=>{const id=await api.createTrip(v);setTrips(await api.trips());setSelected(id);}} onDestination={async(id,v)=>{await api.saveDestination(selected,id,v);setDestinations(await api.destinations(selected));}}/>;
 const unavailable=<><p role="status">{record?(loaded==='error'?'Unable to load destinations.':'Loading destinations…'):'No trips yet.'}</p><Link to="/trips">My trips</Link><button onClick={reload}>Reload</button></>;
 return <Routes><Route element={<AppLayout demo={false}/>}>
 <Route index element={trip?<DashboardPage key={JSON.stringify([subject,trip.id])} trip={trip} destinations={destinations} subject={subject}/>:unavailable}/>
 <Route path="trips" element={<>{manage}{record&&<><button disabled={downloading||!online} onClick={()=>{setDownloading(true);setDownloadMessage('Downloading…');void downloadTrip(subject,record).then(()=>setDownloadMessage('Trip downloaded on this device.'),()=>setDownloadMessage('Download failed. Retry when connected.')).finally(()=>setDownloading(false));}}>Download trip for offline use</button><p role="status">{downloadMessage}</p></>}{record?.role==='admin'&&<Link to="/members">Family access</Link>}</>}/>
 <Route path="explore" element={trip?<ExplorePage trip={trip}/>:unavailable}/>
 <Route path="explore/:destinationId" element={trip?<DestinationPage trip={trip} demo={false} readOnly={record?.role==='viewer'} currencies={Object.fromEntries(destinations.map(d=>[d.id,d.currency]))}/>:unavailable}/>
 <Route path="members" element={record?.role==='admin'?<MembersPage key={record.id} tripId={record.id}/>:unavailable}/>
 <Route path="documents" element={record?<DocumentsPage key={record.id} tripId={record.id} readOnly={record.role==='viewer'}/>:unavailable}/>
 <Route path="currency" element={<CurrencyConverter/>}/>
 <Route path="expenses" element={trip?<ExpensesPage key={trip.id} trip={trip} readOnly={record?.role==='viewer'}/>:unavailable}/>
 <Route path="bookings" element={record?<BookingsPage key={record.id} tripId={record.id} readOnly={record.role==='viewer'}/>:unavailable}/>
 <Route path="lists" element={record&&subject?<LiveListsPage key={JSON.stringify([subject,record.id])} scope={{accountId:subject,tripId:record.id}} readOnly={record.role==='viewer'}/>:unavailable}/>
 <Route path="*" element={<EmptyState title="Coming soon" description="This feature is not connected to your private trip yet."/>}/>
 </Route></Routes>;
}
