import {describe,it,expect} from 'vitest';
import {arrangeLook,type LookLayout} from './lookbookLayout';
const pieces=[{id:'top',category:'Tops'},{id:'skirt',category:'Bottoms'},{id:'shoes',category:'Shoes'},{id:'jacket',category:'Outerwear'},{id:'bag',category:'Bags'}];
describe('lookbook arrangements',()=>{
 it('positions top, bottom and shoes in natural vertical order',()=>{
  const rows=arrangeLook(pieces,'styled');
  const top=rows.find(p=>p.id==='top')!,bottom=rows.find(p=>p.id==='skirt')!,shoes=rows.find(p=>p.id==='shoes')!;
  expect(top.y).toBeLessThan(bottom.y);expect(bottom.y).toBeLessThan(shoes.y);
  expect(rows.find(p=>p.id==='jacket')!.x).toBeGreaterThan(top.x);
 });
 it('gives a dress a larger central garment area',()=>{
  const rows=arrangeLook([{id:'dress',category:'Dresses & One-pieces'},{id:'shoe',category:'Shoes'}],'styled');
  expect(rows[0].height).toBeGreaterThan(50);
 });
 it('keeps each garment visible once in all layouts, including large looks',()=>{
  for(const mode of ['styled','editorial','classic'] as LookLayout[]){
   for(const list of [pieces,[...pieces,...Array.from({length:7},(_,i)=>({id:'extra'+i,category:'Accessories'}))],[{id:'unknown'}]]){
    const rows=arrangeLook(list,mode);
    expect(rows.map(p=>p.id).sort()).toEqual(list.map(p=>p.id).sort());
    for(const p of rows){expect(p.x-p.width/2).toBeGreaterThanOrEqual(0);expect(p.x+p.width/2).toBeLessThanOrEqual(100);expect(p.y-p.height/2).toBeGreaterThanOrEqual(0);expect(p.y+p.height/2).toBeLessThanOrEqual(100);}
   }
  }
 });
 it('adds gentle rotations only in editorial view',()=>{
  expect(arrangeLook(pieces,'styled').every(p=>p.rotation===0)).toBe(true);
  expect(arrangeLook(pieces,'editorial').some(p=>p.rotation!==0)).toBe(true);
 });
});
