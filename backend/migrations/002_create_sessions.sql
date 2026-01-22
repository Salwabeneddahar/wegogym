-- Migration: create sessions table
CREATE TABLE IF NOT EXISTS `sessions` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `user_id` VARCHAR(36) NOT NULL,
  `refresh_token` VARCHAR(256) NOT NULL,
  `expires_at` DATETIME NOT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX (`user_id`),
  CONSTRAINT fk_session_user FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
);
