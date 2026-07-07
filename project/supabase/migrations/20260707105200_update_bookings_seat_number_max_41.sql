/*
# Update bookings table: expand seat_number range to 41

1. Modified Tables
- `bookings`: update CHECK constraint on seat_number from <= 40 to <= 41
  to accommodate the updated 41-seat bus layout.

2. Important Notes
- The old constraint is dropped and replaced idempotently.
- No data loss — purely a constraint relaxation.
*/

ALTER TABLE bookings DROP CONSTRAINT IF EXISTS bookings_seat_number_check;
ALTER TABLE bookings ADD CONSTRAINT bookings_seat_number_check
  CHECK (seat_number >= 1 AND seat_number <= 41);
