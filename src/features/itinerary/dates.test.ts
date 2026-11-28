import {describe,it,expect} from 'vitest';
import {itineraryDates} from './dates';
describe('itinerary dates',()=>{it('crosses year boundary',()=>expect(itineraryDates('2026-12-31','2027-01-02')).toEqual(['2026-12-31','2027-01-01','2027-01-02']));it('rejects invalid dates',()=>expect(itineraryDates('2027-02-30','2027-03-01')).toEqual([]));it('rejects reversed range',()=>expect(itineraryDates('2027-01-02','2027-01-01')).toEqual([]));});
