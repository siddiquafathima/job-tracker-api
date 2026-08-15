-- Migration: add password-reset support to an existing job_tracker database.
-- Run this if you already applied the original schema.sql before this feature existed.
-- Safe to run once; re-running will error harmlessly if columns already exist.

ALTER TABLE users
  ADD COLUMN reset_token VARCHAR(255) NULL,
  ADD COLUMN reset_token_expires TIMESTAMP NULL;
