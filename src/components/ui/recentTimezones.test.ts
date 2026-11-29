import {describe,it,expect} from 'vitest';
import {promoteZone,zoneGroups} from './recentTimezones';
describe('recent time zones',()=>{
 it('promotes a repeated selection without duplicates',()=>expect(promoteZone(['Asia/Tokyo','Asia/Bangkok'],'Asia/Bangkok')).toEqual(['Asia/Bangkok','Asia/Tokyo']));
 it('ignores blank selections and caps history',()=>{expect(promoteZone(['UTC'],'')).toEqual(['UTC']);expect(promoteZone(Array.from({length:10},(_,i)=>String(i)),'UTC')).toHaveLength(10);});
 it('sorts remaining options and preserves legacy current values',()=>expect(zoneGroups(['UTC','Asia/Tokyo','America/Denver'],['Asia/Tokyo','Asia/Tokyo'],'Etc/GMT+7')).toEqual({first:['Asia/Tokyo'],rest:['America/Denver','Etc/GMT+7','UTC']}));
});
