-- AlterTable
ALTER TABLE `recovery_plans` ADD COLUMN `reminded_at` DATETIME(3) NULL;

-- CreateTable
CREATE TABLE `recovery_task_logs` (
    `id` CHAR(36) NOT NULL,
    `club_id` CHAR(36) NOT NULL,
    `plan_id` CHAR(36) NOT NULL,
    `task_index` INTEGER NOT NULL,
    `day` DATE NOT NULL,
    `done` INTEGER NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `recovery_task_logs_club_id_idx`(`club_id`),
    UNIQUE INDEX `recovery_task_logs_plan_id_day_task_index_key`(`plan_id`, `day`, `task_index`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `recovery_questions` (
    `id` CHAR(36) NOT NULL,
    `club_id` CHAR(36) NOT NULL,
    `medical_case_id` CHAR(36) NOT NULL,
    `asked_by_id` CHAR(36) NOT NULL,
    `question` TEXT NOT NULL,
    `answer` TEXT NULL,
    `answered_by_id` CHAR(36) NULL,
    `answered_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `recovery_questions_medical_case_id_idx`(`medical_case_id`),
    INDEX `recovery_questions_asked_by_id_idx`(`asked_by_id`),
    INDEX `recovery_questions_answered_by_id_idx`(`answered_by_id`),
    INDEX `recovery_questions_club_id_answered_at_idx`(`club_id`, `answered_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `recovery_task_logs` ADD CONSTRAINT `recovery_task_logs_club_id_fkey` FOREIGN KEY (`club_id`) REFERENCES `clubs`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `recovery_task_logs` ADD CONSTRAINT `recovery_task_logs_plan_id_fkey` FOREIGN KEY (`plan_id`) REFERENCES `recovery_plans`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `recovery_questions` ADD CONSTRAINT `recovery_questions_club_id_fkey` FOREIGN KEY (`club_id`) REFERENCES `clubs`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `recovery_questions` ADD CONSTRAINT `recovery_questions_medical_case_id_fkey` FOREIGN KEY (`medical_case_id`) REFERENCES `medical_cases`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `recovery_questions` ADD CONSTRAINT `recovery_questions_asked_by_id_fkey` FOREIGN KEY (`asked_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `recovery_questions` ADD CONSTRAINT `recovery_questions_answered_by_id_fkey` FOREIGN KEY (`answered_by_id`) REFERENCES `staff`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

