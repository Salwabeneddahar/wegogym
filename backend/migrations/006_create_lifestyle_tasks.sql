-- Migration: create lifestyle_tasks table
CREATE TABLE IF NOT EXISTS `lifestyle_tasks` (
  `id` VARCHAR(64) NOT NULL,
  `user_id` VARCHAR(36) NOT NULL,
  `title` VARCHAR(250) NOT NULL,
  `description` TEXT DEFAULT NULL,
  `time` VARCHAR(32) DEFAULT NULL,
  `category` VARCHAR(64) DEFAULT NULL,
  `priority` VARCHAR(16) DEFAULT NULL,
  `completed` TINYINT(1) DEFAULT 0,
  `points_awarded` INT DEFAULT 0,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_lifestyle_tasks_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
