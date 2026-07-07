/*
# Create bookings table for JKRs Bus seat reservation

1. New Tables
- `bookings`
  - `id` (uuid, primary key)
  - `seat_number` (int, 1-40, unique) — enforces first-come-first-served at DB level
  - `seat_label` (text) — human-readable label e.g. "A1", "B3"
  - `full_name` (text, not null) — passenger name
  - `phone` (text, not null) — phone number
  - `transfer_datetime` (timestamptz, not null) — when the transfer was made
  - `slip_url` (text) — storage URL for payment slip image
  - `created_at` (timestamptz, default now())

2. Security
- Enable RLS on `bookings`.
- Allow anon + authenticated full CRUD (no auth required — public booking app).
- UNIQUE constraint on seat_number enforces first-come-first-served at DB level.

3. Important Notes
- seat_number has a UNIQUE constraint to prevent double-booking at the database level.
- The app is public-facing with no login; policies use TO anon, authenticated.
*/

CREATE TABLE IF NOT EXISTS bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seat_number int NOT NULL CHECK (seat_number >= 1 AND seat_number <= 40),
  seat_label text NOT NULL,
  full_name text NOT NULL,
  phone text NOT NULL,
  transfer_datetime timestamptz NOT NULL,
  slip_url text,
  created_at timestamptz DEFAULT now(),
  CONSTRAINT bookings_seat_number_unique UNIQUE (seat_number)
);

ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_bookings" ON bookings;
CREATE POLICY "anon_select_bookings" ON bookings FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_bookings" ON bookings;
CREATE POLICY "anon_insert_bookings" ON bookings FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_bookings" ON bookings;
CREATE POLICY "anon_update_bookings" ON bookings FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_bookings" ON bookings;
CREATE POLICY "anon_delete_bookings" ON bookings FOR DELETE
  TO anon, authenticated USING (true);
