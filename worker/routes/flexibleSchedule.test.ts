import {describe,it,expect} from 'vitest';
import {scheduledOccurrences} from './monthlyOccurrence';
describe('twice monthly schedules',()=>{
 const s={startMonth:'2026-12',day:2,secondDay:15,startNumber:9.5,step:0.5};
 it('advances half installments across months',()=>expect(scheduledOccurrences(s,'2027-01',60)).toEqual([{date:'2027-01-02',number:10.5,key:'2027-01:1'},{date:'2027-01-15',number:11,key:'2027-01:2'}]));
 it('stops after final installment',()=>expect(scheduledOccurrences(s,'2027-01',10)).toEqual([]));
 it('keeps distinct occurrences even when dates clamp',()=>expect(scheduledOccurrences({...s,day:30,secondDay:31},'2027-02',60).map(x=>x.key)).toEqual(['2027-02:1','2027-02:2']));
});
