import type {Itinerary} from '../../../shared/types/itinerary';
import type {DayWrite,ActivityWrite} from '../../../shared/itineraryValidation';
export function itineraryApi(destinationId:string,fetcher:typeof fetch=fetch){
 const base='/api/destinations/'+encodeURIComponent(destinationId);
 async function request(path:string,init?:RequestInit){const response=await fetcher(base+path,{...init,credentials:'same-origin',cache:'no-store',redirect:'error'});if(!response.ok)throw new Error('Itinerary request failed ('+response.status+')');return response.json();}
 return {async load():Promise<Itinerary>{const data=await request('/itinerary');if(!Array.isArray(data?.days)||!Array.isArray(data?.activities))throw new Error('Invalid itinerary');return data;},async save(kind:'days'|'activities',id:string,value:DayWrite|ActivityWrite,targetDestinationId?:string){const result=await request('/'+kind+'/'+encodeURIComponent(id),{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({...value,targetDestinationId})});if(result?.id!==id||result.version!==value.baseVersion+1)throw new Error('Invalid save response');}};
}
