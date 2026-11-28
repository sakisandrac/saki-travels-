import {describe,it,expect} from 'vitest';
import {toTrip} from './recordMapping';
import type {MemberTrip} from './accountApi';
import type {DestinationRecord} from '../../../shared/types/core';
const meta={createdAt:'',updatedAt:'',createdBy:'u',updatedBy:'u',version:1,deletedAt:null};
const trip:MemberTrip={...meta,id:'t',name:'Demo',description:null,startDate:'2027-04-01',endDate:'2027-04-05',baseCurrency:'USD',notes:null,role:'admin'};
const destination:DestinationRecord={...meta,id:'d',tripId:'t',city:'Kyoto',country:'Japan',timezone:'Asia/Tokyo',currency:'JPY',arrivalDate:trip.startDate,departureDate:trip.endDate,sortOrder:0,notes:null};
describe('trip view mapping',()=>{it('maps records without demo data',()=>expect(toTrip(trip,[destination]).destinations).toEqual([{id:'d',city:'Kyoto',country:'Japan',flag:'📍',arrivalDate:trip.startDate,departureDate:trip.endDate,notes:''}]));it('supports empty destinations',()=>expect(toTrip(trip,[]).destinations).toEqual([]));});
