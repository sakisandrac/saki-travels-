import {Settings,RefreshCw,CloudUpload} from 'lucide-react';
import {useDeleteConfirmation} from '../../../components/ui/useDeleteConfirmation';
import {useOnline} from '../../../offline/connectivity';
import {useEffect,useRef,useState} from 'react';
import type {Scope} from '../../../../shared/types/sync';
import {locations,type Item,type StoredItem} from '../types';
import {cachedChecklist,refreshChecklist,flushChecklist,queueChecklist} from '../sync';
import {offlineDb} from '../../../offline/database';
import {pendingEdits} from '../../../offline/mutationQueue';
import {checklistChanges} from '../changes';
import {TravelCloset} from './TravelCloset';
import {Link,useSearchParams,useOutletContext} from 'react-router-dom';
import {ListsPage} from './ListsPage';
import type {DestinationRecord} from '../../../../shared/types/core';
export function LiveListsPage({destinations=[],scope,readOnly,tripStart,tripEnd,closetAllowed=false}:{destinations?:DestinationRecord[];scope:Scope;readOnly:boolean;tripStart?:string;tripEnd?:string;closetAllowed?:boolean}){
 const [params]=useSearchParams();
 const {ask,modal}=useDeleteConfirmation();
 const online=useOnline();
 const [items,setItems]=useState<StoredItem[]>([]),[ready,setReady]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const outlet=useOutletContext<{setPackingStatus:(status:string)=>void}|null>();
 const setPackingStatus=outlet?.setPackingStatus;
 useEffect(()=>{setPackingStatus?.(busy?'Working…':message);return()=>setPackingStatus?.('');},[busy,message,setPackingStatus]);
 const [bags,setBags]=useState({names:locations,version:0}),[manage,setManage]=useState(false),[bagError,setBagError]=useState(''),[bagReady,setBagReady]=useState(false);
 const bagUrl='/api/trips/'+encodeURIComponent(scope.tripId)+'/bags';
 async function loadBags(){const res=await fetch(bagUrl,{cache:'no-store'});if(!res.ok)throw Error('bags');setBags(await res.json());setBagReady(true);}
 async function changeBag(old:string,name:string){await run(async()=>{setBagError('');if((await pendingEdits(scope)).some(m=>m.entity==='checklist')){setBagError('Sync pending checklist changes first.');return;}const res=await fetch(bagUrl,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({old,name,version:bags.version})});if(!res.ok){setBagError('Unable to change bag. Refresh and check the name.');return;}setBags(await res.json());await load();});}
 const locked=useRef(false),mounted=useRef(false);
 async function run(action:()=>Promise<void>){
  if(locked.current)return;locked.current=true;setBusy(true);
  try{await action();}catch{if(mounted.current)setMessage('Unable to finish. Local pending changes are retained.');}
  finally{if(mounted.current){setBusy(false);}locked.current=false;}
 }
 async function load(){await refreshChecklist(scope);if(navigator.onLine){try{await loadBags();setBagError('');}catch{setBagReady(false);setBagError('Custom bags unavailable. Your checklist is still available.');}}if(mounted.current){setItems(await cachedChecklist(scope));setReady(true);const pending=(await pendingEdits(scope)).some(m=>m.entity==='checklist');setMessage(pending?'Changes waiting to sync.':'Up to date');}}
 async function sync(){const result=await flushChecklist(scope);if(result==='saved'){await load();}else if(mounted.current){setItems(await cachedChecklist(scope));setMessage(result==='conflict'?'Conflict: changes retained locally. Resolution is not available yet.':'Saved on this device; waiting to sync.');}}
 useEffect(()=>{mounted.current=true;void run(async()=>{if(!navigator.onLine){const downloaded=await offlineDb.downloads.get([scope.accountId,scope.tripId]);if(downloaded&&mounted.current){setItems(await cachedChecklist(scope));setReady(true);setMessage('Offline copy; changes wait to sync.');}}else await load();});return()=>{mounted.current=false;};},[]);
 useEffect(()=>{const reconnect=()=>{if(!readOnly)void run(sync);else void run(load);};window.addEventListener('online',reconnect);return()=>window.removeEventListener('online',reconnect);},[]);
 function change(next:Item[]){if(readOnly)return;void run(async()=>{
  const changes=checklistChanges(items,next);
  await offlineDb.transaction('rw',offlineDb.records,offlineDb.mutations,async()=>{for(const item of changes)await queueChecklist(scope,item);});
  if(mounted.current){setItems(await cachedChecklist(scope));setMessage('Saved on this device.');}
  if(navigator.onLine)await sync();
 });}
 const actions=<div className="editor-actions journal-heading-actions"><Link className="journal-icon-action" aria-label="Manage trip" title="Manage trip" to={"/trips/"+encodeURIComponent(scope.tripId)+"/manage"}><Settings size={20} aria-hidden="true"/></Link><button className="journal-icon-action" aria-label="Refresh packing" title="Refresh packing" disabled={busy||!online} onClick={()=>void run(load)}><RefreshCw size={20} aria-hidden="true"/></button>{!readOnly&&<button className="journal-icon-action" aria-label="Sync packing" title="Sync packing" disabled={busy||!ready||!online} onClick={()=>void run(sync)}><CloudUpload size={20} aria-hidden="true"/></button>}</div>;
 return <>{modal}{!setPackingStatus&&<span role="status">{busy?'Working…':message}</span>}{!ready&&actions}
 {bagError&&!manage&&<p role="status">{bagError}</p>}{manage&&<section className="packing-controls"><div className="packing-move-heading"><strong>Manage bags</strong><button onClick={()=>setManage(false)}>Done</button></div>{bags.names.filter(n=>n!=='Not assigned').map(n=><form key={n} className="editor-actions" onSubmit={e=>{e.preventDefault();void changeBag(n,String(new FormData(e.currentTarget).get('name')));}}><input aria-label={'Rename '+n} name="name" defaultValue={n} required maxLength={80}/><button disabled={busy||!online||!bagReady}>Rename</button><button data-action="delete" type="button" disabled={busy||!online||!bagReady} onClick={()=>{ask('Delete bag?', 'Remove '+n+' and move its items to Not assigned?',()=>void changeBag(n,''));}}>Delete</button></form>)}<form className="editor-actions" onSubmit={e=>{e.preventDefault();void changeBag('',String(new FormData(e.currentTarget).get('name')));}}><input name="name" aria-label="New bag name" placeholder="New bag name" required maxLength={80}/><button disabled={busy||!online||!bagReady}>+ Add bag</button></form>{bagError&&<p role="alert">{bagError}</p>}</section>}{ready?<ListsPage headingActions={actions} bags={bags.names} travelCloset={closetAllowed&&online?<TravelCloset destinations={destinations} tripStart={tripStart} tripEnd={tripEnd} tripId={scope.tripId} items={items} bags={bags.names} onChange={change} readOnly={readOnly||busy} seed={params.get('closetItem')||undefined}/>:undefined} manageBags={online&&bagReady&&!readOnly?()=>setManage(true):undefined} items={items} onChange={change} demo={false} readOnly={readOnly||busy}/>:<p>Connect to load your checklist.</p>}</>;
}
