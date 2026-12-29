-- AlterTable
ALTER TABLE `bookings` ADD COLUMN `hours` JSON NULL,
    ADD COLUMN `open_spots` INTEGER NOT NULL DEFAULT 0;

-- Bookings made before this change were for one hour
UPDATE `bookings` SET `hours` = JSON_ARRAY(DATE_FORMAT(`starts_at`, '%Y-%m-%dT%H:%i:%s.000Z'));
ALTER TABLE `bookings` MODIFY COLUMN `hours` JSON NOT NULL;

-- AlterTable
ALTER TABLE `payments` ADD COLUMN `checkout_url` TEXT NULL,
    ADD COLUMN `provider_order` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `refunds` ADD COLUMN `attempted_at` DATETIME(3) NULL;

-- CreateTable
CREATE TABLE `booking_players` (
    `id` CHAR(36) NOT NULL,
    `club_id` CHAR(36) NOT NULL,
    `booking_id` CHAR(36) NOT NULL,
    `member_id` CHAR(36) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `booking_players_club_id_idx`(`club_id`),
    INDEX `booking_players_member_id_idx`(`member_id`),
    UNIQUE INDEX `booking_players_booking_id_member_id_key`(`booking_id`, `member_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `booking_players` ADD CONSTRAINT `booking_players_club_id_fkey` FOREIGN KEY (`club_id`) REFERENCES `clubs`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `booking_players` ADD CONSTRAINT `booking_players_booking_id_fkey` FOREIGN KEY (`booking_id`) REFERENCES `bookings`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `booking_players` ADD CONSTRAINT `booking_players_member_id_fkey` FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

