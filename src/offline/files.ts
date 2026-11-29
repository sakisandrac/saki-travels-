import {offlineDb} from './database';
import {accountApi} from '../features/trips/accountApi';
import {MAX_DOCUMENT_BYTES,validDocument,type TravelDocument} from '../../shared/documents';
export type OfflineFile={subject:string;tripId:string;id:string;name:string;blob:Blob};
export async function saveFile(subject:string,tripId:string,doc:TravelDocument){
 if((await accountApi().initialize()).subject!==subject)throw Error('Account changed');
 const r=await fetch('/api/trips/'+encodeURIComponent(tripId)+'/documents/'+encodeURIComponent(doc.id),{credentials:'same-origin',cache:'no-store',redirect:'error'});
 if(!r.ok)throw Error('Document unavailable');
 const blob=await r.blob();if(blob.size!==doc.size||blob.size>MAX_DOCUMENT_BYTES||blob.type!==doc.type)throw Error('Invalid document');
 if((await accountApi().initialize()).subject!==subject)throw Error('Account changed');
 await offlineDb.files.put({subject,tripId,id:doc.id,name:doc.name,blob});
}
export function openFile(file:OfflineFile){const url=URL.createObjectURL(file.blob),a=document.createElement('a');a.href=url;a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);}
