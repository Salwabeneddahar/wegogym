-- Fix for MySQL "Too many keys specified; max 64 keys allowed" error
-- Drops and recreates the users table with a safe schema

DROP TABLE IF EXISTS `users`;

CREATE TABLE IF NOT EXISTS `users` (
  `id` VARCHAR(36) NOT NULL PRIMARY KEY,
  `username` VARCHAR(64) NOT NULL UNIQUE,
  `email` VARCHAR(128) NOT NULL UNIQUE,
  `password_hash` VARCHAR(256) NOT NULL,
  `role` VARCHAR(24) DEFAULT 'user',
  `status` VARCHAR(24) DEFAULT 'Active',
  `profile_picture_url` TEXT,
  `theme` VARCHAR(16) DEFAULT 'light',
  `language` VARCHAR(8) DEFAULT 'en',
  `points` INT DEFAULT 0,
  `streak_count` INT DEFAULT 0,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
