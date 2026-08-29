CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  label TEXT NOT NULL,
  username TEXT NOT NULL,
  password_encrypted BYTEA NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('active', 'login_failed', 'needs_manual_action')),
  last_login_at TIMESTAMPTZ,
  session_expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE account_sessions (
  account_id UUID PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
  storage_state_encrypted BYTEA NOT NULL,
  expires_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  url TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('active', 'ended')),
  config JSONB NOT NULL,
  config_version INT NOT NULL DEFAULT 1,
  ends_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE account_event_map (
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  event_id UUID REFERENCES events(id) ON DELETE CASCADE,
  auto_claim_enabled BOOLEAN NOT NULL DEFAULT false,
  PRIMARY KEY (account_id, event_id)
);

CREATE TABLE event_status_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID REFERENCES events(id) ON DELETE CASCADE,
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  turns_available INT NOT NULL DEFAULT 0,
  missions_progress JSONB NOT NULL DEFAULT '{}',
  last_checked TIMESTAMPTZ,
  last_claimed TIMESTAMPTZ,
  last_error TEXT
);

CREATE INDEX event_status_lookup_idx
  ON event_status_log (account_id, event_id, last_checked DESC);
