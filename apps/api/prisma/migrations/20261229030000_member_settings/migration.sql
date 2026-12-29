-- AlterTable
ALTER TABLE `announcements` ADD COLUMN `tag` VARCHAR(30) NULL;

-- AlterTable
ALTER TABLE `users` ADD COLUMN `notify_news` BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN `notify_payments` BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN `notify_training` BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN `two_step` BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE INDEX `users_deletion_due_at_idx` ON `users`(`deletion_due_at`);
