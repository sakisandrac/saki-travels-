import {describe,it,expect} from 'vitest';
import {monthlyOccurrence} from './monthlyOccurrence';
describe('monthlyOccurrence',()=>{
 const s={startMonth:'2026-12',day:31,startNumber:3};
 it('clamps short months and advances installments',()=>expect(monthlyOccurrence(s,'2027-02',6)).toEqual({date:'2027-02-28',number:5}));
 it('does not generate before start or after final installment',()=>{expect(monthlyOccurrence(s,'2026-11',6)).toBeNull();expect(monthlyOccurrence(s,'2027-04',6)).toBeNull();});
 it('supports indefinite bills',()=>expect(monthlyOccurrence(s,'2027-02',null)?.number).toBeNull());
});
