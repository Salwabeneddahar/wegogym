-- Migration: create platform_status table
CREATE TABLE IF NOT EXISTS `platform_status` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `is_online` TINYINT(1) DEFAULT 1,
  `maintenance_title` VARCHAR(256),
  `maintenance_message` TEXT,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
