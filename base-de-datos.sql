-- Ejecutar en la consola SQL de una base D1 NUEVA, llamada ana-paula-rsvp.
-- No hay datos de ejemplo ni se borra ninguna confirmación.
CREATE TABLE IF NOT EXISTS confirmations (
  id TEXT PRIMARY KEY NOT NULL,
  family TEXT NOT NULL,
  family_key TEXT NOT NULL,
  reserved INTEGER NOT NULL,
  attendees INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  CONSTRAINT confirmed_within_reserved CHECK (
    reserved BETWEEN 1 AND 5 AND attendees BETWEEN 0 AND reserved
  )
);
CREATE UNIQUE INDEX IF NOT EXISTS confirmation_family_reserved
  ON confirmations(family_key, reserved);
CREATE TABLE IF NOT EXISTS admin_login_attempts (
  key TEXT PRIMARY KEY NOT NULL,
  attempts INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS admin_login_expiry ON admin_login_attempts(expires_at);
