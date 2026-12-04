import {describe,it,expect} from 'vitest';
import {billKind} from './billFilters';
describe('credit card classification',()=>{it('excludes loans and lines of credit',()=>{for(const name of ['HELOC','WF LOC','PNC loan payment'])expect(billKind({name,template_id:'t'})).toBe('expense');});it('recognizes cards and explicit overrides',()=>{expect(billKind({name:'Apple Card',template_id:'t'})).toBe('debt');expect(billKind({name:'HELOC',template_id:'t',category:'debt'})).toBe('debt');});});
