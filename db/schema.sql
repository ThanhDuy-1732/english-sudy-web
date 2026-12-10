-- Monitoring events for /admin. Apply once: psql "$DATABASE_URL" -f db/schema.sql
CREATE TABLE IF NOT EXISTS events (
  id bigserial PRIMARY KEY,
  at timestamptz NOT NULL DEFAULT now(),
  kind text NOT NULL CHECK (kind IN ('ai', 'page', 'done')),
  name text NOT NULL,
  device text,
  ms integer,
  ok boolean,
  provider text,
  fallback boolean,
  repair boolean
);
CREATE INDEX IF NOT EXISTS events_kind_at ON events (kind, at);

-- /api/providers/unlock attempts per client ('ip:<addr>' or 'ip6:<first 64 bits>'), reset after the window or a right password (src/lib/unlock-limit.ts).
CREATE TABLE IF NOT EXISTS unlock_attempts (
  key text PRIMARY KEY,
  fails integer NOT NULL,
  since timestamptz NOT NULL DEFAULT now()
);

-- Encrypted copies of one learner's data for /api/sync. id = hash of the sync code (the code itself never reaches the server).
CREATE TABLE IF NOT EXISTS sync_copies (
  id text NOT NULL,
  version integer NOT NULL,
  data text NOT NULL,
  at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id, version)
);
