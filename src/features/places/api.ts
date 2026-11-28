import type {SavedPlace,PlaceWrite} from '../../../shared/types/places';
import {parsePlace} from '../../../shared/placeValidation';
export function placesApi(destinationId:string,fetcher:typeof fetch=fetch){
 const base='/api/destinations/'+encodeURIComponent(destinationId)+'/places';
 async function request(path:string,init?:RequestInit){const response=await fetcher(base+path,{...init,credentials:'same-origin',cache:'no-store',redirect:'error'});if(!response.ok)throw new Error('Place request failed');return response.json();}
 return {async load():Promise<SavedPlace[]>{const data=await request('');if(!Array.isArray(data?.places))throw new Error('Invalid places');return data.places.map((p:SavedPlace)=>{const v=parsePlace({...p,baseVersion:p.version,deleted:false});if(!v||p.destinationId!==destinationId||typeof p.id!=='string'||p.version<1)throw new Error('Invalid place');const {baseVersion,deleted,...fields}=v;return {...fields,id:p.id,destinationId,version:baseVersion};});},async save(id:string,v:PlaceWrite){const result=await request('/'+encodeURIComponent(id),{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify(v)});if(result?.id!==id||result.version!==v.baseVersion+1)throw new Error('Invalid save response');}};
}
