import {describe,it,expect} from 'vitest';
import {mapLink,activityDraft} from './location';
import type {SavedPlace} from '../../../shared/types/places';
const p:SavedPlace={id:'p',destinationId:'d',version:1,name:'Cafe',category:'cafe',neighborhood:'',address:'Main Street',localAddress:'',latitude:null,longitude:null,mapsUrl:'',websiteUrl:'',openingHours:'',priority:'normal',status:'want',notes:'Private place notes'};
describe('location helpers',()=>{it('uses coordinates when present',()=>expect(mapLink({...p,latitude:0,longitude:1})).toContain('0%2C1'));it('falls back to address',()=>expect(mapLink(p)).toContain('Cafe%2C%20Main%20Street'));it('copies location but not private notes',()=>expect(activityDraft(p)).toEqual({placeId:'p',title:'Cafe',address:'Main Street',notes:''}));});
