import {validDate} from './tripValidation';
export const categories=['food','shopping','transport','hotel','activities','other'] as const;
export type ExpenseFields={title:string;date:string;destinationId:string|null;currency:string;amountMinor:number;category:typeof categories[number];paidBy:string;notes:string};
export type Expense=ExpenseFields&{id:string;version:number};
export type ExpenseWrite=ExpenseFields&{baseVersion:number;deleted:boolean};
export function currencyDigits(currency:string){return new Intl.NumberFormat('en',{style:'currency',currency}).resolvedOptions().maximumFractionDigits??2;}
export function minorAmount(value:string,currency:string):number|null{
 if(!/^\d{1,10}(\.\d{1,3})?$/.test(value))return null;
 const digits=currencyDigits(currency),[whole,fraction='']=value.split('.');
 if(fraction.length>digits)return null;
 const n=Number(whole)*10**digits+Number(fraction.padEnd(digits,'0'));
 return Number.isSafeInteger(n)&&n>0&&n<=1e12?n:null;
}
export function parseExpense(raw:unknown):ExpenseWrite|null{
 if(!raw||typeof raw!=='object')return null;const v=raw as ExpenseWrite;
 if(typeof v.title!=='string'||!v.title.trim()||v.title.length>150||typeof v.date!=='string'||!validDate(v.date)||typeof v.currency!=='string'||!/^[A-Z]{3}$/.test(v.currency)||!Number.isSafeInteger(v.amountMinor)||v.amountMinor<=0||v.amountMinor>1e12||!categories.includes(v.category)||typeof v.paidBy!=='string'||v.paidBy.length>100||typeof v.notes!=='string'||v.notes.length>2000||!(v.destinationId===null||typeof v.destinationId==='string'&&/^[a-zA-Z0-9_-]{1,128}$/.test(v.destinationId))||!Number.isSafeInteger(v.baseVersion)||v.baseVersion<0||v.baseVersion>=Number.MAX_SAFE_INTEGER||typeof v.deleted!=='boolean'||(v.deleted&&!v.baseVersion))return null;
 return {title:v.title.trim(),date:v.date,currency:v.currency,amountMinor:v.amountMinor,category:v.category,paidBy:v.paidBy.trim(),notes:v.notes,destinationId:v.destinationId,baseVersion:v.baseVersion,deleted:v.deleted};
}
export function totals(items:Expense[]){const result:Record<string,number>={};for(const x of items)result[x.currency]=(result[x.currency]??0)+x.amountMinor;return result;}
export function convert(amount:number,fromRate:number,toRate:number){return Number.isFinite(amount)&&amount>=0&&Number.isFinite(fromRate)&&fromRate>0&&Number.isFinite(toRate)&&toRate>0?amount/fromRate*toRate:null;}
