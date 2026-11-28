import {useEffect,useRef,useState} from 'react';
import type {Scope} from '../../../../shared/types/sync';
import type {Item,StoredItem} from '../types';
import {cachedChecklist,refreshChecklist,flushChecklist,queueChecklist} from '../sync';
import {offlineDb} from '../../../offline/database';
import {pendingEdits} from '../../../offline/mutationQueue';
import {checklistChanges} from '../changes';
import {ListsPage} from './ListsPage';
export function LiveListsPage({scope,readOnly}:{scope:Scope;readOnly:boolean}){
 const [items,setItems]=useState<StoredItem[]>([]),[ready,setReady]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const locked=useRef(false),mounted=useRef(false);
 async function run(action:()=>Promise<void>){
  if(locked.current)return;locked.current=true;setBusy(true);
  try{await action();}catch{if(mounted.current)setMessage('Unable to finish. Local pending changes are retained.');}
  finally{if(mounted.current){setBusy(false);}locked.current=false;}
 }
 async function load(){await refreshChecklist(scope);if(mounted.current){setItems(await cachedChecklist(scope));setReady(true);const pending=(await pendingEdits(scope)).some(m=>m.entity==='checklist');setMessage(pending?'Changes waiting to sync.':'Up to date');}}
 async function sync(){const result=await flushChecklist(scope);if(result==='saved'){await load();}else if(mounted.current){setItems(await cachedChecklist(scope));setMessage(result==='conflict'?'Conflict: changes retained locally. Resolution is not available yet.':'Saved on this device; waiting to sync.');}}
 useEffect(()=>{mounted.current=true;void run(load);return()=>{mounted.current=false;};},[]);
 function change(next:Item[]){if(readOnly)return;void run(async()=>{
  const changes=checklistChanges(items,next);
  await offlineDb.transaction('rw',offlineDb.records,offlineDb.mutations,async()=>{for(const item of changes)await queueChecklist(scope,item);});
  if(mounted.current){setItems(await cachedChecklist(scope));setMessage('Saved on this device.');}
  await sync();
 });}
 return <><p role="status">{busy?'Working…':message}</p><div className="editor-actions"><button disabled={busy} onClick={()=>void run(load)}>Refresh</button>{!readOnly&&<button disabled={busy||!ready} onClick={()=>void run(sync)}>Sync pending changes</button>}</div>
 {ready?<ListsPage items={items} onChange={change} demo={false} readOnly={readOnly||busy}/>:<p>Connect to load your checklist.</p>}</>;
}
