import {describe,it,expect} from 'vitest';
import {checklistChanges} from './changes';
import type {StoredItem} from './types';
const item:StoredItem={id:'a',name:'Passport',category:'Essentials',owner:'Me',kind:'packing',quantity:1,location:'Purse',notes:'',done:false,version:2,deletedAt:null};
describe('checklist changes',()=>{
 it('ignores unchanged items',()=>expect(checklistChanges([item],[item])).toEqual([]));
 it('preserves version on edit',()=>expect(checklistChanges([item],[{...item,done:true}])).toEqual([{...item,done:true}]));
 it('creates at version zero',()=>expect(checklistChanges([],[item])[0].version).toBe(0));
 it('queues deletion as tombstone',()=>expect(checklistChanges([item],[],'now')).toEqual([{...item,deletedAt:'now'}]));
});
