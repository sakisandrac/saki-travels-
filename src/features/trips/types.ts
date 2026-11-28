export type Destination = { id: string; city: string; country: string; flag: string; arrivalDate: string; departureDate: string; notes: string };
export type Trip = { id: string; name: string; startDate: string; endDate: string; destinations: Destination[] };
