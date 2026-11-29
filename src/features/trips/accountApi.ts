import type {DestinationWrite} from '../../../shared/destinationValidation';
import type {NewTrip} from '../../../shared/tripValidation';
import type {Role,TripRecord,DestinationRecord} from '../../../shared/types/core';
export type Account={id:string;subject:string};
export type MemberTrip=TripRecord&{role:Role};
export function accountApi(fetcher:typeof fetch=fetch){
 async function read<T>(path:string,init?:RequestInit):Promise<T>{
  const response=await fetcher(path,{...init,credentials:'same-origin',cache:'no-store',redirect:'error'});
  if(!response.ok)throw new Error('Account request failed ('+response.status+')');
  return response.json() as Promise<T>;
 }
 return {
  async initialize():Promise<Account>{
   const account=await read<Account>('/api/account',{method:'POST',headers:{'content-type':'application/json'},body:'{}'});
   if(typeof account?.id!=='string'||!account.id||typeof account.subject!=='string'||!account.subject)throw new Error('Invalid account');
   return account;
  },
  async createTrip(trip:NewTrip):Promise<string>{
   const result=await read<{id:string}>('/api/trips',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(trip)});
   if(typeof result?.id!=='string'||!result.id)throw new Error('Invalid trip ID');
   return result.id;
  },
  async updateTrip(id:string,value:NewTrip,baseVersion:number):Promise<void>{
   await read('/api/trips/'+encodeURIComponent(id),{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({...value,baseVersion})});
  },
  async archive(id:string,baseVersion:number,archived:boolean,destinationId?:string):Promise<void>{await read('/api/trips/'+encodeURIComponent(id)+(destinationId?'/destinations/'+encodeURIComponent(destinationId):'')+'/archive',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({baseVersion,archived})});},
  async archivedDestinations(id:string):Promise<{id:string;name:string;version:number}[]>{return (await read<{destinations:{id:string;name:string;version:number}[]}>('/api/trips/'+encodeURIComponent(id)+'/archive')).destinations;},
  async trips(archived=false):Promise<MemberTrip[]>{const result=await read<{trips:MemberTrip[]}>('/api/trips'+(archived?'?archived=true':''));if(!Array.isArray(result?.trips))throw new Error('Invalid trips');return result.trips;},
  async saveDestination(tripId:string,id:string,value:DestinationWrite):Promise<number>{
   const result=await read<{id:string;version:number}>('/api/trips/'+encodeURIComponent(tripId)+'/destinations/'+encodeURIComponent(id),{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify(value)});
   if(result?.id!==id||result.version!==value.baseVersion+1)throw new Error('Invalid destination response');
   return result.version;
  },
  async destinations(tripId:string):Promise<DestinationRecord[]>{const result=await read<{destinations:DestinationRecord[]}>('/api/trips/'+encodeURIComponent(tripId)+'/destinations');if(!Array.isArray(result?.destinations))throw new Error('Invalid destinations');return result.destinations;}
 };
}
