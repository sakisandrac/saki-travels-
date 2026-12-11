import {LifeDashboard} from '../features/planner/LifeDashboard';
import {ClosetHome} from '../features/closet/ClosetHome';
import {CalendarPage} from '../features/trips/pages/CalendarPage';
import {readTrust,trustDevice,forgetTrust,clearDeviceAccount} from '../offline/trustedDevice';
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
import {Link,Route,Routes,Navigate,useLocation,useNavigate} from 'react-router-dom';
import {accountApi,type MemberTrip} from '../features/trips/accountApi';
import type {DestinationRecord} from '../../shared/types/core';
import {toTrip} from '../features/trips/recordMapping';
import {LiveTripsPage} from '../features/trips/pages/LiveTripsPage';
import {ExplorePage,DestinationPage} from '../features/trips/pages/ExplorePage';
import {AppLayout} from './layouts/AppLayout';
import {BillsPage} from '../features/planner/BillsPage';
import {LibraryHome} from '../features/library/LibraryHome';
import {PlannerHome} from '../features/planner/PlannerHome';
const api=accountApi();
export function LiveApp(){
 const location=useLocation(),navigate=useNavigate();
 const routeId=/^\/trips\/([^/]+)/.exec(location.pathname)?.[1];
 const online=useOnline(),[downloadMessage,setDownloadMessage]=useState(''),[downloading,setDownloading]=useState(false);
 const [subject,setSubject]=useState(''),[trusted,setTrusted]=useState(readTrust),[verified,setVerified]=useState(false),[clearing,setClearing]=useState(false);
 const [trips,setTrips]=useState<MemberTrip[]>([]),[destinations,setDestinations]=useState<DestinationRecord[]>([]),[status,setStatus]=useState<'loading'|'ready'|'error'>('loading'),[revision,setRevision]=useState(0);
 useEffect(()=>{let active=true;setVerified(false);if(!online)return;setStatus('loading');void (async()=>{try{const account=await api.initialize();const list=await api.trips();if(active){if(readTrust()&&readTrust()!==account.subject){forgetTrust();setTrusted('');}setSubject(account.subject);setVerified(true);setTrips(list);setStatus('ready');}}catch{if(active){setSubject('');setTrips([]);setStatus('error');}}})();return()=>{active=false;};},[revision,online]);
 useEffect(()=>{const refresh=()=>setTrusted(readTrust());const timer=setInterval(refresh,60000);window.addEventListener('focus',refresh);window.addEventListener('storage',refresh);return()=>{clearInterval(timer);window.removeEventListener('focus',refresh);window.removeEventListener('storage',refresh);};},[]);
 const [plannerOwner,setPlannerOwner]=useState(''),[financeOwner,setFinanceOwner]=useState(''),[accessChecked,setAccessChecked]=useState('');
 useEffect(()=>{let active=true;setPlannerOwner('');setFinanceOwner('');setAccessChecked('');if(online&&verified&&subject)void fetch('/api/planner/access',{cache:'no-store',credentials:'same-origin'}).then(async response=>response.ok?await response.json():null).then(access=>{if(active&&access?.allowed===true){setPlannerOwner(subject);if(access.financeAllowed===true)setFinanceOwner(subject);}}).catch(()=>{}).finally(()=>{if(active)setAccessChecked(subject);});return()=>{active=false;};},[online,verified,subject,revision]);
 const plannerAllowed=verified&&online&&!!subject&&plannerOwner===subject;
 const financeAllowed=plannerAllowed&&financeOwner===subject;
 const selected=routeId??'';
 const [loaded,setLoaded]=useState('');
 useEffect(()=>{let active=true;setLoaded('');setDestinations([]);if(online&&verified&&selected&&trips.some(t=>t.id===selected))void api.destinations(selected).then(list=>{if(active){setDestinations(list);setLoaded(selected);}},()=>{if(active)setLoaded('error');});return()=>{active=false;};},[selected,revision,online,verified,subject,trips]);
 const record=trips.find(t=>t.id===selected),trip=record&&loaded===selected?toTrip(record,destinations):null;
 const reload=()=>setRevision(v=>v+1);
 async function clearLocal(account:string,logout:boolean){if(clearing)return;setClearing(true);setDownloadMessage('');try{await clearDeviceAccount(account);forgetTrust();setTrusted('');if(logout){setSubject('');setVerified(false);setTrips([]);navigate('/trips',{replace:true});setStatus('error');if(online)window.location.assign('/cdn-cgi/access/logout');}}catch{setDownloadMessage('Unable to clear local data. Sync pending edits first, then retry.');}finally{setClearing(false);}}
 if(!online)return <main>{trusted&&readTrust()===trusted&&(!subject||subject===trusted)?<><OfflineTravel key={trusted} subject={trusted}/><button disabled={clearing} onClick={()=>void clearLocal(trusted,true)}>Clear offline data and sign out locally</button><p role="status">{downloadMessage}</p></>:<><h1>Offline access unavailable</h1><p>Connect and enable trusted device access in Settings first.</p></>}</main>;
 if(status==='loading'||(status==='ready'&&!verified))return <main role="status">Loading your trips…</main>;
 if(status==='error')return <main><h1>Unable to load your account</h1><p>Check your sign-in and connection.</p><button onClick={reload}>Retry</button></main>;
 const manage=<LiveTripsPage onReload={reload} key={selected} trips={trips} selected={selected} destinations={loaded===selected?destinations:[]} onSelect={id=>navigate('/trips/'+encodeURIComponent(id))} onCreate={async v=>{const id=await api.createTrip(v);setTrips(await api.trips());navigate('/trips/'+encodeURIComponent(id));}} onEdit={async(id,v,version)=>{await api.updateTrip(id,v,version);setTrips(await api.trips());}} onDestination={async(id,v)=>{await api.saveDestination(selected,id,v);setDestinations(await api.destinations(selected));}}/>;
 if(routeId&&!record)return <Navigate to="/trips" replace/>;
 const unavailable=<><p role="status">{record?(loaded==='error'?'Unable to load destinations.':'Loading destinations…'):'No trips yet.'}</p><Link to="/trips">My trips</Link><button onClick={reload}>Reload</button></>;
 return <Routes><Route path="planner/dashboard" element={accessChecked!==subject?<main role="status">Checking access…</main>:financeAllowed?<LifeDashboard key={subject} subject={subject} trips={trips}/>:<Navigate to={plannerAllowed?"/planner":"/trips"} replace/>}/><Route path="planner/closet" element={plannerAllowed?<ClosetHome/>:<Navigate to="/trips" replace/>}/><Route path="planner/library" element={financeAllowed?<LibraryHome/>:<Navigate to="/trips" replace/>}/><Route path="planner/finances" element={financeAllowed?<BillsPage/>:<Navigate to="/trips" replace/>}/><Route path="planner" element={accessChecked!==subject?<main role="status">Loading your journals…</main>:plannerAllowed?<PlannerHome key={subject} financeAllowed={financeAllowed} subject={subject} trips={trips}/>:<Navigate to="/trips" replace/>}/><Route element={<AppLayout demo={false} trip={record} plannerAllowed={plannerAllowed}/>}>
 <Route index element={accessChecked!==subject?<p role="status">Loading your journals…</p>:<Navigate to={plannerAllowed?"/planner":"/trips"} replace/>}/>
 <Route path="trips" element={manage}/>
 <Route path="calendar" element={<CalendarPage closetAllowed={plannerAllowed} key={subject} trips={trips}/>}/>
 <Route path="archive" element={manage}/>
 <Route path="currency" element={<CurrencyConverter/>}/>
 <Route path="trips/:tripId" element={trip?<DashboardPage key={JSON.stringify([subject,trip.id])} trip={trip} destinations={destinations} subject={subject} closetAllowed={plannerAllowed} readOnly={record?.role==='viewer'}/>:unavailable}/>
 <Route path="trips/:tripId/calendar" element={record?<CalendarPage closetAllowed={plannerAllowed} key={JSON.stringify([subject,record.id])} trips={[record]} scoped/>:unavailable}/>
 <Route path="trips/:tripId/manage" element={record?manage:unavailable}/>
 <Route path="settings" element={<><h1>Settings ♡</h1><div className="editor-stack"><section className="card"><h2>Offline access</h2><strong>{trusted===subject?'Trusted device':'Offline reopening disabled'}</strong><p>Only enable on your own screen-locked device. Downloaded data is not encrypted by the app. Trust lasts 30 days.</p><button disabled={clearing||downloading} onClick={()=>{try{if(trusted===subject){forgetTrust();setTrusted('');}else{trustDevice(subject);setTrusted(subject);} }catch{setDownloadMessage('Unable to change device trust.');}}}>{trusted===subject?'Disable offline reopening':'Trust this device'}</button></section><section className="card" id="downloads"><h2>Downloaded trips</h2>{trips.length?trips.map(downloadRecord=><div key={downloadRecord.id}><strong>{downloadRecord.name}</strong><p>Download itinerary, bookings, places and lists before traveling. Documents can be saved separately.</p><button disabled={downloading||clearing||!online} onClick={()=>{setDownloading(true);setDownloadMessage('Downloading…');void downloadTrip(subject,downloadRecord).then(()=>setDownloadMessage('Trip downloaded on this device.'),()=>setDownloadMessage('Download failed. Retry when connected.')).finally(()=>setDownloading(false));}}>{downloading?'Downloading…':'Download trip'}</button></div>):<p>Create a trip first.</p>}</section><section className="card"><h2>Account &amp; storage</h2><p>Clearing downloads affects this device only. Pending edits must be synced first.</p><div className="editor-actions"><button disabled={clearing||downloading} onClick={()=>{if(window.confirm('Clear downloaded data from this device?'))void clearLocal(subject,false);}}>Clear downloads</button><button disabled={clearing||downloading} onClick={()=>{if(window.confirm('Sign out and clear local data?'))void clearLocal(subject,true);}}>Sign out</button></div></section><p role="status">{downloadMessage}</p></div></>}/>
 <Route path="trips/:tripId/explore" element={trip?<ExplorePage closetAllowed={plannerAllowed} trip={trip} demo={false} readOnly={record?.role==='viewer'} currencies={Object.fromEntries(destinations.map(d=>[d.id,d.currency]))}/>:unavailable}/>
 <Route path="trips/:tripId/explore/:destinationId" element={trip?<DestinationPage closetAllowed={plannerAllowed} trip={trip} demo={false} readOnly={record?.role==='viewer'} currencies={Object.fromEntries(destinations.map(d=>[d.id,d.currency]))}/>:unavailable}/>
 <Route path="trips/:tripId/members" element={record?.role==='admin'?<MembersPage key={JSON.stringify([subject,record.id])} tripId={record.id}/>:unavailable}/>
 <Route path="trips/:tripId/documents" element={record?<DocumentsPage subject={subject} key={record.id} tripId={record.id} readOnly={record.role==='viewer'}/>:unavailable}/>
 <Route path="trips/:tripId/currency" element={<CurrencyConverter/>}/>
 <Route path="trips/:tripId/expenses" element={trip?<ExpensesPage subject={subject} key={JSON.stringify([subject,trip.id])} trip={trip} readOnly={record?.role==='viewer'}/>:unavailable}/>
 <Route path="trips/:tripId/bookings" element={trip&&record?<BookingsPage key={record.id} destinations={loaded===selected?destinations:[]} tripId={record.id} readOnly={record.role==='viewer'}/>:unavailable}/>
 <Route path="trips/:tripId/lists" element={record&&subject?<LiveListsPage destinations={loaded===selected?destinations:[]} tripStart={record.startDate} tripEnd={record.endDate} closetAllowed={plannerAllowed} key={JSON.stringify([subject,record.id])} scope={{accountId:subject,tripId:record.id}} readOnly={record.role==='viewer'}/>:unavailable}/>
 <Route path="*" element={<Navigate to="/trips" replace/>}/>
 </Route></Routes>;
}
