export const placeCategories=['shopping','restaurant','cafe','entertainment','sightseeing','other'] as const;
export type PlaceCategory=typeof placeCategories[number];
export type PlaceFields={name:string;category:PlaceCategory;neighborhood:string;address:string;localAddress:string;latitude:number|null;longitude:number|null;mapsUrl:string;websiteUrl:string;openingHours:string;priority:'normal'|'must_visit';status:'want'|'visited'|'skipped';notes:string;descriptionAttribution?:string;imageUrl?:string;imageAttribution?:string};
export type SavedPlace=PlaceFields&{id:string;destinationId:string;version:number};
export type PlaceWrite=PlaceFields&{baseVersion:number;deleted:boolean};
