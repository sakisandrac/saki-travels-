export type DashboardBill={id:string;template_id?:string|null;name:string;person:string;due_date:string;amount_cents:number|null;paid:number;cleared:number};
export type DashboardIncome={id:string;template_id?:string|null;name:string;person:string;due_date:string;expected_cents:number|null;actual_cents:number|null;received:number};
export function financeTotals(bills:DashboardBill[],income:DashboardIncome[]){
 const sum=(values:(number|null)[])=>values.reduce<number>((s,v)=>s+(v??0),0);
 const billsTotal=sum(bills.map(b=>b.amount_cents)),sent=sum(bills.filter(b=>b.paid).map(b=>b.amount_cents)),cleared=sum(bills.filter(b=>b.cleared).map(b=>b.amount_cents));
 const expected=sum(income.map(b=>b.expected_cents)),received=sum(income.filter(b=>b.received).map(b=>b.actual_cents));
 const pendingIncome=sum(income.filter(b=>!b.received).map(b=>b.expected_cents)),unpaid=sum(bills.filter(b=>!b.paid).map(b=>b.amount_cents)),pendingBank=sum(bills.filter(b=>!b.cleared).map(b=>b.amount_cents));
 return {billsTotal,sent,cleared,expected,received,pendingIncome,unpaid,pendingBank,projected:expected-billsTotal,actual:received-sent,bank:received-cleared,unknownBills:bills.filter(b=>b.amount_cents===null).length,unknownIncome:income.filter(b=>b.expected_cents===null).length,unknownReceived:income.filter(b=>b.received&&b.actual_cents===null).length};
}
