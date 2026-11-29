import {useEffect,useRef,useState} from 'react';
import {Trash2} from 'lucide-react';

type Request={title:string;message:string;action:()=>void};
export function useDeleteConfirmation(){
 const [request,setRequest]=useState<Request|null>(null);
 const dialog=useRef<HTMLDialogElement>(null);
 const cancel=useRef<HTMLButtonElement>(null);
 useEffect(()=>{const node=dialog.current;if(request&&node&&!node.open){node.showModal();cancel.current?.focus();}else if(!request&&node?.open)node.close();},[request]);
 function ask(title:string,message:string,action:()=>void){setRequest({title,message,action});}
 const modal=<dialog ref={dialog} className="delete-confirmation" aria-label={request?.title||'Confirm deletion'} onCancel={e=>{e.preventDefault();setRequest(null);}} onClick={e=>{if(e.target===e.currentTarget)setRequest(null);}}>
 {request&&<div className="delete-confirmation-content"><Trash2 size={24} aria-hidden="true"/><h2>{request.title}</h2><p>{request.message}</p><div className="delete-confirmation-actions"><button ref={cancel} type="button" data-action="cancel" onClick={()=>setRequest(null)}>Cancel</button><button type="button" data-action="delete" onClick={()=>{const action=request.action;setRequest(null);action();}}>Delete</button></div></div>}
 </dialog>;
 return {ask,modal};
}
