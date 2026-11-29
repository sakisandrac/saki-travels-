import {useEffect,useState} from 'react';
import {recentZones,rememberZone,zoneGroups} from './recentTimezones';
type Props={name:string;defaultValue?:string;required?:boolean};
const intl=Intl as typeof Intl & {supportedValuesOf?:(key:string)=>string[]};
function values(key:string,fallback:string[]){try{return intl.supportedValuesOf?.(key)??fallback;}catch{return fallback;}}
const zones=Array.from(new Set(['UTC','Asia/Tokyo','Asia/Bangkok','America/Denver',...values('timeZone',['America/New_York','America/Los_Angeles','Europe/London','Europe/Paris','Asia/Singapore','Australia/Sydney'])])).sort();
const currencies=Array.from(new Set(['USD','JPY','THB',...values('currency',['EUR','GBP','CAD','AUD','SGD','KRW','CNY','HKD','TWD'])])).sort();
function Options({name,defaultValue='',required,options,label}:{options:string[];label:(v:string)=>string}&Props){return <select name={name} defaultValue={defaultValue} required={required}><option value="">{required?'Choose an option':'Not specified'}</option>{Array.from(new Set([...options,...(defaultValue?[defaultValue]:[])])).map(v=><option key={v} value={v}>{label(v)}</option>)}</select>;}
export function TimezoneSelect({name,defaultValue='',required}:Props){
 const [recent,setRecent]=useState(recentZones);
 useEffect(()=>{const refresh=()=>setRecent(recentZones());window.addEventListener('travel-timezones-changed',refresh);window.addEventListener('storage',refresh);refresh();return()=>{window.removeEventListener('travel-timezones-changed',refresh);window.removeEventListener('storage',refresh);};},[]);
 const {first,rest}=zoneGroups(zones,recent,defaultValue);
 const option=(v:string)=><option key={v} value={v}>{v.replace(/_/g,' ').replace('/',' / ')}</option>;
 return <select name={name} defaultValue={defaultValue} required={required} onChange={e=>rememberZone(e.currentTarget.value)}><option value="">{required?'Choose an option':'Not specified'}</option>{first.length>0&&<optgroup label="Recently used">{first.map(option)}</optgroup>}<optgroup label="All time zones">{rest.map(option)}</optgroup></select>;
}
export function CurrencySelect(p:Props){return <Options {...p} options={currencies} label={v=>{try{return v+' — '+new Intl.DisplayNames(['en'],{type:'currency'}).of(v);}catch{return v;}}}/>;}
