import { describe,it,expect } from 'vitest';
import { validDate,validateDates } from './validation';
describe('trip dates',()=>{
  it('accepts leap day',()=>expect(validDate('2028-02-29')).toBe(true));
  it('rejects impossible dates',()=>expect(validDate('2027-02-29')).toBe(false));
  it('rejects empty dates',()=>expect(validateDates('','2027-01-01')).not.toBeNull());
  it('rejects reversed dates',()=>expect(validateDates('2027-01-02','2027-01-01')).not.toBeNull());
  it('allows same-day trips',()=>expect(validateDates('2027-01-01','2027-01-01')).toBeNull());
});
