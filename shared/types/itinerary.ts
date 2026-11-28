export type ItineraryDay={id:string;destinationId:string;date:string;title:string;notes:string;version:number};
export type ActivityStatus='planned'|'completed'|'skipped';
export type Activity={id:string;destinationId:string;dayId:string|null;placeId?:string|null;title:string;startTime:string|null;endTime:string|null;address:string;estimatedCostMinor:number|null;currency:string;status:ActivityStatus;sortOrder:number;notes:string;version:number};
export type Itinerary={days:ItineraryDay[];activities:Activity[]};
