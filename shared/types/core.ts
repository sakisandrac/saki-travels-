export type Role = 'admin' | 'editor' | 'viewer';
export type TripMember = { tripId: string; userId: string; role: Role };
export type RecordMetadata = {
  id: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
  version: number;
  deletedAt: string | null;
};
export type TripRecord = RecordMetadata & {
  name: string; description: string | null; startDate: string; endDate: string;
  baseCurrency: string; notes: string | null;
};
export type DestinationRecord = RecordMetadata & {
  tripId: string; city: string; country: string; timezone: string;
  arrivalDate: string; departureDate: string; currency: string; sortOrder: number; notes: string | null;
};
export type FamilyProfile = RecordMetadata & {
  tripId: string; userId: string | null; name: string; notes: string | null;
};
