import {describe,it,expect} from 'vitest';
import {upcomingBills,pickAdventure,type SummaryBill} from './lifeDashboardModel';
import type {MemberTrip} from '../trips/accountApi';
const bill=(id:string,due_date:string,paid=0,amount_cents:number|null=100):SummaryBill=>({id,name:id,due_date,paid,amount_cents,person:'Saki'});
const trip=(id:string,startDate:string,endDate:string)=>({id,startDate,endDate} as MemberTrip);
describe('private dashboard summary',()=>{
 it('shows only unpaid bills within the inclusive seven-day window across months',()=>{
  expect(upcomingBills([bill('old','2026-12-29'),bill('last','2027-01-05',0,null),bill('today','2026-12-30'),bill('paid','2027-01-01',1),bill('late','2027-01-06')],'2026-12-30','2027-01-05').map(b=>b.id)).toEqual(['today','last']);
 });
 it('prioritizes an active adventure over future trips',()=>{
  expect(pickAdventure([trip('future','2027-01-03','2027-01-05'),trip('active','2026-12-29','2027-01-01')],'2026-12-30')?.id).toBe('active');
 });
 it('finds the earliest upcoming trip and excludes past adventures',()=>{
  expect(pickAdventure([trip('later','2027-02-01','2027-02-03'),trip('past','2026-12-01','2026-12-02'),trip('next','2027-01-03','2027-01-05')],'2026-12-30')?.id).toBe('next');
  expect(pickAdventure([trip('past','2026-12-01','2026-12-02')],'2026-12-30')).toBeUndefined();
 });
});
