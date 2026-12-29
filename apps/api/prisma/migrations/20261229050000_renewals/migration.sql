-- DropForeignKey
ALTER TABLE `payments` DROP FOREIGN KEY `payments_membership_id_fkey`;

-- DropIndex
DROP INDEX `payments_membership_id_idx` ON `payments`;

-- AlterTable
ALTER TABLE `memberships` ADD COLUMN `renewal_id` CHAR(36) NULL;

-- AlterTable
ALTER TABLE `payments` ADD COLUMN `renewal_id` CHAR(36) NULL;

-- CreateTable
CREATE TABLE `renewals` (
    `id` CHAR(36) NOT NULL,
    `club_id` CHAR(36) NOT NULL,
    `member_id` CHAR(36) NOT NULL,
    `amount_piastres` INTEGER NOT NULL,
    `completed_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `renewals_club_id_idx`(`club_id`),
    INDEX `renewals_member_id_idx`(`member_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Payments used to point at one membership. Each of them becomes a renewal with that membership.
INSERT INTO `renewals` (`id`, `club_id`, `member_id`, `amount_piastres`, `completed_at`, `updated_at`)
SELECT `id`, `club_id`, `member_id`, `amount_piastres`, `paid_at`, CURRENT_TIMESTAMP(3)
FROM `payments` WHERE `membership_id` IS NOT NULL;
UPDATE `memberships` m JOIN `payments` p ON p.`membership_id` = m.`id` SET m.`renewal_id` = p.`id`;
UPDATE `payments` SET `renewal_id` = `id` WHERE `membership_id` IS NOT NULL;
ALTER TABLE `payments` DROP COLUMN `membership_id`;

-- CreateIndex
CREATE INDEX `memberships_renewal_id_idx` ON `memberships`(`renewal_id`);

-- CreateIndex
CREATE INDEX `payments_renewal_id_idx` ON `payments`(`renewal_id`);

-- AddForeignKey
ALTER TABLE `memberships` ADD CONSTRAINT `memberships_renewal_id_fkey` FOREIGN KEY (`renewal_id`) REFERENCES `renewals`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `renewals` ADD CONSTRAINT `renewals_club_id_fkey` FOREIGN KEY (`club_id`) REFERENCES `clubs`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `renewals` ADD CONSTRAINT `renewals_member_id_fkey` FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payments` ADD CONSTRAINT `payments_renewal_id_fkey` FOREIGN KEY (`renewal_id`) REFERENCES `renewals`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

