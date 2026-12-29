-- A photo for each sport, and for every photo a description and a blurhash.

-- AlterTable
ALTER TABLE `sports` ADD COLUMN `photo_key` VARCHAR(191) NULL,
    ADD COLUMN `photo_alt` VARCHAR(191) NULL,
    ADD COLUMN `photo_hash` VARCHAR(100) NULL;

-- AlterTable
ALTER TABLE `courts` ADD COLUMN `photo_alt` VARCHAR(191) NULL,
    ADD COLUMN `photo_hash` VARCHAR(100) NULL;

-- AlterTable
ALTER TABLE `trips` ADD COLUMN `photo_alt` VARCHAR(191) NULL,
    ADD COLUMN `photo_hash` VARCHAR(100) NULL;

-- AlterTable
ALTER TABLE `announcements` ADD COLUMN `image_alt` VARCHAR(191) NULL,
    ADD COLUMN `image_hash` VARCHAR(100) NULL;
