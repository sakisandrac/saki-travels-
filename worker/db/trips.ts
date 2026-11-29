import type { Database } from './types';
import type { TripRecord, DestinationRecord, Role } from '../../shared/types/core';
export type MemberTrip = TripRecord & { role: Role };

const tripColumns = 't.id,t.name,t.description,t.start_date AS startDate,t.end_date AS endDate,t.base_currency AS baseCurrency,t.notes,t.created_at AS createdAt,t.updated_at AS updatedAt,t.created_by AS createdBy,t.updated_by AS updatedBy,t.version,t.deleted_at AS deletedAt';
const membership = 'JOIN trip_members m ON m.trip_id=t.id JOIN users u ON u.id=m.user_id';
export async function listTrips(db: Database, subject: string, archived = false): Promise<MemberTrip[]> {
  const { results } = await db.prepare(
    'SELECT '+tripColumns+',m.role FROM trips t '+membership+' WHERE u.access_subject=? AND '+(archived?"t.deleted_at IS NOT NULL AND m.role='admin'":"t.deleted_at IS NULL")+' ORDER BY t.start_date,t.id'
  ).bind(subject).all<MemberTrip>();
  return results;
}
export async function listDestinations(db: Database, subject: string, tripId: string): Promise<DestinationRecord[] | null> {
  const { results: members } = await db.prepare(
    'SELECT m.role FROM trips t '+membership+' WHERE u.access_subject=? AND t.id=? AND t.deleted_at IS NULL'
  ).bind(subject,tripId).all<{role: Role}>();
  if (!members.length) return null;
  const { results } = await db.prepare(
    'SELECT d.id,d.trip_id AS tripId,d.city,d.country,d.timezone,d.arrival_date AS arrivalDate,d.departure_date AS departureDate,d.currency,d.sort_order AS sortOrder,d.notes,d.created_at AS createdAt,d.updated_at AS updatedAt,d.created_by AS createdBy,d.updated_by AS updatedBy,d.version,d.deleted_at AS deletedAt FROM destinations d JOIN trips t ON t.id=d.trip_id '+membership+' WHERE u.access_subject=? AND t.id=? AND t.deleted_at IS NULL AND d.deleted_at IS NULL ORDER BY d.arrival_date,d.departure_date,d.sort_order,d.id'
  ).bind(subject,tripId).all<DestinationRecord>();
  return results;
}
