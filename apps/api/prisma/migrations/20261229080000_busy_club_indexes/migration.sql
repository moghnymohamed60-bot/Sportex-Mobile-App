-- For clubs with many past bookings and payments.
-- The new index has to exist first, because the foreign key on club_id needs one.
CREATE INDEX `bookings_club_id_status_starts_at_idx` ON `bookings`(`club_id`, `status`, `starts_at`);
DROP INDEX `bookings_club_id_idx` ON `bookings`;
CREATE INDEX `bookings_status_hold_expires_at_idx` ON `bookings`(`status`, `hold_expires_at`);
CREATE INDEX `payments_club_id_status_method_idx` ON `payments`(`club_id`, `status`, `method`);
