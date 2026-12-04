import {describe,it,expect} from 'vitest';
import {filterBills,personColor} from './billFilters';
const rows=[{person:'A',paid:1,cleared:0,autopay:1},{person:'B',paid:0,cleared:0,autopay:0},{person:'',paid:1,cleared:1,autopay:0}];
describe('bill filters',()=>{it('combines filters',()=>expect(filterBills(rows,'person:A','pending')).toEqual([rows[0]]));it('finds unassigned',()=>expect(filterBills(rows,'none','all')).toEqual([rows[2]]));it('keeps cleared separate',()=>expect(filterBills(rows,'all','cleared')).toEqual([rows[2]]));it('keeps colors stable',()=>expect(personColor(' A ')).toEqual(personColor('a')));});

it('gives household members distinct colors',()=>expect(new Set(['Saki','Mom','Noah'].map(p=>personColor(p).background)).size).toBe(3));
