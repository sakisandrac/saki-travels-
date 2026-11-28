import {describe,it,expect} from 'vitest';
import {defaultItems,applyTemplate,familyTemplate,seasonalTemplate} from './templates';
describe('packing templates',()=>{
  it('starts with unchecked items and diapers',()=>{const items=defaultItems();expect(items.length).toBeGreaterThan(0);expect(items.every(i=>!i.done)).toBe(true);expect(items.some(i=>i.name==='Diapers')).toBe(true);});
  it('creates independent copies',()=>{const a=defaultItems(),b=defaultItems();a[0].name='Changed';expect(b[0].name).not.toBe('Changed');expect(a[0].id).not.toBe(b[0].id);});
  it('does not duplicate existing items or reset completion',()=>{const a=defaultItems();a[0].done=true;expect(applyTemplate(a,familyTemplate)).toEqual(a);});
  it('adds seasonal items for selected person',()=>{const a=applyTemplate([],seasonalTemplate('Child','cold'));expect(a.every(i=>i.owner==='Child')).toBe(true);expect(a.some(i=>i.name==='Winter coat')).toBe(true);});
});
