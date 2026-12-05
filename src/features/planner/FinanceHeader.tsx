import {FinanceExport} from './FinanceExport';
import {createContext,useContext} from 'react';
import {Link} from 'react-router-dom';
import {ArrowLeft,House,ChevronLeft,ChevronRight,ListChecks,Wallet,ChartNoAxesCombined} from 'lucide-react';
export type FinanceTab='overview'|'bills'|'income'|'installments'|'recurring';
type Nav={tab:FinanceTab;month:string;onMonth:(m:string)=>void;navigate:(t:FinanceTab)=>void};
export const FinanceNavContext=createContext<Nav|null>(null);
export function useFinanceNav(){const nav=useContext(FinanceNavContext);if(!nav)throw Error('Missing finance navigation');return nav;}
const tabs=[['overview','Overview',House],['bills','Bills',ListChecks],['income','Income',Wallet],['installments','Installments',ChartNoAxesCombined]] as const;
export function FinanceHeader({disabled=false}:{disabled?:boolean}){
 const {tab,month,onMonth,navigate}=useFinanceNav();
 function move(delta:number){const [y,m]=month.split('-').map(Number),d=new Date(y,m-1+delta,1);onMonth(d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'));}
 return <div className="finance-shared-header"><header className="finance-text-heading">{tab==='overview'?<Link to="/planner" className="planner-text-back"><ArrowLeft size={18}/> My journals</Link>:<button className="planner-text-back" disabled={disabled} onClick={()=>navigate(tab==='recurring'?'bills':'overview')}><ArrowLeft size={18}/> {tab==='recurring'?'Back to bills':'Back to finances'}</button>}<FinanceExport month={month} disabled={disabled}/></header><nav className="finance-bottom-nav" aria-label="Finance sections">{tabs.map(([key,label,Icon])=><button type="button" key={key} disabled={disabled} aria-current={(tab===key||(tab==='recurring'&&key==='bills'))?'page':undefined} onClick={()=>navigate(key)}><Icon size={22} aria-hidden="true"/><span>{label}</span></button>)}</nav><div className="bills-month" style={{marginBottom:12}}><button disabled={disabled} aria-label="Previous month" onClick={()=>move(-1)}><ChevronLeft/></button><h2>{new Date(month+'-01T12:00:00').toLocaleDateString('en-US',{month:'long',year:'numeric'})}</h2><button disabled={disabled} aria-label="Next month" onClick={()=>move(1)}><ChevronRight/></button></div></div>;
}
