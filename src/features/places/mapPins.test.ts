import {describe,it,expect} from 'vitest';
import {mapPins} from './mapPins';
import type {SavedPlace} from '../../../shared/types/places';
import type {Activity} from '../../../shared/types/itinerary';
const p:SavedPlace={id:'p',destinationId:'d',name:'Cafe',category:'cafe',neighborhood:'',address:'',localAddress:'',latitude:0,longitude:0,mapsUrl:'',websiteUrl:'',openingHours:'',priority:'normal',status:'want',notes:'',version:1};
const a:Activity={id:'a',destinationId:'d',dayId:'day',placeId:'p',title:'Cafe',startTime:null,endTime:null,address:'',estimatedCostMinor:null,currency:'JPY',status:'planned',sortOrder:0,notes:'',version:1};
describe('map pins',()=>{it('filters to scheduled places',()=>expect(mapPins([p,{...p,id:'q'}],[a],false).map(x=>x.place.id)).toEqual(['p']));it('includes other places when requested',()=>expect(mapPins([p,{...p,id:'q'}],[a],true).map(x=>x.scheduled)).toEqual([true,false]));it('omits missing coordinates and skipped activities',()=>expect(mapPins([p,{...p,id:'q',latitude:null}],[{...a,status:'skipped'}],false)).toEqual([]));});
