import { describe, expect, it } from 'vitest';
import { daysUntil, formatDate, localDate } from './dates';
describe('travel dates',()=>{
  it('counts calendar days across years',()=>expect(daysUntil('2027-01-02','2026-12-31')).toBe(2));
  it('does not count negative days',()=>expect(daysUntil('2027-01-01','2027-01-02')).toBe(0));
  it('returns zero on departure day',()=>expect(daysUntil('2027-01-01','2027-01-01')).toBe(0));
  it('handles leap days',()=>expect(daysUntil('2028-03-01','2028-02-28')).toBe(2));
  it('formats date-only values without timezone drift',()=>expect(formatDate('2027-04-10')).toBe('Apr 10'));
  it('formats local calendar date',()=>expect(localDate(new Date(2027,0,2,23))).toBe('2027-01-02'));
});
