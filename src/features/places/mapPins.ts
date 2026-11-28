import type {SavedPlace} from '../../../shared/types/places';
import type {Activity} from '../../../shared/types/itinerary';
export type MapPin={place:SavedPlace;latitude:number;longitude:number;scheduled:boolean};
export function mapPins(places:SavedPlace[],activities:Activity[],includeOther:boolean):MapPin[]{
 const scheduled=new Set(activities.filter(a=>a.status!=='skipped').map(a=>a.placeId));
 return places.flatMap(p=>p.latitude!==null&&p.longitude!==null&&Number.isFinite(p.latitude)&&Number.isFinite(p.longitude)&&Math.abs(p.latitude)<=90&&Math.abs(p.longitude)<=180&&(includeOther||scheduled.has(p.id))?[{place:p,latitude:p.latitude,longitude:p.longitude,scheduled:scheduled.has(p.id)}]:[]);
}
