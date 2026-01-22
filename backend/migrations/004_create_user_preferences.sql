-- Migration: create user_preferences table
CREATE TABLE IF NOT EXISTS `user_preferences` (
  `user_id` VARCHAR(36) NOT NULL,
  `selected_movement_id` VARCHAR(128) DEFAULT NULL,
  `coaching_level` VARCHAR(32) DEFAULT NULL,
  `voice_enabled` TINYINT(1) DEFAULT 0,
  `alarm_sound_id` VARCHAR(64) DEFAULT NULL,
  `custom_alarm_data` TEXT DEFAULT NULL,
  PRIMARY KEY (`user_id`),
  CONSTRAINT `fk_user_preferences_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
