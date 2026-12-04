import {describe,it,expect} from 'vitest';
import {financeTotals} from './financeTotals';
const b={id:'b',name:'Bill',person:'',due_date:'2026-12-01',amount_cents:100,paid:1,cleared:0};
const i={id:'i',name:'Income',person:'',due_date:'2026-12-01',expected_cents:300,actual_cents:250,received:1};
describe('finance totals',()=>{it('keeps sent and cleared separate',()=>expect(financeTotals([b],[i])).toMatchObject({projected:200,actual:150,bank:250,pendingBank:100}));it('does not count unreceived actual amounts',()=>expect(financeTotals([],[{...i,received:0}])).toMatchObject({received:0,pendingIncome:300}));it('counts unknown amounts separately',()=>expect(financeTotals([{...b,amount_cents:null}],[{...i,expected_cents:null}])).toMatchObject({unknownBills:1,unknownIncome:1}));});
