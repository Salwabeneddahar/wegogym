-- Migration: create user_metrics table
CREATE TABLE IF NOT EXISTS `user_metrics` (
  `user_id` VARCHAR(36) NOT NULL,
  `points` INT DEFAULT 0,
  `streak_count` INT DEFAULT 0,
  `water_intake_ml` INT DEFAULT 0,
  `workouts_completed_today` INT DEFAULT 0,
  `last_active_at` DATETIME DEFAULT NULL,
  PRIMARY KEY (`user_id`),
  CONSTRAINT `fk_user_metrics_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
