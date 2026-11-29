import {useState} from 'react';
import {convert} from '../../../shared/expenses';
import {Card} from '../../components/Card';
const currencies=['USD','THB','JPY'];
export function CurrencyConverter(){
 const [amount,setAmount]=useState('100'),[from,setFrom]=useState('THB'),[to,setTo]=useState('USD'),[rates,setRates]=useState<Record<string,string>>(()=>{try{const saved=JSON.parse(localStorage.getItem('saki-manual-rates')??'null');return {USD:'1',THB:typeof saved?.THB==='string'?saved.THB:'',JPY:typeof saved?.JPY==='string'?saved.JPY:''};}catch{return {USD:'1',THB:'',JPY:''};}});
 const result=amount.trim()?convert(Number(amount),Number(rates[from]),Number(rates[to])):null;
 function rate(c:string,v:string){const next={...rates,[c]:v};setRates(next);try{localStorage.setItem('saki-manual-rates',JSON.stringify(next));}catch{/* calculator remains usable */}}
 return <Card><h2>Currency converter ♡</h2><p>Manual rates, not live market quotes. Enter local currency per 1 USD.</p><div className="editor-form">{currencies.slice(1).map(c=><label key={c}>1 USD = {c}<input type="number" min="0" step="any" value={rates[c]} onChange={e=>rate(c,e.target.value)}/></label>)}<label>Amount<input type="number" min="0" step="any" value={amount} onChange={e=>setAmount(e.target.value)}/></label><label>From<select value={from} onChange={e=>setFrom(e.target.value)}>{currencies.map(c=><option key={c}>{c}</option>)}</select></label><label>To<select value={to} onChange={e=>setTo(e.target.value)}>{currencies.map(c=><option key={c}>{c}</option>)}</select></label><p aria-live="polite">{result===null||!Number.isFinite(result)?'Enter valid rates and amount.':new Intl.NumberFormat('en',{style:'currency',currency:to}).format(result)}</p></div></Card>;
}
