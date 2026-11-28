# Proposed relational schema
D1 SQLite with foreign keys, indexed ownership/date queries, appropriate unique constraints and migrations. UUID primary keys for offline-created records. Mutable sync records: created_at, updated_at, created_by, updated_by, version, deleted_at. UTC system timestamps, explicit event timezone, date-only itinerary dates. Monetary amounts in integer minor units with ISO currency.
## Tables (logical fields, implementation refined in migration PR)
- users: id, email, display_name, avatar
- trips: id, name, description, start_date, end_date, cover_image_key, base_currency, status, notes
- trip_members: trip_id, user_id, role (admin/editor/viewer), unique pair
- family_profiles: id, trip_id, optional user_id, name, avatar, notes
- destinations: id, trip_id, city, country, timezone, arrival_date, departure_date, cover_image_key, currency, sort_order, notes
- itinerary_days: id, destination_id, date, title, notes
- activities: id, destination_id, nullable itinerary_day_id (unscheduled), optional saved_place_id, title, description, start_time, end_time, time_of_day, address, maps_url, estimated_cost_minor, currency, status, sort_order, notes
- saved_places: id, destination_id, name, category, neighborhood, address, local_address, latitude, longitude, maps_url, website_url, opening_hours, priority, status, estimated_cost_minor, currency, image_key, notes
- shopping_items: id, trip_id, optional destination_id/saved_place_id/family_profile_id, name, quantity, estimated_price_minor, currency, purchased, image_key, notes
- bookings: id, trip_id, optional destination_id, type, title, provider, confirmation_number, status, cost_minor, currency, website_url, notes
- flight_details: booking_id, airline, flight_number, departure_airport, arrival_airport, departure_at, arrival_at, departure_timezone, arrival_timezone, terminals, baggage_allowance
- hotel_details: booking_id, name, local_name, address, local_address, phone, maps_url, check_in_at, check_out_at
- transport_details: booking_id, pickup_location, dropoff_location, pickup_at, dropoff_at, contact
- reservation_details: booking_id, venue, address, reserved_at, party_size
- checklists: id, trip_id, type (packing/task), name, optional family_profile_id, notes
- checklist_items: id, checklist_id, name, category, quantity, completed, completed_at, completed_by, assigned_profile_id, due_date, sort_order, notes
- documents: id, trip_id, optional destination_id/booking_id, title, category, storage_key or external_url, filename, mime_type, file_size, uploaded_by, notes
- expenses: id, trip_id, optional destination_id, paid_by_profile_id, title, amount_minor, currency, exchange_rate, category, expense_date, notes
- exchange_rates: base_currency, target_currency, rate, fetched_at
- sync_changes: trip_id, monotonic cursor, entity type/id, version, change payload
- processed_mutations: trip_id, user_id, mutation_id, result (unique trip/user/mutation)
Enforce same-trip references, including optional links. Booking detail lifecycle follows parent booking. Saved-place notes and activity notes are independent. Sync bookkeeping schema and transaction strategy must be verified against D1 before implementation.
