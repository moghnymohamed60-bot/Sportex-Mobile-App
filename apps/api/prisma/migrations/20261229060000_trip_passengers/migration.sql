-- AlterTable
ALTER TABLE `trip_bookings` ADD COLUMN `cancelled_at` DATETIME(3) NULL,
    ADD COLUMN `reference` VARCHAR(30) NULL;

-- CreateTable
CREATE TABLE `trip_passengers` (
    `id` CHAR(36) NOT NULL,
    `club_id` CHAR(36) NOT NULL,
    `trip_booking_id` CHAR(36) NOT NULL,
    `member_id` CHAR(36) NOT NULL,
    `seat_on_trip_id` CHAR(36) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `trip_passengers_club_id_idx`(`club_id`),
    INDEX `trip_passengers_trip_booking_id_idx`(`trip_booking_id`),
    INDEX `trip_passengers_member_id_idx`(`member_id`),
    UNIQUE INDEX `trip_passengers_seat_on_trip_id_member_id_key`(`seat_on_trip_id`, `member_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE UNIQUE INDEX `trip_bookings_club_id_reference_key` ON `trip_bookings`(`club_id`, `reference`);

-- AddForeignKey
ALTER TABLE `trip_passengers` ADD CONSTRAINT `trip_passengers_club_id_fkey` FOREIGN KEY (`club_id`) REFERENCES `clubs`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `trip_passengers` ADD CONSTRAINT `trip_passengers_trip_booking_id_fkey` FOREIGN KEY (`trip_booking_id`) REFERENCES `trip_bookings`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `trip_passengers` ADD CONSTRAINT `trip_passengers_member_id_fkey` FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `trip_passengers` ADD CONSTRAINT `trip_passengers_seat_on_trip_id_fkey` FOREIGN KEY (`seat_on_trip_id`) REFERENCES `trips`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

