import type {SavedPlace} from '../../../shared/types/places';
export function mapLink(p:SavedPlace){return p.mapsUrl||'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(p.latitude!==null&&p.longitude!==null?p.latitude+','+p.longitude:[p.name,p.address].filter(Boolean).join(', '));}
export function activityDraft(p:SavedPlace){return {placeId:p.id,title:p.name,address:p.address||p.localAddress,notes:''};}
