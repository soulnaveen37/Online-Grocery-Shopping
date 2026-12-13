-- Bumped whenever all of a user's existing login tokens must stop working
-- (password change, a social login taking over an unverified email/password account).
ALTER TABLE users ADD COLUMN token_version BIGINT NOT NULL DEFAULT 0;
