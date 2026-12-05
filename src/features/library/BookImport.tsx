import {useState} from 'react';
import {Copy,Sparkles,Pencil} from 'lucide-react';
import {AI_PROMPT,parseImport} from './aiImport';
import type {Book} from './bookModel';
export function BookImport({onSelect,onManual,onCancel}:{onSelect:(b:Book)=>void;onManual:()=>void;onCancel:()=>void}){
 const [input,setInput]=useState(''),[error,setError]=useState(''),[copied,setCopied]=useState(false);
 async function copy(){try{await navigator.clipboard.writeText(AI_PROMPT);setCopied(true);}catch{setError('Copy unavailable. Select and copy the prompt manually.');}}
 return <section className="card library-search"><h2><Sparkles size={18}/> Import from AI</h2><p>Copy this prompt into any AI chat, then paste its JSON response below.</p><label>Universal AI prompt<textarea readOnly rows={6} value={AI_PROMPT} onFocus={e=>e.currentTarget.select()}/></label><button type="button" onClick={()=>void copy()}><Copy size={16}/> {copied?'Copied!':'Copy prompt'}</button><form onSubmit={e=>{e.preventDefault();setError('');try{onSelect(parseImport(input));}catch(e){setError(e instanceof Error?e.message:'Invalid import');}}}><label>Paste book JSON<textarea rows={8} value={input} onChange={e=>setInput(e.target.value)} required maxLength={60000}/></label>{error&&<p role="alert">{error}</p>}<button type="submit" disabled={!input.trim()}>Preview and edit</button></form><div className="library-actions"><button onClick={onManual}><Pencil size={16}/> Add manually</button><button onClick={onCancel}>Cancel</button></div></section>;
}
