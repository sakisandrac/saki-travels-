import type {PlaceCategory} from './places';
export type PlaceResult={name:string;address:string;latitude:number;longitude:number;attribution:string;category?:PlaceCategory;neighborhood?:string;localAddress?:string;mapsUrl?:string;websiteUrl?:string;openingHours?:string;description?:string;placeId?:string;resultType?:string;imageUrl?:string;imageAttribution?:string};
