import {PageHeading} from '../../../components/ui/PageHeading';
import {Users} from 'lucide-react';
import {useEffect,useState,type FormEvent} from 'react';
import {Card} from '../../../components/Card';
export function MembersPage({tripId}:{tripId:string}){
 const [members,setMembers]=useState<{email:string;role:string}[]>([]),[error,setError]=useState(''),[busy,setBusy]=useState(false),[ready,setReady]=useState(false);
 const url='/api/trips/'+encodeURIComponent(tripId)+'/members',options={credentials:'same-origin',cache:'no-store',redirect:'error'} as const;
 async function load(){const r=await fetch(url,options);if(!r.ok)throw Error('Unable to load members');const d=await r.json();if(!Array.isArray(d.members))throw Error('Invalid response');return d.members as {email:string;role:string}[];}
 useEffect(()=>{let active=true;void load().then(v=>{if(active){setMembers(v);setReady(true);}},()=>{if(active)setError('Unable to load members. Refresh to retry.');});return()=>{active=false;};},[tripId]);
 async function add(e:FormEvent<HTMLFormElement>){e.preventDefault();if(busy)return;const form=e.currentTarget,f=Object.fromEntries(new FormData(form));setBusy(true);setError('');try{const r=await fetch(url,{...options,method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(f)});if(!r.ok)throw Error(r.status===409?'Ask this person to sign in first, or check if already added.':'Unable to add member');setMembers(await load());form.reset();}catch(e){setError(e instanceof Error?e.message:'Unable to add member');}finally{setBusy(false);}}
 return <><PageHeading title="Family access" icon={Users}/><p>Allow the email in Cloudflare Access first, then ask them to sign in once. Add their registered email here.</p>{error&&<p role="alert">{error}</p>}{ready&&<Card>{members.map(m=><p key={m.email}>{m.email} · {m.role}</p>)}<form onSubmit={add} className="editor-form"><label>Email<input name="email" type="email" required/></label><label>Role<select name="role"><option value="editor">Can edit</option><option value="viewer">View only</option></select></label><button disabled={busy}>Add family member</button></form></Card>}</>;
}
