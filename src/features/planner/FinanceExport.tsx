import {useState} from 'react';
import {Download} from 'lucide-react';
import {financeTotals,type DashboardBill,type DashboardIncome} from './financeTotals';
import {accountForecast,assignedAccount,type Account,type Assignment,type Flow} from './accountForecast';
import {installmentForecast,type InstallmentTemplate} from './installmentForecast';
import {billKind} from './billFilters';
type Cell=string|number|boolean|null;
type Row=Record<string,Cell>;
type Data=Record<string,Row[]>;
const names=['Overview','Monthly bills','Income','Recurring income','Recurring bills','Installments','Credit cards and debt','Bank accounts','Account assignments'];
const dollars=(n:Cell|undefined)=>typeof n==='number'?n/100:null;
function readable(row:Row):Row{return Object.fromEntries(Object.entries(row).map(([k,v])=>k.endsWith('_cents')?[k.replace(/_cents$/,'_usd'),dollars(v)]:[k,v]));}
function schedule(row:Row):Row{try{return JSON.parse(String(row.schedule_json))??{};}catch{return {};}}
export function exportSheets(data:Data,from:string,to:string,month:string,privateInfo:boolean):Record<string,Row[]>{
 const range=(r:Row)=>String(r.due_date).slice(0,7)>=from&&String(r.due_date).slice(0,7)<=to;
 const bills=data.bills.filter(range),income=data.income_entries.filter(range),templates=data.bill_templates,accounts=data.finance_accounts as unknown as Account[],assignments=data.finance_account_assignments as unknown as Assignment[];
 const flow=(r:Row,kind:'bill'|'income'):Flow=>({id:String(r.id),template_id:r.template_id==null?null:String(r.template_id),name:String(r.name),person:String(r.person),due_date:String(r.due_date),kind,amount:(kind==='bill'?r.amount_cents:r.expected_cents) as number|null,pending:!(kind==='bill'?r.cleared:r.received)});
 const accountName=(r:Row,k:'bill'|'income')=>accounts.find(a=>a.id===assignedAccount(flow(r,k),assignments))?.name??null;
 const template=(r:Row)=>templates.find(t=>t.id===r.template_id);
 const kind=(r:Row)=>billKind({name:String(r.name),template_id:r.template_id==null?null:String(r.template_id),installment_total:r.installment_total as number|null,category:template(r)?String(schedule(template(r)!).category??''):null});
 const months=Array.from(new Set([...bills,...income].map(r=>String(r.due_date).slice(0,7)))).sort();
 const current=new Intl.DateTimeFormat('en-CA',{year:'numeric',month:'2-digit',timeZone:'America/Denver'}).formatToParts(new Date());const currentMonth=current.find(p=>p.type==='year')?.value+'-'+current.find(p=>p.type==='month')?.value;
 const flows=[...data.bills.filter(r=>String(r.due_date).startsWith(currentMonth)).map(r=>flow(r,'bill')),...data.income_entries.filter(r=>String(r.due_date).startsWith(currentMonth)).map(r=>flow(r,'income'))];
 const result:Record<string,Row[]>={
 'Overview':months.map(m=>{const t=financeTotals(bills.filter(r=>String(r.due_date).startsWith(m)) as unknown as DashboardBill[],income.filter(r=>String(r.due_date).startsWith(m)) as unknown as DashboardIncome[]);return {month:m,expected_income_usd:t.expected/100,received_income_usd:t.received/100,bills_usd:t.billsTotal/100,paid_usd:t.sent/100,cleared_usd:t.cleared/100,remaining_usd:t.unpaid/100,estimated_leftover_usd:t.projected/100,unknown_bills:t.unknownBills,unknown_income:t.unknownIncome,exported_at:new Date().toISOString(),coverage:'Stored entries only; ungenerated months omitted'};}),
 'Monthly bills':bills.map(r=>({...readable(r),bill_type:kind(r),payment_method:r.autopay?'Auto':'Manual',bank_account:accountName(r,'bill')})),
 'Income':income.map(r=>({...readable(r),bank_account:accountName(r,'income')})),
 'Recurring income':data.income_templates.map(readable),
 'Recurring bills':templates.map(r=>({...readable(r),...readable(schedule(r))})),
 'Installments':templates.filter(r=>r.installment_total!=null).map(r=>{const f=installmentForecast(r as unknown as InstallmentTemplate,month);return {...readable(r),as_of_month:month,scheduled_progress:f?.progress??null,remaining_payments:f?.remaining??null,percent_complete:f?Math.round(f.progress/f.total*100):null,estimated_end:f?.endDate??null,monthly_usd:dollars(f?.monthly),future_scheduled_usd:dollars(f?.remainingAmount)};}),
 'Credit cards and debt':templates.filter(r=>billKind({name:String(r.name),template_id:String(r.id),installment_total:r.installment_total as number|null,category:String(schedule(r).category??'')})==='debt').map(r=>({...readable(r),balance_usd:dollars(schedule(r).balanceCents),minimum_usd:dollars(schedule(r).minimumCents)})),
 'Bank accounts':accounts.map(a=>{const f=accountForecast(a,flows,assignments);return {...readable(a as unknown as Row),forecast_month:currentMonth,estimated_month_end_usd:month===currentMonth?f.projected/100:null,unknown_assigned_pending:f.unknown,forecast_note:'Current recorded balance plus assigned pending income minus assigned uncleared bills; excludes unknown and unassigned'};}),
 'Account assignments':data.finance_account_assignments.map(r=>({...r,account_name:accounts.find(a=>a.id===r.account_id)?.name??null}))
 };
 if(!privateInfo)for(const rows of Object.values(result))for(const row of rows){delete row.person;delete row.notes;delete row.schedule_json;if('name' in row)row.name='Redacted';if('bank_account' in row)row.bank_account=null;if('account_name' in row)row.account_name=null;}
 return result;
}
export function csvCell(v:Cell|undefined){let s=v==null?'':String(v);if(typeof v==='string'&&/^[\s]*[=+@-]|^[\t\r\n]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';}
export function tableRows(rows:Row[]){const keys=Array.from(new Set(rows.flatMap(r=>Object.keys(r))));return {keys,values:rows.map(r=>keys.map(k=>r[k]??null))};}
export function FinanceExport({month,disabled}:{month:string;disabled:boolean}){
 const [open,setOpen]=useState(false),[format,setFormat]=useState('xlsx'),[period,setPeriod]=useState('month'),[from,setFrom]=useState(month),[to,setTo]=useState(month),[sections,setSections]=useState(names),[privateInfo,setPrivateInfo]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState('');
 async function run(){setBusy(true);setError('');try{
 const start=period==='all'?'0000-01':period==='year'?month.slice(0,4)+'-01':period==='custom'?from:month,end=period==='all'?'9999-12':period==='year'?month.slice(0,4)+'-12':period==='custom'?to:month;
 if(!start||!end||start>end)throw Error('Choose a valid date range.');
 const response=await fetch('/api/finance/export',{cache:'no-store'});if(!response.ok)throw Error('Unable to export finances.');
 const sheets=exportSheets(await response.json() as Data,start,end,month,privateInfo);let blob:Blob;
 if(format==='xlsx'){const {Workbook}=await import('exceljs');const book=new Workbook();for(const name of sections){const sheet=book.addWorksheet(name),{keys,values}=tableRows(sheets[name]);sheet.addRow(keys);sheet.addRows(values);sheet.getRow(1).font={bold:true};sheet.views=[{state:'frozen',ySplit:1}];sheet.columns.forEach(c=>{c.width=22;});}const buffer=await book.xlsx.writeBuffer();blob=new Blob([new Uint8Array(buffer as ArrayBuffer)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});}
 else{const {zipSync,strToU8}=await import('fflate');const entries=Object.fromEntries(sections.map(name=>{const {keys,values}=tableRows(sheets[name]);return [name.toLowerCase().replace(/ /g,'_')+'.csv',strToU8('\uFEFF'+[keys,...values].map(r=>r.map(csvCell).join(',')).join('\r\n'))];}));blob=new Blob([new Uint8Array(zipSync(entries))],{type:'application/zip'});}
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='finances-'+(period==='all'?'all':start+'_'+end)+(format==='xlsx'?'.xlsx':'.zip');document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);setOpen(false);
 }catch(e){setError(e instanceof Error?e.message:'Export failed');}finally{setBusy(false);}}
 return <><div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8}}><h1>Finances ♡</h1><button style={{background:"transparent",border:0,boxShadow:"none",padding:4,minWidth:32,minHeight:32,width:32,height:32,display:"inline-flex",alignItems:"center",justifyContent:"center",flexShrink:0,color:"#a04470"}} type="button" aria-label="Export finances" title="Export finances" disabled={disabled||busy} onClick={()=>{setFrom(month);setTo(month);setOpen(v=>!v);}}><Download size={20} aria-hidden="true"/></button></div>{open&&<section className="card editor-stack" aria-label="Export finances"><h2>Export finances</h2><label>Format<select value={format} onChange={e=>setFormat(e.target.value)}><option value="xlsx">Excel workbook</option><option value="csv">CSV files (ZIP)</option></select></label><label>Date range<select value={period} onChange={e=>setPeriod(e.target.value)}><option value="month">Selected month</option><option value="year">Selected year</option><option value="all">All stored months</option><option value="custom">Custom months</option></select></label>{period==='custom'&&<><label>From<input type="month" value={from} onChange={e=>setFrom(e.target.value)}/></label><label>To<input type="month" value={to} onChange={e=>setTo(e.target.value)}/></label></>}<div className="editor-actions"><button type="button" onClick={()=>{setSections(names);setPeriod('all');}}>Complete export</button><button type="button" onClick={()=>{setSections(names.slice(0,3));setPeriod('month');}}>Monthly report</button></div>{names.map(n=><label key={n}><input type="checkbox" checked={sections.includes(n)} onChange={e=>setSections(old=>e.target.checked?[...old,n]:old.filter(x=>x!==n))}/>{n}</label>)}<label><input type="checkbox" checked={privateInfo} onChange={e=>setPrivateInfo(e.target.checked)}/> Include names and notes (not anonymization)</label><small>Exports stored entries only, not ungenerated future months. Schedules and current balances are snapshots. Files contain private financial information.</small>{error&&<p role="alert">{error}</p>}<div className="editor-actions"><button type="button" disabled={busy||!sections.length} onClick={()=>void run()}>{busy?'Exporting…':'Download'}</button><button type="button" disabled={busy} onClick={()=>setOpen(false)}>Cancel</button></div></section>}</>;
}
